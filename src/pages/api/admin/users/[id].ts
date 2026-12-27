import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, hashPassword, readSafeJson, writeAuditLog } from '../../../../lib/server/security';
import { updateAdminSchema } from '../../../../lib/server/validation';

interface TargetAdminRow extends RowDataPacket {
  id: string;
  full_name: string;
  email: string;
  role_code: string;
  is_active: number;
}

interface CountRow extends RowDataPacket {
  cnt: number;
}

interface RoleRow extends RowDataPacket {
  id: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_users', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const targetId = (params.id ?? '').trim();
  if (!targetId || targetId.length > 36) return json({ error: 'ID inválido.' }, 400);

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = updateAdminSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const rows = await dbQuery<TargetAdminRow>(
    `SELECT a.id, a.full_name, a.email, a.is_active, r.code AS role_code
     FROM admins a
     INNER JOIN roles r ON r.id = a.role_id
     WHERE a.id = ? LIMIT 1`,
    [targetId],
  );
  const target = rows[0];
  if (!target) return json({ error: 'Usuario no encontrado.' }, 404);

  const data = parsed.data;

  // Prevent locking out self or removing the last active superadmin
  if (target.id === auth.session.adminId && data.isActive === false) {
    return json({ error: 'No puedes desactivar tu propia cuenta activa.' }, 400);
  }
  if (
    target.role_code === 'superadmin' &&
    (data.isActive === false || (data.roleCode && data.roleCode !== 'superadmin'))
  ) {
    const activeSupers = await dbQuery<CountRow>(
      `SELECT COUNT(*) AS cnt FROM admins a
       INNER JOIN roles r ON r.id = a.role_id
       WHERE r.code = 'superadmin' AND a.is_active = 1`,
    );
    if ((activeSupers[0]?.cnt ?? 0) <= 1) {
      return json({ error: 'Debe permanecer al menos un Super Administrador activo.' }, 400);
    }
  }

  let nextRoleId: string | null = null;
  if (data.roleCode) {
    const r = await dbQuery<RoleRow>('SELECT id FROM roles WHERE code = ? LIMIT 1', [data.roleCode]);
    if (r.length === 0) return json({ error: 'Rol inválido.' }, 400);
    nextRoleId = r[0].id;
  }

  if (data.email && data.email !== target.email) {
    const conflict = await dbQuery<RowDataPacket>(
      'SELECT id FROM admins WHERE email = ? AND id <> ? LIMIT 1',
      [data.email, targetId],
    );
    if (conflict.length > 0) return json({ error: 'Ese correo ya está en uso.' }, 409);
  }

  const nextPasswordHash = data.newPassword ? hashPassword(data.newPassword) : null;

  await dbExecute(
    `UPDATE admins SET
       full_name = COALESCE(?, full_name),
       email = COALESCE(?, email),
       role_id = COALESCE(?, role_id),
       is_active = COALESCE(?, is_active),
       password_hash = COALESCE(?, password_hash)
     WHERE id = ?`,
    [
      data.fullName ?? null,
      data.email ?? null,
      nextRoleId,
      data.isActive === undefined ? null : data.isActive ? 1 : 0,
      nextPasswordHash,
      targetId,
    ],
  );

  // If password changed or deactivated, revoke existing sessions for that user
  if (nextPasswordHash || data.isActive === false) {
    await dbExecute('DELETE FROM admin_sessions WHERE admin_id = ?', [targetId]);
  }

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'UPDATE_ADMIN',
    entityType: 'admin',
    entityId: targetId,
    details: `Actualizado ${data.email ?? target.email}`,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

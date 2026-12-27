import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../lib/server/auth';
import { dbExecute, dbQuery } from '../../../lib/server/db';
import { getClientIpHash, hashPassword, randomId, readSafeJson, writeAuditLog } from '../../../lib/server/security';
import { createAdminSchema } from '../../../lib/server/validation';

interface RoleRow extends RowDataPacket {
  id: string;
  code: string;
  name: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_users', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = createAdminSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const data = parsed.data;
  const [roleRows, emailRows] = await Promise.all([
    dbQuery<RoleRow>('SELECT id, code, name FROM roles WHERE code = ? LIMIT 1', [data.roleCode]),
    dbQuery<RowDataPacket>('SELECT id FROM admins WHERE email = ? LIMIT 1', [data.email]),
  ]);

  if (roleRows.length === 0) return json({ error: 'Rol no válido.' }, 400);
  if (emailRows.length > 0) return json({ error: 'Ya existe un usuario con ese correo.' }, 409);

  const id = randomId();
  const passwordHash = hashPassword(data.password);

  await dbExecute(
    `INSERT INTO admins (id, full_name, email, password_hash, role_id, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [id, data.fullName, data.email, passwordHash, roleRows[0].id],
  );

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'CREATE_ADMIN',
    entityType: 'admin',
    entityId: id,
    details: `${data.fullName} <${data.email}> (${roleRows[0].name})`,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id }, 201);
};

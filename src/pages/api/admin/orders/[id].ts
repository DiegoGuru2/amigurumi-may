import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, readSafeJson, writeAuditLog } from '../../../../lib/server/security';
import { orderUpdateSchema } from '../../../../lib/server/validation';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_orders', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = orderUpdateSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const existing = await dbQuery<RowDataPacket>('SELECT id FROM orders WHERE id = ? LIMIT 1', [id]);
  if (existing.length === 0) return json({ error: 'Pedido no encontrado.' }, 404);

  const data = parsed.data;
  await dbExecute(
    `UPDATE orders SET status = ?, total_price = COALESCE(?, total_price), notes = COALESCE(?, notes)
     WHERE id = ?`,
    [data.status, data.totalPrice === undefined ? null : data.totalPrice, data.notes ?? null, id],
  );

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'UPDATE_ORDER',
    entityType: 'order',
    entityId: id,
    details: `Estado: ${data.status}${data.totalPrice != null ? ` · Total: $${data.totalPrice}` : ''}`,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_orders', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  await dbExecute('DELETE FROM orders WHERE id = ?', [id]);
  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'DELETE_ORDER',
    entityType: 'order',
    entityId: id,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

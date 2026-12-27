import type { APIRoute } from 'astro';
import { destroyAdminSession, requireApiAdmin } from '../../../lib/server/auth';
import { getClientIpHash, writeAuditLog } from '../../../lib/server/security';

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, undefined, true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  await destroyAdminSession(cookies);
  await writeAuditLog({
    adminId: session.adminId,
    adminEmail: session.email,
    action: 'LOGOUT',
    ipHash: getClientIpHash(request),
  });

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

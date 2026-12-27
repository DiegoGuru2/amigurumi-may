import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { createAdminSession } from '../../../lib/server/auth';
import { dbQuery, isDatabaseConfigured } from '../../../lib/server/db';
import {
  checkRateLimit,
  clearRateLimit,
  getClientIpHash,
  readSafeJson,
  recordRateLimitHit,
  verifyDummyPassword,
  verifyPassword,
  verifySameOrigin,
  writeAuditLog,
} from '../../../lib/server/security';
import { loginSchema } from '../../../lib/server/validation';

interface AdminLoginRow extends RowDataPacket {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  is_active: number;
  role_code: string;
  role_name: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!verifySameOrigin(request)) {
    return json({ error: 'Solicitud de origen no permitido.' }, 403);
  }
  if (!isDatabaseConfigured()) {
    return json({ error: 'La base de datos aún no está configurada.' }, 503);
  }

  const bodyRes = await readSafeJson(request, 8 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = loginSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: 'Correo o contraseña con formato inválido.' }, 400);
  }

  const { email, password } = parsed.data;
  const ipHash = getClientIpHash(request);
  const ipBucket = `login_ip:${ipHash}`;
  const emailBucket = `login_email:${email}`;

  try {
    const [ipLimit, emailLimit] = await Promise.all([
      checkRateLimit(ipBucket, 12, 15),
      checkRateLimit(emailBucket, 5, 15),
    ]);

    if (!ipLimit.allowed || !emailLimit.allowed) {
      const waitMin = Math.ceil((emailLimit.retryAfterSec ?? ipLimit.retryAfterSec ?? 900) / 60);
      await writeAuditLog({
        adminEmail: email,
        action: 'LOGIN_RATE_LIMITED',
        details: 'Demasiados intentos fallidos',
        ipHash,
      });
      return json(
        { error: `Demasiados intentos fallidos. Espera ${waitMin} minuto(s) e intenta nuevamente.` },
        429,
      );
    }

    const rows = await dbQuery<AdminLoginRow>(
      `SELECT a.id, a.full_name, a.email, a.password_hash, a.is_active,
              r.code AS role_code, r.name AS role_name
       FROM admins a
       INNER JOIN roles r ON r.id = a.role_id
       WHERE a.email = ?
       LIMIT 1`,
      [email],
    );

    const user = rows[0];
    // Constant-time scrypt execution prevents timing-based email enumeration
    const validPassword = user
      ? verifyPassword(password, user.password_hash)
      : (verifyDummyPassword(password), false);

    if (!user || !validPassword || !user.is_active) {
      await Promise.all([
        recordRateLimitHit(ipBucket, 12, 15, 15),
        recordRateLimitHit(emailBucket, 5, 15, 15),
        writeAuditLog({
          adminId: user?.id ?? null,
          adminEmail: email,
          action: 'LOGIN_FAILED',
          details: user && !user.is_active ? 'Cuenta desactivada' : 'Credenciales incorrectas',
          ipHash,
        }),
      ]);
      return json({ error: 'Correo o contraseña incorrectos.' }, 401);
    }

    await Promise.all([
      clearRateLimit(emailBucket),
      createAdminSession(user.id, cookies, request),
      writeAuditLog({
        adminId: user.id,
        adminEmail: user.email,
        action: 'LOGIN_SUCCESS',
        details: `Inicio de sesión (${user.role_name})`,
        ipHash,
      }),
    ]);

    return json({
      ok: true,
      user: {
        fullName: user.full_name,
        email: user.email,
        roleCode: user.role_code,
        roleName: user.role_name,
      },
    });
  } catch {
    return json({ error: 'Error temporal al autenticar. Intenta nuevamente.' }, 500);
  }
};

import type { AstroCookies } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseConfigured } from './db';
import {
  getClientIpHash,
  randomHex,
  randomId,
  sha256Hex,
  timingSafeEqualStr,
  verifySameOrigin,
} from './security';

export const SESSION_COOKIE_NAME = 'am_session';
const SESSION_TTL_DAYS = 7;

export type PermissionKey =
  | 'manage_products'
  | 'manage_prices'
  | 'manage_categories'
  | 'manage_gallery'
  | 'manage_orders'
  | 'manage_uploads'
  | 'manage_users'
  | 'view_audit_logs';

export type PermissionsMap = Record<PermissionKey, boolean>;

export interface AdminSession {
  sessionId: string;
  adminId: string;
  fullName: string;
  email: string;
  roleId: string;
  roleCode: 'superadmin' | 'owner' | 'editor';
  roleName: string;
  permissions: PermissionsMap;
  csrfToken: string;
  expiresAt: Date;
}

interface SessionJoinRow extends RowDataPacket {
  session_id: string;
  admin_id: string;
  full_name: string;
  email: string;
  role_id: string;
  role_code: 'superadmin' | 'owner' | 'editor';
  role_name: string;
  permissions_json: string | PermissionsMap;
  csrf_token: string;
  expires_at: Date;
  is_active: number;
}

function parsePermissions(raw: string | PermissionsMap): PermissionsMap {
  if (typeof raw === 'string') {
    return JSON.parse(raw) as PermissionsMap;
  }
  return raw;
}

export async function createAdminSession(
  adminId: string,
  cookies: AstroCookies,
  request: Request,
): Promise<{ csrfToken: string }> {
  const rawToken = randomHex(32);
  const tokenHash = sha256Hex(rawToken);
  const csrfToken = randomHex(32);
  const sessionId = randomId();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const ipHash = getClientIpHash(request);
  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 255);

  await dbExecute('DELETE FROM admin_sessions WHERE expires_at <= NOW()');

  await dbExecute(
    `INSERT INTO admin_sessions (id, admin_id, token_hash, csrf_token, ip_hash, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [sessionId, adminId, tokenHash, csrfToken, ipHash, userAgent, expiresAt],
  );

  await dbExecute('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [adminId]);

  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https' ||
    import.meta.env.PROD;

  cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return { csrfToken };
}

export async function getAdminSession(cookies: AstroCookies): Promise<AdminSession | null> {
  if (!isDatabaseConfigured()) return null;

  const rawToken = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || !/^[a-f0-9]{64}$/.test(rawToken)) {
    return null;
  }

  const tokenHash = sha256Hex(rawToken);
  const rows = await dbQuery<SessionJoinRow>(
    `SELECT
       s.id AS session_id,
       s.admin_id,
       s.csrf_token,
       s.expires_at,
       a.full_name,
       a.email,
       a.is_active,
       r.id AS role_id,
       r.code AS role_code,
       r.name AS role_name,
       r.permissions_json
     FROM admin_sessions s
     INNER JOIN admins a ON a.id = s.admin_id
     INNER JOIN roles r ON r.id = a.role_id
     WHERE s.token_hash = ?
     LIMIT 1`,
    [tokenHash],
  );

  const row = rows[0];
  if (!row) return null;

  const expiresAt = new Date(row.expires_at);
  if (!row.is_active || expiresAt.getTime() <= Date.now()) {
    await dbExecute('DELETE FROM admin_sessions WHERE id = ?', [row.session_id]);
    cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
    return null;
  }

  return {
    sessionId: row.session_id,
    adminId: row.admin_id,
    fullName: row.full_name,
    email: row.email,
    roleId: row.role_id,
    roleCode: row.role_code,
    roleName: row.role_name,
    permissions: parsePermissions(row.permissions_json),
    csrfToken: row.csrf_token,
    expiresAt,
  };
}

export async function destroyAdminSession(cookies: AstroCookies): Promise<void> {
  const rawToken = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken && /^[a-f0-9]{64}$/.test(rawToken) && isDatabaseConfigured()) {
    const tokenHash = sha256Hex(rawToken);
    await dbExecute('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
  }
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export function hasPermission(session: AdminSession | null, permission: PermissionKey): boolean {
  if (!session) return false;
  if (session.roleCode === 'superadmin' || session.roleCode === 'owner') return true;
  return Boolean(session.permissions?.[permission]);
}

export async function requireApiAdmin(
  request: Request,
  cookies: AstroCookies,
  permission?: PermissionKey,
  requireCsrf = true,
): Promise<{ session: AdminSession } | { errorResponse: Response }> {
  const session = await getAdminSession(cookies);
  if (!session) {
    return {
      errorResponse: new Response(JSON.stringify({ error: 'Sesión no autorizada' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }),
    };
  }

  if (requireCsrf && !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    if (!verifySameOrigin(request)) {
      return {
        errorResponse: new Response(JSON.stringify({ error: 'Origen no permitido' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }),
      };
    }
    const headerCsrf = request.headers.get('x-csrf-token') ?? '';
    if (!headerCsrf || !timingSafeEqualStr(headerCsrf, session.csrfToken)) {
      return {
        errorResponse: new Response(JSON.stringify({ error: 'Token CSRF inválido' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }),
      };
    }
  }

  if (permission && !hasPermission(session, permission)) {
    return {
      errorResponse: new Response(JSON.stringify({ error: 'Permisos insuficientes' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }),
    };
  }

  return { session };
}

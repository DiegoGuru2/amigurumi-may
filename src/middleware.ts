import { defineMiddleware } from 'astro:middleware';
import { getAdminSession, hasPermission, type PermissionKey } from './lib/server/auth';

const ADMIN_ROUTE_PERMISSIONS: Array<{ prefix: string; perm: PermissionKey }> = [
  { prefix: '/admin/productos', perm: 'manage_products' },
  { prefix: '/admin/galeria', perm: 'manage_gallery' },
  { prefix: '/admin/categorias', perm: 'manage_categories' },
  { prefix: '/admin/pedidos', perm: 'manage_orders' },
  { prefix: '/admin/usuarios', perm: 'manage_users' },
  { prefix: '/admin/seguridad', perm: 'view_audit_logs' },
];

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Guard all /admin/* pages except /admin/login + enforce route-level RBAC
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const session = await getAdminSession(context.cookies);
    if (!session) {
      return context.redirect('/admin/login');
    }
    const matchedGuard = ADMIN_ROUTE_PERMISSIONS.find((r) => pathname.startsWith(r.prefix));
    if (matchedGuard && !hasPermission(session, matchedGuard.perm)) {
      return context.redirect('/admin');
    }
    context.locals.admin = session;
  } else if (pathname === '/admin/login') {
    const session = await getAdminSession(context.cookies);
    if (session) {
      return context.redirect('/admin');
    }
  }

  let response: Response;
  try {
    response = await next();
  } catch {
    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Error interno al procesar la solicitud.' }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    throw new Error('Internal Server Error');
  }
  const headers = new Headers(response.headers);

  headers.set('Content-Security-Policy', CSP_POLICY);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');

  if (pathname.startsWith('/admin') || pathname.startsWith('/api')) {
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    headers.set('Pragma', 'no-cache');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});

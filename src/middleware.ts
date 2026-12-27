import { defineMiddleware } from 'astro:middleware';
import { getAdminSession } from './lib/server/auth';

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

  // Guard all /admin/* pages except /admin/login
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const session = await getAdminSession(context.cookies);
    if (!session) {
      return context.redirect('/admin/login');
    }
    context.locals.admin = session;
  } else if (pathname === '/admin/login') {
    const session = await getAdminSession(context.cookies);
    if (session) {
      return context.redirect('/admin');
    }
  }

  const response = await next();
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

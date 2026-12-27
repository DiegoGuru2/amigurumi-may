import crypto from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseConfigured } from './db';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;
const MAX_JSON_BODY_BYTES = 64 * 1024; // 64 KB cap against payload DoS

// Pre-computed dummy scrypt hash to keep login response timing constant for unknown emails
const DUMMY_SCRYPT_HASH =
  'scrypt$0123456789abcdef0123456789abcdef$' +
  crypto.scryptSync('amigurumi-dummy-constant-time', '0123456789abcdef0123456789abcdef', SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');

export function verifyDummyPassword(password: string): void {
  verifyPassword(password, DUMMY_SCRYPT_HASH);
}

/**
 * Safely parses JSON bodies with a strict byte-size cap to prevent DoS attacks.
 */
export async function readSafeJson(
  request: Request,
  maxBytes = MAX_JSON_BODY_BYTES,
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, status: 413, error: 'Solicitud demasiado grande.' };
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
    return { ok: false, status: 413, error: 'Solicitud demasiado grande.' };
  }
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, error: 'Formato JSON inválido.' };
  }
}

export function randomId(): string {
  return crypto.randomUUID();
}

export function randomHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getClientIpHash(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const ip = forwarded || realIp || 'local';
  const pepper =
    (import.meta.env as Record<string, string | undefined>).SESSION_SECRET ??
    process.env.SESSION_SECRET ??
    'amigurumi-may-pepper';
  return sha256Hex(`${pepper}:${ip}`);
}

export function sanitizePlainText(input: string, maxLen: number): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

/**
 * Only allows local storefront asset paths or verified Cloudinary HTTPS URLs.
 * Neutralizes javascript:, data:, and SSRF arbitrary image URLs.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (/^\/(images|logo)\/[a-zA-Z0-9._\-/]+$/.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com';
  } catch {
    return false;
  }
}

/**
 * Magic-byte image signature verification (prevents disguised HTML/SVG/JS uploads).
 */
export function detectImageMimeFromBytes(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || !host) {
    // Allow non-browser same-origin requests only when sec-fetch-site is same-origin
    const fetchSite = request.headers.get('sec-fetch-site');
    return fetchSite === 'same-origin';
  }
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

interface RateLimitRow extends RowDataPacket {
  bucket_key: string;
  attempts: number;
  window_start: Date;
  blocked_until: Date | null;
}

export async function checkRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMinutes: number,
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  if (!isDatabaseConfigured()) return { allowed: true };

  const rows = await dbQuery<RateLimitRow>(
    'SELECT bucket_key, attempts, window_start, blocked_until FROM rate_limits WHERE bucket_key = ?',
    [bucketKey],
  );
  const row = rows[0];
  if (!row) return { allowed: true };

  const now = Date.now();
  if (row.blocked_until && new Date(row.blocked_until).getTime() > now) {
    const retryAfterSec = Math.ceil((new Date(row.blocked_until).getTime() - now) / 1000);
    return { allowed: false, retryAfterSec };
  }

  const windowMs = windowMinutes * 60_000;
  if (now - new Date(row.window_start).getTime() > windowMs) {
    await dbExecute('DELETE FROM rate_limits WHERE bucket_key = ?', [bucketKey]);
    return { allowed: true };
  }

  if (row.attempts >= maxAttempts) {
    const retryAfterSec = Math.ceil((new Date(row.window_start).getTime() + windowMs - now) / 1000);
    return { allowed: false, retryAfterSec: Math.max(retryAfterSec, 60) };
  }

  return { allowed: true };
}

export async function recordRateLimitHit(
  bucketKey: string,
  maxAttempts: number,
  windowMinutes: number,
  lockMinutes: number,
): Promise<void> {
  if (!isDatabaseConfigured()) return;

  const rows = await dbQuery<RateLimitRow>(
    'SELECT bucket_key, attempts, window_start, blocked_until FROM rate_limits WHERE bucket_key = ?',
    [bucketKey],
  );
  const now = new Date();
  const row = rows[0];
  const windowMs = windowMinutes * 60_000;

  if (!row || now.getTime() - new Date(row.window_start).getTime() > windowMs) {
    await dbExecute(
      `INSERT INTO rate_limits (bucket_key, attempts, window_start, blocked_until)
       VALUES (?, 1, ?, NULL)
       ON DUPLICATE KEY UPDATE attempts = 1, window_start = VALUES(window_start), blocked_until = NULL`,
      [bucketKey, now],
    );
    return;
  }

  const nextAttempts = row.attempts + 1;
  const blockedUntil =
    nextAttempts >= maxAttempts ? new Date(now.getTime() + lockMinutes * 60_000) : null;

  await dbExecute(
    'UPDATE rate_limits SET attempts = ?, blocked_until = ? WHERE bucket_key = ?',
    [nextAttempts, blockedUntil, bucketKey],
  );
}

export async function clearRateLimit(bucketKey: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await dbExecute('DELETE FROM rate_limits WHERE bucket_key = ?', [bucketKey]);
}

export async function writeAuditLog(entry: {
  adminId?: string | null;
  adminEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  details?: string | null;
  ipHash?: string | null;
}): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await dbExecute(
      `INSERT INTO audit_logs (id, admin_id, admin_email, action, entity_type, entity_id, details, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        randomId(),
        entry.adminId ?? null,
        entry.adminEmail ?? null,
        sanitizePlainText(entry.action, 80),
        entry.entityType ? sanitizePlainText(entry.entityType, 50) : null,
        entry.entityId ? sanitizePlainText(entry.entityId, 64) : null,
        entry.details ? sanitizePlainText(entry.details, 500) : null,
        entry.ipHash ?? null,
      ],
    );
  } catch {
    // Audit log failures should never crash user requests
  }
}

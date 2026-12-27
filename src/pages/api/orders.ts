import type { APIRoute } from 'astro';
import { dbExecute, isDatabaseConfigured } from '../../lib/server/db';
import {
  checkRateLimit,
  getClientIpHash,
  randomId,
  readSafeJson,
  recordRateLimitHit,
  sanitizePlainText,
  verifySameOrigin,
} from '../../lib/server/security';
import { publicOrderSchema } from '../../lib/server/validation';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (!verifySameOrigin(request)) {
    return json({ error: 'Origen no permitido.' }, 403);
  }

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = publicOrderSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json(
      { error: parsed.error.issues[0]?.message || 'Revisa los datos del formulario.' },
      400,
    );
  }

  try {
    const ipHash = getClientIpHash(request);
    const limitBucket = `public_order:${ipHash}`;
    const rate = await checkRateLimit(limitBucket, 10, 15);
    if (!rate.allowed) {
      return json(
        { error: 'Has enviado varias solicitudes seguidas. Intenta en unos minutos.' },
        429,
      );
    }

    await recordRateLimitHit(limitBucket, 10, 15, 15);

    const data = parsed.data;
    if (!isDatabaseConfigured()) {
      return json({ ok: true, stored: false }, 201);
    }

    const orderId = randomId();
    await dbExecute(
      `INSERT INTO orders (
         id, customer_name, customer_phone, source, request_type,
         reference_product, size_preference, colors, desired_date, notes, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente')`,
      [
        orderId,
        sanitizePlainText(data.customerName, 120),
        data.customerPhone ? sanitizePlainText(data.customerPhone, 40) : null,
        data.source,
        sanitizePlainText(data.requestType, 80),
        data.referenceProduct ? sanitizePlainText(data.referenceProduct, 160) : null,
        data.sizePreference ? sanitizePlainText(data.sizePreference, 80) : null,
        data.colors ? sanitizePlainText(data.colors, 255) : null,
        data.desiredDate ? sanitizePlainText(data.desiredDate, 30) : null,
        data.notes ? sanitizePlainText(data.notes, 1500) : null,
      ],
    );

    return json({ ok: true, stored: true, orderId }, 201);
  } catch {
    return json({ error: 'No se pudo registrar tu solicitud temporalmente.' }, 500);
  }
};

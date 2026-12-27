import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../lib/server/auth';
import { fetchCategories } from '../../../lib/server/catalog-service';
import { dbExecute, dbQuery } from '../../../lib/server/db';
import { getClientIpHash, randomId, readSafeJson, slugify, writeAuditLog } from '../../../lib/server/security';
import { categorySchema } from '../../../lib/server/validation';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const GET: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_categories', false);
  if ('errorResponse' in auth) return auth.errorResponse;
  const categories = await fetchCategories();
  return json({ categories });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_categories', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = categorySchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const data = parsed.data;
  const finalSlug = data.slug ? slugify(data.slug) : slugify(data.name);
  const exists = await dbQuery<RowDataPacket>('SELECT id FROM categories WHERE slug = ? LIMIT 1', [
    finalSlug,
  ]);
  if (exists.length > 0) {
    return json({ error: 'Ya existe una categoría con ese nombre o slug.' }, 409);
  }

  const id = randomId();
  await dbExecute(
    `INSERT INTO categories (id, slug, name, short_description, image_url, image_public_id, accent_label, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      id,
      finalSlug,
      data.name,
      data.shortDescription,
      data.imageUrl,
      data.imagePublicId ?? null,
      data.accentLabel,
      data.sortOrder,
    ],
  );

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'CREATE_CATEGORY',
    entityType: 'category',
    entityId: id,
    details: data.name,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id, slug: finalSlug }, 201);
};

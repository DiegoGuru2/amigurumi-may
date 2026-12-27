import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../lib/server/auth';
import { fetchGalleryItems } from '../../../lib/server/catalog-service';
import { dbExecute, dbQuery } from '../../../lib/server/db';
import { getClientIpHash, randomId, readSafeJson, writeAuditLog } from '../../../lib/server/security';
import { galleryItemSchema } from '../../../lib/server/validation';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const GET: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_gallery', false);
  if ('errorResponse' in auth) return auth.errorResponse;
  const items = await fetchGalleryItems();
  return json({ items });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_gallery', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = galleryItemSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const data = parsed.data;
  const cat = await dbQuery<RowDataPacket>('SELECT id FROM categories WHERE id = ? LIMIT 1', [
    data.categoryId,
  ]);
  if (cat.length === 0) {
    return json({ error: 'Categoría inválida.' }, 400);
  }

  const id = randomId();
  await dbExecute(
    `INSERT INTO gallery_items (id, title, category_id, image_url, image_public_id, caption, size, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.title,
      data.categoryId,
      data.imageUrl,
      data.imagePublicId ?? null,
      data.caption,
      data.size || null,
      data.sortOrder,
    ],
  );

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'CREATE_GALLERY_ITEM',
    entityType: 'gallery',
    entityId: id,
    details: data.title,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id }, 201);
};

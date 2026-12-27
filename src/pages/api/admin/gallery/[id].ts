import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { destroyCloudinaryImage } from '../../../../lib/server/cloudinary';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, readSafeJson, writeAuditLog } from '../../../../lib/server/security';
import { galleryItemSchema } from '../../../../lib/server/validation';

interface GalleryItemRow extends RowDataPacket {
  id: string;
  title: string;
  image_public_id: string | null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_gallery', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) return json({ error: bodyRes.error }, bodyRes.status);

  const parsed = galleryItemSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const existing = await dbQuery<GalleryItemRow>(
    'SELECT id, title, image_public_id FROM gallery_items WHERE id = ? LIMIT 1',
    [id],
  );
  if (existing.length === 0) return json({ error: 'Elemento no encontrado.' }, 404);

  const data = parsed.data;
  const cat = await dbQuery<RowDataPacket>('SELECT id FROM categories WHERE id = ? LIMIT 1', [
    data.categoryId,
  ]);
  if (cat.length === 0) return json({ error: 'Categoría inválida.' }, 400);

  const oldPublicId = existing[0].image_public_id;
  const nextPublicId = data.imagePublicId === undefined ? oldPublicId : data.imagePublicId;

  await dbExecute(
    `UPDATE gallery_items
     SET title = ?, category_id = ?, image_url = ?, image_public_id = ?, caption = ?, size = ?, sort_order = ?
     WHERE id = ?`,
    [
      data.title,
      data.categoryId,
      data.imageUrl,
      nextPublicId ?? null,
      data.caption,
      data.size || null,
      data.sortOrder,
      id,
    ],
  );

  if (oldPublicId && nextPublicId !== oldPublicId) {
    await destroyCloudinaryImage(oldPublicId);
  }

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'UPDATE_GALLERY_ITEM',
    entityType: 'gallery',
    entityId: id,
    details: data.title,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_gallery', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const rows = await dbQuery<GalleryItemRow>(
    'SELECT id, title, image_public_id FROM gallery_items WHERE id = ? LIMIT 1',
    [id],
  );
  if (rows.length === 0) return json({ error: 'Elemento no encontrado.' }, 404);

  await dbExecute('DELETE FROM gallery_items WHERE id = ?', [id]);
  await destroyCloudinaryImage(rows[0].image_public_id);

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'DELETE_GALLERY_ITEM',
    entityType: 'gallery',
    entityId: id,
    details: rows[0].title,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

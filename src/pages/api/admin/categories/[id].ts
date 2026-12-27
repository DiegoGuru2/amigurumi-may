import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { destroyCloudinaryImage } from '../../../../lib/server/cloudinary';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, readSafeJson, slugify, writeAuditLog } from '../../../../lib/server/security';
import { categorySchema } from '../../../../lib/server/validation';

interface CountRow extends RowDataPacket {
  cnt: number;
}

interface CatRow extends RowDataPacket {
  id: string;
  name: string;
  slug: string;
  image_public_id: string | null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_categories', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const bodyRes = await readSafeJson(request, 16 * 1024);
  if (!bodyRes.ok) return json({ error: bodyRes.error }, bodyRes.status);

  const parsed = categorySchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const existing = await dbQuery<CatRow>(
    'SELECT id, name, slug, image_public_id FROM categories WHERE id = ? LIMIT 1',
    [id],
  );
  if (existing.length === 0) return json({ error: 'Categoría no encontrada.' }, 404);

  const data = parsed.data;
  const nextSlug = data.slug ? slugify(data.slug) : existing[0].slug;
  const conflict = await dbQuery<RowDataPacket>(
    'SELECT id FROM categories WHERE slug = ? AND id <> ? LIMIT 1',
    [nextSlug, id],
  );
  if (conflict.length > 0) {
    return json({ error: 'Ya existe otra categoría con ese slug.' }, 409);
  }

  const oldPublicId = existing[0].image_public_id;
  const nextPublicId =
    data.imagePublicId === undefined ? oldPublicId : data.imagePublicId;

  await dbExecute(
    `UPDATE categories
     SET name = ?, slug = ?, short_description = ?, accent_label = ?,
         image_url = ?, image_public_id = ?, sort_order = ?
     WHERE id = ?`,
    [
      data.name,
      nextSlug,
      data.shortDescription,
      data.accentLabel,
      data.imageUrl,
      nextPublicId ?? null,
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
    action: 'UPDATE_CATEGORY',
    entityType: 'category',
    entityId: id,
    details: data.name,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id, slug: nextSlug });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_categories', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const [catRows, prodCount, galCount] = await Promise.all([
    dbQuery<CatRow>('SELECT id, name, slug, image_public_id FROM categories WHERE id = ? LIMIT 1', [id]),
    dbQuery<CountRow>('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?', [id]),
    dbQuery<CountRow>('SELECT COUNT(*) AS cnt FROM gallery_items WHERE category_id = ?', [id]),
  ]);

  if (catRows.length === 0) return json({ error: 'Categoría no encontrada.' }, 404);
  if ((prodCount[0]?.cnt ?? 0) > 0 || (galCount[0]?.cnt ?? 0) > 0) {
    return json(
      { error: 'No puedes eliminar esta categoría porque tiene productos o fotos de galería asociados.' },
      409,
    );
  }

  await dbExecute('DELETE FROM categories WHERE id = ?', [id]);
  await destroyCloudinaryImage(catRows[0].image_public_id);

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'DELETE_CATEGORY',
    entityType: 'category',
    entityId: id,
    details: catRows[0].name,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

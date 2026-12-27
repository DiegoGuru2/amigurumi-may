import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { hasPermission, requireApiAdmin } from '../../../../lib/server/auth';
import { destroyCloudinaryImage } from '../../../../lib/server/cloudinary';
import { dbExecute, dbQuery, dbTransaction } from '../../../../lib/server/db';
import { getClientIpHash, randomId, readSafeJson, slugify, writeAuditLog } from '../../../../lib/server/security';
import { productSchema } from '../../../../lib/server/validation';

interface OldImageRow extends RowDataPacket {
  public_id: string | null;
}

interface ExistingProdRow extends RowDataPacket {
  id: string;
  name: string;
  price: string | number | null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_products', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const productId = (params.id ?? '').trim();
  if (!productId || productId.length > 36) {
    return json({ error: 'ID de producto inválido.' }, 400);
  }

  const bodyRes = await readSafeJson(request);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = productSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const existing = await dbQuery<ExistingProdRow>(
    'SELECT id, name, price FROM products WHERE id = ? LIMIT 1',
    [productId],
  );
  if (existing.length === 0) {
    return json({ error: 'Producto no encontrado.' }, 404);
  }

  const data = parsed.data;
  const oldPrice = existing[0].price === null ? null : Number(existing[0].price);
  const effectivePrice = hasPermission(auth.session, 'manage_prices') ? data.price : oldPrice;

  const nextSlug = data.slug ? slugify(data.slug) : slugify(data.name);
  const slugConflict = await dbQuery<RowDataPacket>(
    'SELECT id FROM products WHERE slug = ? AND id <> ? LIMIT 1',
    [nextSlug, productId],
  );
  if (slugConflict.length > 0) {
    return json({ error: 'Ya existe otro producto con ese slug.' }, 409);
  }

  const oldImages = await dbQuery<OldImageRow>(
    'SELECT public_id FROM product_images WHERE product_id = ?',
    [productId],
  );
  const keepPublicIds = new Set(
    data.images.map((img) => img.publicId).filter((v): v is string => Boolean(v)),
  );

  await dbTransaction(async (conn) => {
    await conn.execute(
      `UPDATE products SET
         slug = ?, name = ?, short_description = ?, description = ?, price = ?,
         category_id = ?, available = ?, featured = ?, customizable = ?,
         badge = ?, size = ?, production_time = ?, materials = ?, tags_json = ?
       WHERE id = ?`,
      [
        nextSlug,
        data.name,
        data.shortDescription,
        data.description,
        effectivePrice,
        data.categoryId,
        data.available ? 1 : 0,
        data.featured ? 1 : 0,
        data.customizable ? 1 : 0,
        data.badge || null,
        data.size,
        data.productionTime,
        data.materials,
        JSON.stringify(data.tags),
        productId,
      ],
    );

    await conn.execute('DELETE FROM product_images WHERE product_id = ?', [productId]);
    for (let i = 0; i < data.images.length; i++) {
      const img = data.images[i];
      await conn.execute(
        `INSERT INTO product_images (id, product_id, url, public_id, alt_text, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          randomId(),
          productId,
          img.url,
          img.publicId ?? null,
          img.alt || data.name,
          i === 0 ? 1 : 0,
          i,
        ],
      );
    }
  });

  // Clean up removed Cloudinary assets
  for (const oldImg of oldImages) {
    if (oldImg.public_id && !keepPublicIds.has(oldImg.public_id)) {
      await destroyCloudinaryImage(oldImg.public_id);
    }
  }

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'UPDATE_PRODUCT',
    entityType: 'product',
    entityId: productId,
    details: `${data.name} (${effectivePrice === null ? 'Consultar precio' : `$${effectivePrice}`})`,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id: productId, slug: nextSlug });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_products', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const productId = (params.id ?? '').trim();
  if (!productId || productId.length > 36) {
    return json({ error: 'ID inválido.' }, 400);
  }

  const existing = await dbQuery<ExistingProdRow>(
    'SELECT id, name FROM products WHERE id = ? LIMIT 1',
    [productId],
  );
  if (existing.length === 0) {
    return json({ error: 'Producto no encontrado.' }, 404);
  }

  const images = await dbQuery<OldImageRow>(
    'SELECT public_id FROM product_images WHERE product_id = ?',
    [productId],
  );

  await dbExecute('DELETE FROM products WHERE id = ?', [productId]);

  for (const img of images) {
    await destroyCloudinaryImage(img.public_id);
  }

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'DELETE_PRODUCT',
    entityType: 'product',
    entityId: productId,
    details: existing[0].name,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true });
};

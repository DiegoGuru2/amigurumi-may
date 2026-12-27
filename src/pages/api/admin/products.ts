import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { hasPermission, requireApiAdmin } from '../../../lib/server/auth';
import { fetchProducts } from '../../../lib/server/catalog-service';
import { dbQuery, dbTransaction } from '../../../lib/server/db';
import { getClientIpHash, randomId, readSafeJson, slugify, writeAuditLog } from '../../../lib/server/security';
import { productSchema } from '../../../lib/server/validation';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const GET: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_products', false);
  if ('errorResponse' in auth) return auth.errorResponse;
  const products = await fetchProducts();
  return json({ products });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_products', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const bodyRes = await readSafeJson(request);
  if (!bodyRes.ok) {
    return json({ error: bodyRes.error }, bodyRes.status);
  }

  const parsed = productSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' }, 400);
  }

  const data = parsed.data;
  if (data.price !== null && !hasPermission(auth.session, 'manage_prices')) {
    return json({ error: 'No tienes permiso para definir precios.' }, 403);
  }

  // Verify category exists
  const catRows = await dbQuery<RowDataPacket>('SELECT id FROM categories WHERE id = ? LIMIT 1', [
    data.categoryId,
  ]);
  if (catRows.length === 0) {
    return json({ error: 'La categoría seleccionada no existe.' }, 400);
  }

  const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
  let finalSlug = baseSlug || `producto-${Date.now()}`;
  const slugExists = await dbQuery<RowDataPacket>(
    'SELECT id FROM products WHERE slug = ? LIMIT 1',
    [finalSlug],
  );
  if (slugExists.length > 0) {
    finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
  }

  const productId = randomId();
  await dbTransaction(async (conn) => {
    await conn.execute(
      `INSERT INTO products (
         id, slug, name, short_description, description, price, category_id,
         available, featured, customizable, badge, size, production_time, materials, tags_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        finalSlug,
        data.name,
        data.shortDescription,
        data.description,
        data.price,
        data.categoryId,
        data.available ? 1 : 0,
        data.featured ? 1 : 0,
        data.customizable ? 1 : 0,
        data.badge || null,
        data.size,
        data.productionTime,
        data.materials,
        JSON.stringify(data.tags),
      ],
    );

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

  await writeAuditLog({
    adminId: auth.session.adminId,
    adminEmail: auth.session.email,
    action: 'CREATE_PRODUCT',
    entityType: 'product',
    entityId: productId,
    details: `${data.name} (${data.price === null ? 'Consultar precio' : `$${data.price}`})`,
    ipHash: getClientIpHash(request),
  });

  return json({ ok: true, id: productId, slug: finalSlug }, 201);
};

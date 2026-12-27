import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { destroyCloudinaryImage } from '../../../../lib/server/cloudinary';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, writeAuditLog } from '../../../../lib/server/security';

interface CountRow extends RowDataPacket {
  cnt: number;
}

interface CatRow extends RowDataPacket {
  id: string;
  name: string;
  image_public_id: string | null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_categories', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  const id = (params.id ?? '').trim();
  if (!id || id.length > 36) return json({ error: 'ID inválido.' }, 400);

  const [catRows, prodCount, galCount] = await Promise.all([
    dbQuery<CatRow>('SELECT id, name, image_public_id FROM categories WHERE id = ? LIMIT 1', [id]),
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

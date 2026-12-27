import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2/promise';
import { requireApiAdmin } from '../../../../lib/server/auth';
import { destroyCloudinaryImage } from '../../../../lib/server/cloudinary';
import { dbExecute, dbQuery } from '../../../../lib/server/db';
import { getClientIpHash, writeAuditLog } from '../../../../lib/server/security';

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

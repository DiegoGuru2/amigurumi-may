import type { APIRoute } from 'astro';
import { requireApiAdmin } from '../../../lib/server/auth';
import { uploadImageToCloudinary } from '../../../lib/server/cloudinary';
import { getClientIpHash, writeAuditLog } from '../../../lib/server/security';

const ALLOWED_FOLDERS = new Set([
  'amigurumi-may/products',
  'amigurumi-may/gallery',
  'amigurumi-may/categories',
]);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireApiAdmin(request, cookies, 'manage_uploads', true);
  if ('errorResponse' in auth) return auth.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: 'No se pudo leer el archivo enviado.' }, 400);
  }

  const file = formData.get('file');
  const rawFolder = String(formData.get('folder') || 'amigurumi-may/products');
  const folder = ALLOWED_FOLDERS.has(rawFolder)
    ? (rawFolder as 'amigurumi-may/products' | 'amigurumi-may/gallery' | 'amigurumi-may/categories')
    : 'amigurumi-may/products';

  if (!(file instanceof File)) {
    return json({ error: 'Selecciona una imagen válida.' }, 400);
  }

  try {
    const uploaded = await uploadImageToCloudinary(file, folder);
    await writeAuditLog({
      adminId: auth.session.adminId,
      adminEmail: auth.session.email,
      action: 'UPLOAD_IMAGE',
      entityType: 'cloudinary',
      entityId: uploaded.publicId,
      details: `Subida a ${folder}`,
      ipHash: getClientIpHash(request),
    });
    return json({ ok: true, ...uploaded }, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al subir imagen.';
    return json({ error: message }, 400);
  }
};

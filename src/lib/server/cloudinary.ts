import crypto from 'node:crypto';
import { detectImageMimeFromBytes } from './security';

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB strict cap

function readEnv(key: string): string {
  const fromImportMeta = (import.meta.env as Record<string, string | undefined>)[key];
  return (fromImportMeta ?? process.env[key] ?? '').trim();
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    readEnv('CLOUDINARY_CLOUD_NAME') &&
      readEnv('CLOUDINARY_API_KEY') &&
      readEnv('CLOUDINARY_API_SECRET'),
  );
}

function signCloudinaryParams(params: Record<string, string>, apiSecret: string): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

export async function uploadImageToCloudinary(
  file: File,
  folder: 'amigurumi-may/products' | 'amigurumi-may/gallery' | 'amigurumi-may/categories',
): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary no está configurado en las variables de entorno.');
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen debe pesar menos de 8 MB.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detectedMime = detectImageMimeFromBytes(buffer);
  if (!detectedMime) {
    throw new Error('Formato no permitido. Solo se aceptan imágenes reales JPG, PNG o WebP.');
  }

  const cloudName = readEnv('CLOUDINARY_CLOUD_NAME');
  const apiKey = readEnv('CLOUDINARY_API_KEY');
  const apiSecret = readEnv('CLOUDINARY_API_SECRET');
  const timestamp = String(Math.floor(Date.now() / 1000));

  const paramsToSign = {
    folder,
    timestamp,
  };
  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  const formData = new FormData();
  const blob = new Blob([buffer], { type: detectedMime });
  formData.append('file', blob, `upload.${detectedMime.split('/')[1]}`);
  formData.append('api_key', apiKey);
  formData.append('timestamp', timestamp);
  formData.append('folder', folder);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );

  const data = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url || !data.public_id) {
    throw new Error(data.error?.message || 'Error al subir la imagen a Cloudinary.');
  }

  // Apply automatic WebP/AVIF & quality optimization delivery transform
  const optimizedUrl = data.secure_url.replace('/upload/', '/upload/f_auto,q_auto/');
  return {
    url: optimizedUrl,
    publicId: data.public_id,
  };
}

export async function destroyCloudinaryImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;
  if (!/^[a-zA-Z0-9_\-/]+$/.test(publicId)) return;

  try {
    const cloudName = readEnv('CLOUDINARY_CLOUD_NAME');
    const apiKey = readEnv('CLOUDINARY_API_KEY');
    const apiSecret = readEnv('CLOUDINARY_API_SECRET');
    const timestamp = String(Math.floor(Date.now() / 1000));

    const signature = signCloudinaryParams({ public_id: publicId, timestamp }, apiSecret);
    const body = new URLSearchParams({
      public_id: publicId,
      api_key: apiKey,
      timestamp,
      signature,
    });

    await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
      method: 'POST',
      body,
    });
  } catch {
    // Cleanup errors should not block database deletions
  }
}

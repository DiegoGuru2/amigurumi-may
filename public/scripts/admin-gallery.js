const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const form = document.getElementById('gallery-form');
const titleEl = document.getElementById('gf-title');
const catEl = document.getElementById('gf-category');
const sizeEl = document.getElementById('gf-size');
const capEl = document.getElementById('gf-caption');
const fileEl = document.getElementById('gf-file');
const previewEl = document.getElementById('gf-preview');
const statusEl = document.getElementById('gf-upload-status');
const feedbackEl = document.getElementById('gf-feedback');

let uploadedUrl = '';
let uploadedPublicId = '';

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

fileEl?.addEventListener('change', async () => {
  if (!(fileEl instanceof HTMLInputElement) || !fileEl.files?.[0]) return;
  if (statusEl) statusEl.textContent = 'Subiendo fotografía a Cloudinary...';
  try {
    const fd = new FormData();
    fd.append('file', fileEl.files[0]);
    fd.append('folder', 'amigurumi-may/gallery');
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al subir foto.');
    uploadedUrl = data.url;
    uploadedPublicId = data.publicId;
    if (previewEl instanceof HTMLImageElement) {
      previewEl.src = uploadedUrl;
      previewEl.classList.remove('hidden');
    }
    if (statusEl) statusEl.textContent = 'Foto lista en Cloudinary.';
  } catch (err) {
    if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Error al subir.';
  } finally {
    fileEl.value = '';
  }
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!uploadedUrl) {
    showFeedback('Primero selecciona y sube una fotografía.', true);
    return;
  }

  try {
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        title: titleEl instanceof HTMLInputElement ? titleEl.value.trim() : '',
        categoryId: catEl instanceof HTMLSelectElement ? catEl.value : '',
        size: sizeEl instanceof HTMLInputElement ? sizeEl.value.trim() || null : null,
        caption: capEl instanceof HTMLInputElement ? capEl.value.trim() : '',
        imageUrl: uploadedUrl,
        imagePublicId: uploadedPublicId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo publicar.');
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar.', true);
  }
});

document.querySelectorAll('[data-delete-gallery]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-gallery');
    const title = btn.getAttribute('data-delete-title') || 'esta foto';
    if (!id || !window.confirm(`¿Eliminar "${title}" de la galería?`)) return;
    const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) window.location.reload();
  });
});

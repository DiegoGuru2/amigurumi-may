const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const form = document.getElementById('category-form');
const nameEl = document.getElementById('cf-name');
const accentEl = document.getElementById('cf-accent');
const descEl = document.getElementById('cf-desc');
const fileEl = document.getElementById('cf-file');
const previewEl = document.getElementById('cf-preview');
const statusEl = document.getElementById('cf-upload-status');
const feedbackEl = document.getElementById('cf-feedback');

let imageUrl = '';
let imagePublicId = '';

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

fileEl?.addEventListener('change', async () => {
  if (!(fileEl instanceof HTMLInputElement) || !fileEl.files?.[0]) return;
  if (statusEl) statusEl.textContent = 'Subiendo portada a Cloudinary...';
  try {
    const fd = new FormData();
    fd.append('file', fileEl.files[0]);
    fd.append('folder', 'amigurumi-may/categories');
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al subir portada.');
    imageUrl = data.url;
    imagePublicId = data.publicId;
    if (previewEl instanceof HTMLImageElement) {
      previewEl.src = imageUrl;
      previewEl.classList.remove('hidden');
    }
    if (statusEl) statusEl.textContent = 'Portada subida correctamente.';
  } catch (err) {
    if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Error al subir.';
  } finally {
    fileEl.value = '';
  }
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!imageUrl) {
    showFeedback('Sube primero una imagen de portada.', true);
    return;
  }
  try {
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        name: nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '',
        accentLabel: accentEl instanceof HTMLInputElement ? accentEl.value.trim() : '',
        shortDescription: descEl instanceof HTMLInputElement ? descEl.value.trim() : '',
        imageUrl,
        imagePublicId: imagePublicId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo crear la categoría.');
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar.', true);
  }
});

document.querySelectorAll('[data-delete-cat]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-cat');
    const name = btn.getAttribute('data-delete-name') || 'esta categoría';
    if (!id || !window.confirm(`¿Eliminar la categoría "${name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      window.location.reload();
    } else {
      window.alert(data.error || 'No se pudo eliminar.');
    }
  });
});

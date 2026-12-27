import { showAdminConfirm, showAdminNotice } from '/scripts/admin-common.js';

const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const modal = document.getElementById('gallery-modal');
const modalTitle = document.getElementById('gf-modal-title');
const btnNew = document.getElementById('btn-new-gallery');
const btnClose = document.getElementById('gf-close');
const btnCancel = document.getElementById('gf-cancel');
const form = document.getElementById('gallery-form');
const idEl = document.getElementById('gf-id');
const titleEl = document.getElementById('gf-title');
const catEl = document.getElementById('gf-category');
const sizeEl = document.getElementById('gf-size');
const capEl = document.getElementById('gf-caption');
const fileEl = document.getElementById('gf-file');
const previewEl = document.getElementById('gf-preview');
const statusEl = document.getElementById('gf-upload-status');
const feedbackEl = document.getElementById('gf-feedback');
const submitBtn = document.getElementById('gf-submit');

let uploadedUrl = '';
let uploadedPublicId = undefined;

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

function openModal(item = null) {
  if (!modal || !modalTitle) return;
  feedbackEl?.classList.add('hidden');
  if (!item) {
    modalTitle.textContent = 'Subir fotografía a galería';
    if (submitBtn) submitBtn.textContent = 'Publicar fotografía';
    if (idEl instanceof HTMLInputElement) idEl.value = '';
    if (titleEl instanceof HTMLInputElement) titleEl.value = '';
    if (sizeEl instanceof HTMLInputElement) sizeEl.value = '';
    if (capEl instanceof HTMLInputElement) capEl.value = '';
    uploadedUrl = '';
    uploadedPublicId = undefined;
    previewEl?.classList.add('hidden');
    if (statusEl) statusEl.textContent = 'JPG, PNG o WebP (máx. 8 MB).';
  } else {
    modalTitle.textContent = `Editando: ${item.title}`;
    if (submitBtn) submitBtn.textContent = 'Guardar cambios';
    if (idEl instanceof HTMLInputElement) idEl.value = item.id;
    if (titleEl instanceof HTMLInputElement) titleEl.value = item.title;
    if (catEl instanceof HTMLSelectElement && item.categoryId) catEl.value = item.categoryId;
    if (sizeEl instanceof HTMLInputElement) sizeEl.value = item.size || '';
    if (capEl instanceof HTMLInputElement) capEl.value = item.caption || '';
    uploadedUrl = item.imageUrl || '';
    uploadedPublicId = undefined;
    if (previewEl instanceof HTMLImageElement && uploadedUrl) {
      previewEl.src = uploadedUrl;
      previewEl.classList.remove('hidden');
    }
    if (statusEl) statusEl.textContent = 'Puedes mantener la foto actual o subir una nueva.';
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

function closeModal() {
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

btnNew?.addEventListener('click', () => openModal(null));
btnClose?.addEventListener('click', closeModal);
btnCancel?.addEventListener('click', closeModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeModal();
});

document.querySelectorAll('[data-edit-gallery]').forEach((btn) => {
  btn.addEventListener('click', () => {
    try {
      openModal(JSON.parse(btn.getAttribute('data-edit-gallery') || '{}'));
    } catch {
      // ignore
    }
  });
});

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

  const editId = idEl instanceof HTMLInputElement ? idEl.value.trim() : '';
  const endpoint = editId ? `/api/admin/gallery/${encodeURIComponent(editId)}` : '/api/admin/gallery';
  const method = editId ? 'PUT' : 'POST';

  try {
    const payload = {
      title: titleEl instanceof HTMLInputElement ? titleEl.value.trim() : '',
      categoryId: catEl instanceof HTMLSelectElement ? catEl.value : '',
      size: sizeEl instanceof HTMLInputElement ? sizeEl.value.trim() || null : null,
      caption: capEl instanceof HTMLInputElement ? capEl.value.trim() : '',
      imageUrl: uploadedUrl,
      ...(uploadedPublicId !== undefined ? { imagePublicId: uploadedPublicId } : {}),
    };

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar.');

    closeModal();
    await showAdminNotice(
      editId ? 'Fotografía actualizada' : 'Fotografía publicada',
      `"${payload.title}" ya está actualizada en la galería.`,
    );
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar.', true);
  }
});

document.querySelectorAll('[data-delete-gallery]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-gallery');
    const title = btn.getAttribute('data-delete-title') || 'esta foto';
    if (!id) return;
    const confirmed = await showAdminConfirm(
      'Eliminar foto de galería',
      `¿Seguro que deseas eliminar "${title}" de la galería?`,
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      await showAdminNotice('Eliminada', `"${title}" se quitó de la galería.`);
      window.location.reload();
    }
  });
});

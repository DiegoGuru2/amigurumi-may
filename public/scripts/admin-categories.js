import { showAdminConfirm, showAdminNotice } from '/scripts/admin-common.js';

const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const modal = document.getElementById('category-modal');
const modalTitle = document.getElementById('cf-modal-title');
const btnNew = document.getElementById('btn-new-category');
const btnClose = document.getElementById('cf-close');
const btnCancel = document.getElementById('cf-cancel');
const submitBtn = document.getElementById('cf-submit');
const form = document.getElementById('category-form');
const idEl = document.getElementById('cf-id');
const nameEl = document.getElementById('cf-name');
const accentEl = document.getElementById('cf-accent');
const descEl = document.getElementById('cf-desc');
const orderEl = document.getElementById('cf-order');
const fileEl = document.getElementById('cf-file');
const previewEl = document.getElementById('cf-preview');
const statusEl = document.getElementById('cf-upload-status');
const feedbackEl = document.getElementById('cf-feedback');

let imageUrl = '';
let imagePublicId = undefined;

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

function openModal(cat = null) {
  if (!modal || !modalTitle) return;
  feedbackEl?.classList.add('hidden');
  if (!cat) {
    modalTitle.textContent = 'Nueva categoría';
    if (submitBtn) submitBtn.textContent = 'Crear categoría';
    if (idEl instanceof HTMLInputElement) idEl.value = '';
    if (nameEl instanceof HTMLInputElement) nameEl.value = '';
    if (accentEl instanceof HTMLInputElement) accentEl.value = '';
    if (descEl instanceof HTMLInputElement) descEl.value = '';
    if (orderEl instanceof HTMLInputElement) orderEl.value = '10';
    imageUrl = '';
    imagePublicId = undefined;
    previewEl?.classList.add('hidden');
    if (statusEl) statusEl.textContent = 'Sube una imagen representativa (JPG/PNG/WebP).';
  } else {
    modalTitle.textContent = `Editando: ${cat.name}`;
    if (submitBtn) submitBtn.textContent = 'Guardar cambios';
    if (idEl instanceof HTMLInputElement) idEl.value = cat.id;
    if (nameEl instanceof HTMLInputElement) nameEl.value = cat.name;
    if (accentEl instanceof HTMLInputElement) accentEl.value = cat.accentLabel;
    if (descEl instanceof HTMLInputElement) descEl.value = cat.shortDescription;
    if (orderEl instanceof HTMLInputElement) orderEl.value = String(cat.sortOrder ?? 10);
    imageUrl = cat.imageUrl || '';
    imagePublicId = undefined;
    if (previewEl instanceof HTMLImageElement && imageUrl) {
      previewEl.src = imageUrl;
      previewEl.classList.remove('hidden');
    }
    if (statusEl) statusEl.textContent = 'Mantén la portada actual o sube una nueva.';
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

document.querySelectorAll('[data-edit-cat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    try {
      openModal(JSON.parse(btn.getAttribute('data-edit-cat') || '{}'));
    } catch {
      // ignore
    }
  });
});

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

  const editId = idEl instanceof HTMLInputElement ? idEl.value.trim() : '';
  const endpoint = editId ? `/api/admin/categories/${encodeURIComponent(editId)}` : '/api/admin/categories';
  const method = editId ? 'PUT' : 'POST';

  try {
    const payload = {
      name: nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '',
      accentLabel: accentEl instanceof HTMLInputElement ? accentEl.value.trim() : '',
      shortDescription: descEl instanceof HTMLInputElement ? descEl.value.trim() : '',
      sortOrder: orderEl instanceof HTMLInputElement ? Number(orderEl.value || 10) : 10,
      imageUrl,
      ...(imagePublicId !== undefined ? { imagePublicId } : {}),
    };
    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar la categoría.');
    closeModal();
    await showAdminNotice(
      editId ? 'Categoría actualizada' : 'Categoría creada',
      `"${payload.name}" se guardó correctamente.`,
    );
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar.', true);
  }
});

document.querySelectorAll('[data-delete-cat]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-cat');
    const name = btn.getAttribute('data-delete-name') || 'esta categoría';
    if (!id) return;
    const confirmed = await showAdminConfirm(
      'Eliminar categoría',
      `¿Eliminar la categoría "${name}"? Solo se permite si no tiene productos o fotos asociadas.`,
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      await showAdminNotice('Categoría eliminada', `"${name}" fue eliminada.`);
      window.location.reload();
    } else {
      await showAdminNotice('No se puede eliminar', data.error || 'No se pudo eliminar.', true);
    }
  });
});

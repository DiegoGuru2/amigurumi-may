import { showAdminConfirm, showAdminNotice } from '/scripts/admin-common.js';

const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const modal = document.getElementById('product-modal');
const formTitle = document.getElementById('product-form-title');
const form = document.getElementById('product-form');
const btnNew = document.getElementById('btn-new-product');
const btnClose = document.getElementById('btn-close-form');
const btnCancel = document.getElementById('pf-cancel');
const submitBtn = document.getElementById('pf-submit');
const fileInput = document.getElementById('pf-file-input');
const uploadStatus = document.getElementById('pf-upload-status');
const imagesList = document.getElementById('pf-images-list');
const feedbackEl = document.getElementById('pf-feedback');

const idEl = document.getElementById('pf-id');
const nameEl = document.getElementById('pf-name');
const catEl = document.getElementById('pf-category');
const priceEl = document.getElementById('pf-price');
const sizeEl = document.getElementById('pf-size');
const timeEl = document.getElementById('pf-time');
const badgeEl = document.getElementById('pf-badge');
const matEl = document.getElementById('pf-materials');
const tagsEl = document.getElementById('pf-tags');
const shortEl = document.getElementById('pf-short');
const descEl = document.getElementById('pf-desc');
const availEl = document.getElementById('pf-available');
const featEl = document.getElementById('pf-featured');
const custEl = document.getElementById('pf-customizable');

/** @type {Array<{url: string, publicId?: string | null, alt: string}>} */
let currentImages = [];

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

function renderImages() {
  if (!imagesList) return;
  imagesList.replaceChildren();
  currentImages.forEach((img, index) => {
    const wrap = document.createElement('div');
    wrap.className = 'relative rounded-2xl border border-lilac bg-white p-1.5 flex flex-col items-center gap-1.5 w-24';

    const elImg = document.createElement('img');
    elImg.src = img.url;
    elImg.alt = img.alt || 'Foto producto';
    elImg.className = 'h-20 w-20 rounded-xl object-cover';

    const label = document.createElement('span');
    label.className = 'text-[10px] font-bold text-plum';
    label.textContent = index === 0 ? 'Portada' : `Foto ${index + 1}`;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'text-[10px] font-bold text-red-600 hover:underline cursor-pointer';
    delBtn.textContent = 'Quitar';
    delBtn.addEventListener('click', () => {
      currentImages.splice(index, 1);
      renderImages();
    });

    wrap.append(elImg, label, delBtn);
    imagesList.appendChild(wrap);
  });
}

function openModal(product = null) {
  if (!modal || !formTitle) return;
  feedbackEl?.classList.add('hidden');
  uploadStatus?.classList.add('hidden');

  if (!product) {
    formTitle.textContent = 'Nuevo producto';
    if (submitBtn) submitBtn.textContent = 'Crear producto';
    if (idEl instanceof HTMLInputElement) idEl.value = '';
    if (nameEl instanceof HTMLInputElement) nameEl.value = '';
    if (priceEl instanceof HTMLInputElement) priceEl.value = '';
    if (sizeEl instanceof HTMLInputElement) sizeEl.value = '15 cm aprox.';
    if (timeEl instanceof HTMLInputElement) timeEl.value = '2 a 4 días hábiles';
    if (badgeEl instanceof HTMLInputElement) badgeEl.value = '';
    if (matEl instanceof HTMLInputElement) matEl.value = 'Hilo de algodón mercerizado y relleno hipoalergénico';
    if (tagsEl instanceof HTMLInputElement) tagsEl.value = '';
    if (shortEl instanceof HTMLInputElement) shortEl.value = '';
    if (descEl instanceof HTMLTextAreaElement) descEl.value = '';
    if (availEl instanceof HTMLInputElement) availEl.checked = true;
    if (featEl instanceof HTMLInputElement) featEl.checked = false;
    if (custEl instanceof HTMLInputElement) custEl.checked = true;
    currentImages = [];
  } else {
    formTitle.textContent = `Editando: ${product.name}`;
    if (submitBtn) submitBtn.textContent = 'Guardar cambios';
    if (idEl instanceof HTMLInputElement) idEl.value = product.id;
    if (nameEl instanceof HTMLInputElement) nameEl.value = product.name;
    if (catEl instanceof HTMLSelectElement && product.categoryId) catEl.value = product.categoryId;
    if (priceEl instanceof HTMLInputElement) priceEl.value = product.price === null ? '' : String(product.price);
    if (sizeEl instanceof HTMLInputElement) sizeEl.value = product.size;
    if (timeEl instanceof HTMLInputElement) timeEl.value = product.productionTime;
    if (badgeEl instanceof HTMLInputElement) badgeEl.value = product.badge || '';
    if (matEl instanceof HTMLInputElement) matEl.value = product.materials;
    if (tagsEl instanceof HTMLInputElement) tagsEl.value = (product.tags || []).join(', ');
    if (shortEl instanceof HTMLInputElement) shortEl.value = product.shortDescription;
    if (descEl instanceof HTMLTextAreaElement) descEl.value = product.description;
    if (availEl instanceof HTMLInputElement) availEl.checked = Boolean(product.available);
    if (featEl instanceof HTMLInputElement) featEl.checked = Boolean(product.featured);
    if (custEl instanceof HTMLInputElement) custEl.checked = Boolean(product.customizable);
    currentImages = (product.images || []).map((i) => ({
      url: i.url,
      publicId: i.publicId || null,
      alt: i.alt || product.name,
    }));
  }

  renderImages();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  if (nameEl instanceof HTMLInputElement) nameEl.focus();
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

document.querySelectorAll('[data-edit-product]').forEach((btn) => {
  btn.addEventListener('click', () => {
    try {
      const data = JSON.parse(btn.getAttribute('data-edit-product') || '{}');
      openModal(data);
    } catch {
      // ignore invalid data
    }
  });
});

fileInput?.addEventListener('change', async () => {
  if (!(fileInput instanceof HTMLInputElement) || !fileInput.files?.[0]) return;
  const file = fileInput.files[0];
  if (uploadStatus) {
    uploadStatus.textContent = 'Subiendo fotografía segura a Cloudinary...';
    uploadStatus.classList.remove('hidden');
  }

  try {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'amigurumi-may/products');
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al subir foto.');

    const prodName = nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '';
    currentImages.push({
      url: data.url,
      publicId: data.publicId,
      alt: prodName || 'Creación tejida de Amigurumi May',
    });
    renderImages();
    if (uploadStatus) uploadStatus.textContent = 'Fotografía subida correctamente a Cloudinary.';
  } catch (err) {
    if (uploadStatus) {
      uploadStatus.textContent = err instanceof Error ? err.message : 'Error al subir imagen.';
    }
  } finally {
    fileInput.value = '';
  }
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (currentImages.length === 0) {
    showFeedback('Debes subir al menos una fotografía del producto.', true);
    return;
  }

  const rawPrice = priceEl instanceof HTMLInputElement ? priceEl.value.trim() : '';
  const price = rawPrice === '' ? null : Number(rawPrice);
  const tags = (tagsEl instanceof HTMLInputElement ? tagsEl.value : '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const payload = {
    name: nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '',
    categoryId: catEl instanceof HTMLSelectElement ? catEl.value : '',
    price,
    size: sizeEl instanceof HTMLInputElement ? sizeEl.value.trim() : 'Por definir',
    productionTime: timeEl instanceof HTMLInputElement ? timeEl.value.trim() : '2 a 5 días hábiles',
    badge: badgeEl instanceof HTMLInputElement ? badgeEl.value.trim() || null : null,
    materials: matEl instanceof HTMLInputElement ? matEl.value.trim() : 'Hilo de algodón',
    tags,
    shortDescription: shortEl instanceof HTMLInputElement ? shortEl.value.trim() : '',
    description: descEl instanceof HTMLTextAreaElement ? descEl.value.trim() : '',
    available: availEl instanceof HTMLInputElement ? availEl.checked : true,
    featured: featEl instanceof HTMLInputElement ? featEl.checked : false,
    customizable: custEl instanceof HTMLInputElement ? custEl.checked : true,
    images: currentImages,
  };

  const editId = idEl instanceof HTMLInputElement ? idEl.value.trim() : '';
  const endpoint = editId ? `/api/admin/products/${encodeURIComponent(editId)}` : '/api/admin/products';
  const method = editId ? 'PUT' : 'POST';

  if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = true;

  try {
    const res = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar el producto.');

    closeModal();
    await showAdminNotice(
      editId ? 'Producto actualizado' : 'Producto creado',
      `"${payload.name}" se guardó correctamente y ya está visible en la tienda.`,
    );
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar.', true);
    if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = false;
  }
});

document.querySelectorAll('[data-delete-product]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-product');
    const name = btn.getAttribute('data-delete-name') || 'este producto';
    if (!id) return;
    const confirmed = await showAdminConfirm(
      'Eliminar producto',
      `¿Deseas eliminar "${name}" definitivamente del catálogo? También se borrarán sus imágenes de Cloudinary.`,
      'Sí, eliminar',
    );
    if (!confirmed) return;

    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      await showAdminNotice('Producto eliminado', `"${name}" fue eliminado del catálogo.`);
      window.location.reload();
    } else {
      const data = await res.json().catch(() => ({}));
      await showAdminNotice('Error al eliminar', data.error || 'No se pudo eliminar.', true);
    }
  });
});

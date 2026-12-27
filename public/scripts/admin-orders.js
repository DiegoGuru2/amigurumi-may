import { showAdminConfirm, showAdminNotice } from '/scripts/admin-common.js';

const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const modal = document.getElementById('order-modal');
const titleEl = document.getElementById('om-title');
const closeBtn = document.getElementById('om-close');
const cancelBtn = document.getElementById('om-cancel');
const form = document.getElementById('order-edit-form');
const idEl = document.getElementById('om-id');
const statusEl = document.getElementById('om-status');
const priceEl = document.getElementById('om-price');
const notesEl = document.getElementById('om-notes');
const feedbackEl = document.getElementById('om-feedback');

function openModal(order) {
  if (!modal) return;
  feedbackEl?.classList.add('hidden');
  if (titleEl) titleEl.textContent = `Pedido de ${order.customerName}`;
  if (idEl instanceof HTMLInputElement) idEl.value = order.id;
  if (statusEl instanceof HTMLSelectElement) statusEl.value = order.status || 'pendiente';
  if (priceEl instanceof HTMLInputElement) priceEl.value = order.totalPrice === '' ? '' : String(order.totalPrice);
  if (notesEl instanceof HTMLTextAreaElement) notesEl.value = order.notes || '';
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

function closeModal() {
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

closeBtn?.addEventListener('click', closeModal);
cancelBtn?.addEventListener('click', closeModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeModal();
});

document.querySelectorAll('[data-edit-order]').forEach((btn) => {
  btn.addEventListener('click', () => {
    try {
      openModal(JSON.parse(btn.getAttribute('data-edit-order') || '{}'));
    } catch {
      // ignore
    }
  });
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = idEl instanceof HTMLInputElement ? idEl.value.trim() : '';
  if (!id) return;
  const rawPrice = priceEl instanceof HTMLInputElement ? priceEl.value.trim() : '';

  try {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        status: statusEl instanceof HTMLSelectElement ? statusEl.value : 'pendiente',
        totalPrice: rawPrice === '' ? null : Number(rawPrice),
        notes: notesEl instanceof HTMLTextAreaElement ? notesEl.value.trim() : '',
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo actualizar.');
    closeModal();
    await showAdminNotice('Pedido actualizado', 'Los cambios del pedido se guardaron correctamente.');
    window.location.reload();
  } catch (err) {
    if (feedbackEl) {
      feedbackEl.textContent = err instanceof Error ? err.message : 'Error al actualizar.';
      feedbackEl.classList.remove('hidden');
      feedbackEl.classList.add('bg-red-50', 'text-red-700');
    }
  }
});

document.querySelectorAll('[data-delete-order]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-order');
    const customer = btn.getAttribute('data-order-customer') || 'este cliente';
    if (!id) return;
    const confirmed = await showAdminConfirm(
      'Eliminar solicitud',
      `¿Eliminar el registro de pedido de "${customer}"?`,
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      await showAdminNotice('Eliminado', 'La solicitud fue eliminada.');
      window.location.reload();
    }
  });
});

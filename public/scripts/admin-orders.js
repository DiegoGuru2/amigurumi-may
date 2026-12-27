const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const feedbackEl = document.getElementById('orders-feedback');

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

document.querySelectorAll('[data-save-order]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-save-order');
    if (!id) return;
    const statusSel = document.querySelector(`[data-order-status="${CSS.escape(id)}"]`);
    const priceInput = document.querySelector(`[data-order-price="${CSS.escape(id)}"]`);
    const rawPrice = priceInput instanceof HTMLInputElement ? priceInput.value.trim() : '';

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({
          status: statusSel instanceof HTMLSelectElement ? statusSel.value : 'pendiente',
          totalPrice: rawPrice === '' ? null : Number(rawPrice),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar.');
      showFeedback('Pedido actualizado correctamente.');
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Error al actualizar.', true);
    }
  });
});

document.querySelectorAll('[data-delete-order]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-delete-order');
    if (!id || !window.confirm('¿Eliminar este registro de pedido?')) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) window.location.reload();
  });
});

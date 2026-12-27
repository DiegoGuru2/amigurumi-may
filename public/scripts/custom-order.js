const form = document.getElementById('custom-order-form');
const nameInput = document.getElementById('cust-name');
const typeSelect = document.getElementById('cust-type');
const sizeSelect = document.getElementById('cust-size');
const dateInput = document.getElementById('cust-date');
const refInput = document.getElementById('cust-ref');
const notesInput = document.getElementById('cust-notes');
const honeypotInput = document.getElementById('cust-website');
const previewEl = document.getElementById('wa-preview');
const colorButtons = Array.from(document.querySelectorAll('[data-color-chip]'));

const selectedColors = new Set();

function safeText(el, maxLen) {
  if (!el || !('value' in el)) return '';
  return String(el.value).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

const refParam = new URLSearchParams(window.location.search).get('referencia');
if (refParam && refInput && 'value' in refInput) {
  refInput.value = refParam.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 120);
}

function buildMessage() {
  const lines = ['¡Hola Amigurumi May! ♡ Quisiera cotizar un pedido personalizado:'];
  const name = safeText(nameInput, 60);
  const type = safeText(typeSelect, 60);
  const size = safeText(sizeSelect, 60);
  const ref = safeText(refInput, 120);
  const date = safeText(dateInput, 20);
  const notes = safeText(notesInput, 500);

  if (name) lines.push(`• Nombre: ${name}`);
  if (type) lines.push(`• Tipo: ${type}`);
  if (size) lines.push(`• Tamaño: ${size}`);
  if (ref) lines.push(`• Referencia: ${ref}`);
  if (selectedColors.size > 0) {
    lines.push(`• Colores: ${Array.from(selectedColors).join(', ')}`);
  }
  if (date) lines.push(`• Fecha ideal: ${date}`);
  if (notes) lines.push(`• Detalles: ${notes}`);

  return lines.join('\n');
}

function updatePreview() {
  if (previewEl) {
    previewEl.textContent = buildMessage();
  }
}

colorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const color = btn.dataset.colorChip;
    if (!color) return;
    if (selectedColors.has(color)) {
      selectedColors.delete(color);
      btn.classList.remove('bg-plum', 'text-white', 'border-plum');
      btn.classList.add('bg-cream', 'text-ink', 'border-lilac');
    } else {
      selectedColors.add(color);
      btn.classList.add('bg-plum', 'text-white', 'border-plum');
      btn.classList.remove('bg-cream', 'text-ink', 'border-lilac');
    }
    updatePreview();
  });
});

[nameInput, typeSelect, sizeSelect, dateInput, refInput, notesInput].forEach((el) => {
  el?.addEventListener('input', updatePreview);
  el?.addEventListener('change', updatePreview);
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const waNumber = (form.dataset.waNumber ?? '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(waNumber)) return;

  const message = buildMessage();
  const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

  // Save safely into TiDB orders table via hardened API (best-effort without blocking WhatsApp)
  try {
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: safeText(nameInput, 120) || 'Cliente Web',
        source: 'personalizados',
        requestType: safeText(typeSelect, 80) || 'Pedido personalizado',
        referenceProduct: safeText(refInput, 160),
        sizePreference: safeText(sizeSelect, 80),
        colors: Array.from(selectedColors).join(', '),
        desiredDate: safeText(dateInput, 30),
        notes: safeText(notesInput, 1500),
        website: safeText(honeypotInput, 50),
      }),
    });
  } catch {
    // Still let customer continue to WhatsApp
  }

  window.open(url, '_blank', 'noopener,noreferrer');
});

updatePreview();

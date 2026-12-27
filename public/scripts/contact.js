const form = document.getElementById('contact-wa-form');
const nameEl = document.getElementById('c-name');
const topicEl = document.getElementById('c-topic');
const msgEl = document.getElementById('c-message');
const honeypotEl = document.getElementById('c-website');

function safeVal(el, maxLen) {
  if (!el || !('value' in el)) return '';
  return String(el.value).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const waNum = (form.dataset.waNumber ?? '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(waNum)) return;

  const customerName = safeVal(nameEl, 60) || 'un cliente';
  const topic = safeVal(topicEl, 60) || 'Consulta';
  const message = safeVal(msgEl, 500);

  const text = [
    `¡Hola Amigurumi May! Soy ${customerName}.`,
    `Motivo: ${topic}`,
    `Mensaje: ${message}`,
  ].join('\n');

  try {
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName,
        source: 'contacto',
        requestType: topic,
        notes: message,
        website: safeVal(honeypotEl, 50),
      }),
    });
  } catch {
    // Continue to WhatsApp
  }

  window.open(
    `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener,noreferrer',
  );
});

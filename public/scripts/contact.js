const form = document.getElementById('contact-wa-form');
const nameEl = document.getElementById('c-name');
const topicEl = document.getElementById('c-topic');
const msgEl = document.getElementById('c-message');

function safeVal(el, maxLen) {
  if (!el || !('value' in el)) return '';
  return String(el.value).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const waNum = (form.dataset.waNumber ?? '').replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(waNum)) return;

  const text = [
    `¡Hola Amigurumi May! Soy ${safeVal(nameEl, 60) || 'un cliente'}.`,
    `Motivo: ${safeVal(topicEl, 60) || 'Consulta'}`,
    `Mensaje: ${safeVal(msgEl, 500)}`,
  ].join('\n');

  window.open(
    `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener,noreferrer',
  );
});

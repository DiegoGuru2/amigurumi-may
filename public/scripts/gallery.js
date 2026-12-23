const chips = Array.from(document.querySelectorAll('[data-gallery-filter]'));
const cards = Array.from(document.querySelectorAll('[data-gallery-card]'));
const lightbox = document.getElementById('gallery-lightbox');
const lbImg = document.getElementById('lb-image');
const lbTitle = document.getElementById('lb-title');
const lbCaption = document.getElementById('lb-caption');
const lbWa = document.getElementById('lb-wa');
const lbClose = document.getElementById('lb-close');
const lbPrev = document.getElementById('lb-prev');
const lbNext = document.getElementById('lb-next');

let visibleCards = [...cards];
let currentIndex = 0;

function openLightbox(card) {
  visibleCards = cards.filter((c) => !c.classList.contains('hidden'));
  currentIndex = Math.max(0, visibleCards.indexOf(card));
  renderLightbox();
  lightbox?.classList.remove('hidden');
  lightbox?.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

function closeLightbox() {
  lightbox?.classList.add('hidden');
  lightbox?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

function renderLightbox() {
  const card = visibleCards[currentIndex];
  if (!card) return;
  const title = card.dataset.title ?? '';
  const caption = card.dataset.caption ?? '';
  const image = card.dataset.image ?? '';
  const waNum = (lightbox?.dataset.waNumber ?? '').replace(/\D/g, '');

  if (lbImg instanceof HTMLImageElement && image.startsWith('/')) {
    lbImg.src = image;
    lbImg.alt = title;
  }
  if (lbTitle) lbTitle.textContent = title;
  if (lbCaption) lbCaption.textContent = caption;
  if (lbWa instanceof HTMLAnchorElement && /^\d{8,15}$/.test(waNum)) {
    lbWa.href = `https://wa.me/${waNum}?text=${encodeURIComponent(
      `¡Hola Amigurumi May! Vi "${title}" en su galería y me gustaría pedir algo parecido ♡`,
    )}`;
  }
}

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const cat = chip.dataset.galleryFilter ?? 'all';
    chips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('bg-plum', active);
      c.classList.toggle('text-white', active);
      c.classList.toggle('shadow-sm', active);
      c.classList.toggle('hover:bg-plum-dark', active);
      c.classList.toggle('border', !active);
      c.classList.toggle('border-lilac', !active);
      c.classList.toggle('bg-white/90', !active);
      c.classList.toggle('text-plum', !active);
      c.classList.toggle('hover:bg-blush', !active);
    });
    cards.forEach((card) => {
      const show = cat === 'all' || card.dataset.category === cat;
      card.classList.toggle('hidden', !show);
    });
  });
});

cards.forEach((card) => card.addEventListener('click', () => openLightbox(card)));
lbClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});
lbPrev?.addEventListener('click', () => {
  if (!visibleCards.length) return;
  currentIndex = (currentIndex - 1 + visibleCards.length) % visibleCards.length;
  renderLightbox();
});
lbNext?.addEventListener('click', () => {
  if (!visibleCards.length) return;
  currentIndex = (currentIndex + 1) % visibleCards.length;
  renderLightbox();
});
window.addEventListener('keydown', (e) => {
  if (lightbox?.classList.contains('hidden')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') lbPrev?.click();
  if (e.key === 'ArrowRight') lbNext?.click();
});

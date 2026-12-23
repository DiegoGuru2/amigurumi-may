const mainImg = document.getElementById('detail-main-image');
const thumbBtns = Array.from(document.querySelectorAll('.thumb-btn'));

thumbBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const url = btn.dataset.thumbUrl;
    const alt = btn.dataset.thumbAlt;
    if (mainImg instanceof HTMLImageElement && url && url.startsWith('/')) {
      mainImg.src = url;
      if (alt) mainImg.alt = alt;
    }
    thumbBtns.forEach((other) => {
      const active = other === btn;
      other.classList.toggle('border-plum', active);
      other.classList.toggle('ring-2', active);
      other.classList.toggle('ring-lilac', active);
      other.classList.toggle('border-lilac/60', !active);
      other.classList.toggle('opacity-75', !active);
    });
  });
});

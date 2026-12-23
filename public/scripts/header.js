const toggleBtn = document.getElementById('mobile-menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');
const openIcon = document.getElementById('menu-icon-open');
const closeIcon = document.getElementById('menu-icon-close');

function setMenuOpen(open) {
  if (!mobileMenu || !toggleBtn) return;
  mobileMenu.classList.toggle('hidden', !open);
  toggleBtn.setAttribute('aria-expanded', String(open));
  openIcon?.classList.toggle('hidden', open);
  closeIcon?.classList.toggle('hidden', !open);
}

toggleBtn?.addEventListener('click', () => {
  const isCurrentlyClosed = mobileMenu?.classList.contains('hidden');
  setMenuOpen(Boolean(isCurrentlyClosed));
});

mobileMenu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mobileMenu && !mobileMenu.classList.contains('hidden')) {
    setMenuOpen(false);
    toggleBtn?.focus();
  }
});

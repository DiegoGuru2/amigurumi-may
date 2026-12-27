const root = document.getElementById('admin-root');
const csrfToken = root?.dataset.csrf ?? '';

const mobileBtn = document.getElementById('admin-mobile-toggle');
const navWrap = document.getElementById('admin-nav-wrap');
mobileBtn?.addEventListener('click', () => {
  const closed = navWrap?.classList.toggle('hidden');
  mobileBtn.setAttribute('aria-expanded', String(!closed));
});

const logoutBtn = document.getElementById('admin-logout-btn');
logoutBtn?.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
  } finally {
    window.location.href = '/admin/login';
  }
});

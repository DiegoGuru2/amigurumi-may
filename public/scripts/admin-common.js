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

// Shared branded confirm modal
const confirmModal = document.getElementById('am-confirm-modal');
const confirmTitle = document.getElementById('am-confirm-title');
const confirmMsg = document.getElementById('am-confirm-msg');
const confirmOk = document.getElementById('am-confirm-ok');
const confirmCancel = document.getElementById('am-confirm-cancel');

/** @type {((val: boolean) => void) | null} */
let confirmResolver = null;

function closeConfirm(result) {
  confirmModal?.classList.add('hidden');
  confirmModal?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
  if (confirmResolver) {
    const fn = confirmResolver;
    confirmResolver = null;
    fn(result);
  }
}

confirmOk?.addEventListener('click', () => closeConfirm(true));
confirmCancel?.addEventListener('click', () => closeConfirm(false));
confirmModal?.addEventListener('click', (e) => {
  if (e.target === confirmModal) closeConfirm(false);
});

// Shared branded status / saved modal
const statusModal = document.getElementById('am-status-modal');
const statusBadge = document.getElementById('am-status-badge');
const statusTitle = document.getElementById('am-status-title');
const statusMsg = document.getElementById('am-status-msg');
const statusOk = document.getElementById('am-status-ok');

/** @type {(() => void) | null} */
let statusResolver = null;

function closeStatus() {
  statusModal?.classList.add('hidden');
  statusModal?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
  if (statusResolver) {
    const fn = statusResolver;
    statusResolver = null;
    fn();
  }
}

statusOk?.addEventListener('click', closeStatus);
statusModal?.addEventListener('click', (e) => {
  if (e.target === statusModal) closeStatus();
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (confirmModal && !confirmModal.classList.contains('hidden')) closeConfirm(false);
  if (statusModal && !statusModal.classList.contains('hidden')) closeStatus();
});

/**
 * Branded confirmation dialog
 * @param {string} title
 * @param {string} message
 * @param {string} [okLabel]
 * @returns {Promise<boolean>}
 */
export function showAdminConfirm(title, message, okLabel = 'Sí, eliminar') {
  if (!confirmModal) return Promise.resolve(window.confirm(message));
  if (confirmTitle) confirmTitle.textContent = title;
  if (confirmMsg) confirmMsg.textContent = message;
  if (confirmOk) confirmOk.textContent = okLabel;
  confirmModal.classList.remove('hidden');
  confirmModal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

/**
 * Branded success / error modal
 * @param {string} title
 * @param {string} message
 * @param {boolean} [isError]
 * @returns {Promise<void>}
 */
export function showAdminNotice(title, message, isError = false) {
  if (!statusModal) {
    window.alert(message);
    return Promise.resolve();
  }
  if (statusTitle) statusTitle.textContent = title;
  if (statusMsg) statusMsg.textContent = message;
  if (statusBadge) {
    statusBadge.textContent = isError ? '!' : '✓';
    statusBadge.classList.toggle('bg-red-50', isError);
    statusBadge.classList.toggle('text-red-600', isError);
    statusBadge.classList.toggle('bg-sage-bg', !isError);
    statusBadge.classList.toggle('text-sage-dark', !isError);
  }
  statusModal.classList.remove('hidden');
  statusModal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
  return new Promise((resolve) => {
    statusResolver = resolve;
  });
}

import { showAdminNotice } from '/scripts/admin-common.js';

const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const modal = document.getElementById('user-modal');
const modalTitle = document.getElementById('um-title');
const btnNew = document.getElementById('btn-new-user');
const btnClose = document.getElementById('um-close');
const btnCancel = document.getElementById('um-cancel');
const form = document.getElementById('user-form');
const idEl = document.getElementById('uf-id');
const nameEl = document.getElementById('uf-name');
const emailEl = document.getElementById('uf-email');
const roleEl = document.getElementById('uf-role');
const activeWrap = document.getElementById('uf-active-wrap');
const activeEl = document.getElementById('uf-active');
const passLabel = document.getElementById('uf-pass-label');
const passEl = document.getElementById('uf-password');
const feedbackEl = document.getElementById('uf-feedback');
const submitBtn = document.getElementById('uf-submit');

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

function openModal(user = null) {
  if (!modal || !modalTitle) return;
  feedbackEl?.classList.add('hidden');
  if (!user) {
    modalTitle.textContent = 'Nuevo usuario administrador';
    if (submitBtn) submitBtn.textContent = 'Crear usuario';
    if (idEl instanceof HTMLInputElement) idEl.value = '';
    if (nameEl instanceof HTMLInputElement) nameEl.value = '';
    if (emailEl instanceof HTMLInputElement) emailEl.value = '';
    if (roleEl instanceof HTMLSelectElement) roleEl.value = 'owner';
    if (activeEl instanceof HTMLInputElement) activeEl.checked = true;
    activeWrap?.classList.add('hidden');
    if (passLabel) passLabel.textContent = 'Contraseña * (mín. 10 caracteres, mayús, minús y número)';
    if (passEl instanceof HTMLInputElement) {
      passEl.value = '';
      passEl.required = true;
      passEl.placeholder = 'Ej. MayTienda2026!';
    }
  } else {
    modalTitle.textContent = `Editando: ${user.fullName}`;
    if (submitBtn) submitBtn.textContent = 'Guardar cambios';
    if (idEl instanceof HTMLInputElement) idEl.value = user.id;
    if (nameEl instanceof HTMLInputElement) nameEl.value = user.fullName;
    if (emailEl instanceof HTMLInputElement) emailEl.value = user.email;
    if (roleEl instanceof HTMLSelectElement) roleEl.value = user.roleCode;
    if (activeEl instanceof HTMLInputElement) {
      activeEl.checked = Boolean(user.isActive);
      activeEl.disabled = Boolean(user.isSelf);
    }
    activeWrap?.classList.remove('hidden');
    if (passLabel) passLabel.textContent = 'Nueva contraseña (opcional — deja vacío para mantener la actual)';
    if (passEl instanceof HTMLInputElement) {
      passEl.value = '';
      passEl.required = false;
      passEl.placeholder = 'Opcional (mín. 10 caracteres)';
    }
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

function closeModal() {
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

btnNew?.addEventListener('click', () => openModal(null));
btnClose?.addEventListener('click', closeModal);
btnCancel?.addEventListener('click', closeModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeModal();
});

document.querySelectorAll('[data-edit-user]').forEach((btn) => {
  btn.addEventListener('click', () => {
    try {
      openModal(JSON.parse(btn.getAttribute('data-edit-user') || '{}'));
    } catch {
      // ignore
    }
  });
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = idEl instanceof HTMLInputElement ? idEl.value.trim() : '';
  const fullName = nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '';
  const email = emailEl instanceof HTMLInputElement ? emailEl.value.trim() : '';
  const roleCode = roleEl instanceof HTMLSelectElement ? roleEl.value : 'editor';
  const password = passEl instanceof HTMLInputElement ? passEl.value : '';
  const isActive = activeEl instanceof HTMLInputElement ? activeEl.checked : true;

  try {
    const endpoint = editId ? `/api/admin/users/${encodeURIComponent(editId)}` : '/api/admin/users';
    const method = editId ? 'PATCH' : 'POST';
    const payload = editId
      ? {
          fullName,
          email,
          roleCode,
          isActive,
          ...(password ? { newPassword: password } : {}),
        }
      : { fullName, email, roleCode, password };

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar el usuario.');

    closeModal();
    await showAdminNotice(
      editId ? 'Usuario actualizado' : 'Usuario creado',
      editId
        ? `Los datos de ${fullName} se actualizaron correctamente.`
        : `La cuenta de ${fullName} (${email}) ya está activa.`,
    );
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al guardar usuario.', true);
  }
});

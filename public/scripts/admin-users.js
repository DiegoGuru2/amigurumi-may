const csrfToken = document.getElementById('admin-root')?.dataset.csrf ?? '';
const form = document.getElementById('create-user-form');
const nameEl = document.getElementById('uf-name');
const emailEl = document.getElementById('uf-email');
const passEl = document.getElementById('uf-password');
const roleEl = document.getElementById('uf-role');
const feedbackEl = document.getElementById('uf-feedback');

function showFeedback(msg, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-sage-bg', 'text-sage-dark');
  feedbackEl.classList.add(isError ? 'bg-red-50' : 'bg-sage-bg', isError ? 'text-red-700' : 'text-sage-dark');
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        fullName: nameEl instanceof HTMLInputElement ? nameEl.value.trim() : '',
        email: emailEl instanceof HTMLInputElement ? emailEl.value.trim() : '',
        password: passEl instanceof HTMLInputElement ? passEl.value : '',
        roleCode: roleEl instanceof HTMLSelectElement ? roleEl.value : 'editor',
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo crear el usuario.');
    window.location.reload();
  } catch (err) {
    showFeedback(err instanceof Error ? err.message : 'Error al crear usuario.', true);
  }
});

document.querySelectorAll('[data-reset-pass]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-reset-pass');
    const email = btn.getAttribute('data-user-email') || '';
    if (!id) return;
    const nextPass = window.prompt(
      `Nueva contraseña para ${email} (mín. 10 caracteres, mayúscula, minúscula y número):`,
    );
    if (!nextPass) return;

    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ newPassword: nextPass }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      window.alert('Contraseña actualizada y sesiones anteriores revocadas.');
    } else {
      window.alert(data.error || 'No se pudo cambiar la contraseña.');
    }
  });
});

document.querySelectorAll('[data-toggle-active]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.getAttribute('data-toggle-active');
    const nextActive = btn.getAttribute('data-next-active') === '1';
    if (!id) return;
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ isActive: nextActive }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      window.location.reload();
    } else {
      window.alert(data.error || 'No se pudo cambiar el estado.');
    }
  });
});

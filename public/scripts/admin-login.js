const form = document.getElementById('admin-login-form');
const emailInput = document.getElementById('login-email');
const passInput = document.getElementById('login-password');
const errorEl = document.getElementById('login-error');
const submitBtn = document.getElementById('login-submit');

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (errorEl) {
    errorEl.classList.add('hidden');
    errorEl.textContent = '';
  }
  if (submitBtn instanceof HTMLButtonElement) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verificando...';
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: emailInput instanceof HTMLInputElement ? emailInput.value.trim() : '',
        password: passInput instanceof HTMLInputElement ? passInput.value : '',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo iniciar sesión.');
    }
    window.location.href = '/admin';
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err instanceof Error ? err.message : 'Error de autenticación.';
      errorEl.classList.remove('hidden');
    }
    if (submitBtn instanceof HTMLButtonElement) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Iniciar sesión segura';
    }
  }
});

import { login, type Session } from '../auth';

let mounted = false;

function mount(): void {
  if (mounted) {
    return;
  }
  mounted = true;
  const root = document.getElementById('loginRoot') as HTMLDivElement;
  root.innerHTML = `
    <div class="login-card">
      <div class="login-brand">
        <span class="login-logo">SEFAZ-SE</span>
        <small>Micro Frontends</small>
      </div>
      <h2>Entrar na sua conta</h2>
      <form id="loginForm" novalidate>
        <label class="login-field">
          <span>E-mail</span>
          <input id="loginEmail" type="email" autocomplete="username" placeholder="seu@email.com" />
        </label>
        <label class="login-field">
          <span>Senha</span>
          <input id="loginPassword" type="password" autocomplete="current-password" placeholder="Sua senha" />
        </label>
        <div class="login-row">
          <label class="login-check">
            <input id="loginRemember" type="checkbox" />
            Lembrar-me
          </label>
        </div>
        <p id="loginError" class="login-error" role="alert"></p>
        <button id="loginSubmit" class="login-submit" type="submit">Entrar</button>
      </form>
      <p class="login-hint">
        Acesso de demonstração: <strong>admin@apicenter</strong> / <strong>admin123</strong>
      </p>
    </div>
  `;
}

export function showLogin(onSuccess: (session: Session) => void): void {
  mount();
  const root = document.getElementById('loginRoot') as HTMLDivElement;
  const form = document.getElementById('loginForm') as HTMLFormElement;
  const email = document.getElementById('loginEmail') as HTMLInputElement;
  const password = document.getElementById('loginPassword') as HTMLInputElement;
  const remember = document.getElementById('loginRemember') as HTMLInputElement;
  const errorEl = document.getElementById('loginError') as HTMLParagraphElement;
  const submit = document.getElementById('loginSubmit') as HTMLButtonElement;

  root.style.display = 'grid';
  errorEl.textContent = '';

  if (!form.dataset.bound) {
    form.dataset.bound = 'true';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void submitLogin();
    });
  }

  async function submitLogin(): Promise<void> {
    errorEl.textContent = '';
    submit.disabled = true;
    submit.textContent = 'Entrando...';
    try {
      const session = await login(email.value, password.value, remember.checked);
      root.style.display = 'none';
      onSuccess(session);
    } catch (error) {
      errorEl.textContent = error instanceof Error ? error.message : 'Falha ao entrar.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Entrar';
    }
  }

  setTimeout(() => email.focus(), 0);
}

export function hideLogin(): void {
  const root = document.getElementById('loginRoot');
  if (root) {
    root.style.display = 'none';
  }
}

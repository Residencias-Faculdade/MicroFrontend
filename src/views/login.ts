import { login, type Session } from '../auth';

let mounted = false;

const EMAIL_DRAFT_KEY = 'apicenter:draft:login-email';

const EYE_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M6.61 6.61A18.5 18.5 0 0 0 2 12s3.5 8 10 8a9.12 9.12 0 0 0 5.39-1.61"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

function mount(): void {
  if (mounted) {
    return;
  }
  mounted = true;
  const root = document.getElementById('loginRoot') as HTMLDivElement;
  root.innerHTML = `
    <div class="kc-login">
      <header class="kc-realm">atividadengx</header>
      <div class="kc-card">
        <div class="kc-card-head">
          <h1 id="kc-title">Entrar na sua conta</h1>
        </div>
        <form id="loginForm" class="kc-form" novalidate>
          <label class="kc-label" for="loginEmail">Usuário ou e-mail</label>
          <input id="loginEmail" class="kc-input" type="text" autocomplete="username"
            autocapitalize="none" spellcheck="false" />

          <label class="kc-label" for="loginPassword">Senha</label>
          <div class="kc-password">
            <input id="loginPassword" class="kc-input" type="password" autocomplete="current-password" />
            <button id="loginToggle" class="kc-eye" type="button" aria-label="Mostrar senha">${EYE_OPEN}</button>
          </div>

          <div class="kc-row">
            <label class="kc-check">
              <input id="loginRemember" type="checkbox" />
              Lembrar-me
            </label>
            <a id="loginForgot" class="kc-link" href="#" role="button">Esqueci minha senha</a>
          </div>

          <p id="loginError" class="kc-feedback" role="alert"></p>

          <button id="loginSubmit" class="kc-submit" type="submit">Entrar</button>
        </form>
        <div class="kc-divider"></div>
        <div class="kc-footer">
          <span class="kc-muted">Acesso de demonstração:</span>
          <strong>admin@apicenter</strong> / <strong>admin123</strong>
        </div>
      </div>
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
  const toggle = document.getElementById('loginToggle') as HTMLButtonElement;
  const forgot = document.getElementById('loginForgot') as HTMLAnchorElement;

  root.style.display = 'grid';
  errorEl.textContent = '';
  errorEl.className = 'kc-feedback';

  try {
    email.value = localStorage.getItem(EMAIL_DRAFT_KEY) ?? '';
  } catch {
    email.value = '';
  }
  if (!email.dataset.draftBound) {
    email.dataset.draftBound = 'true';
    email.addEventListener('input', () => {
      try {
        localStorage.setItem(EMAIL_DRAFT_KEY, email.value);
      } catch {
        void 0;
      }
    });
  }

  if (!form.dataset.bound) {
    form.dataset.bound = 'true';
    toggle.addEventListener('click', () => {
      const show = password.type === 'password';
      password.type = show ? 'text' : 'password';
      toggle.innerHTML = show ? EYE_OFF : EYE_OPEN;
      toggle.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
    });
    forgot.addEventListener('click', (event) => {
      event.preventDefault();
      errorEl.className = 'kc-feedback info';
      errorEl.textContent = 'Fale com o administrador para redefinir a sua senha.';
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void submitLogin();
    });
  }

  async function submitLogin(): Promise<void> {
    errorEl.className = 'kc-feedback';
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

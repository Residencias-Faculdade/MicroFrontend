// SHELL ATIVIDADENGX - Orquestradora de Micro Frontends via Web Components
// Este arquivo é o cérebro da casca: autentica no Keycloak, carrega o registro
// de micro frontends e injeta cada um como Custom Element isolado.

import Keycloak from 'keycloak-js';

// Contrato que o outro projeto precisa respeitar (ver CONEXAO-MICROFRONTEND.md)
// tag = nome do Web Component com hífen, url = main.js com CORS, title = rótulo da sidebar
type Microfrontend = {
  tag: string;
  url: string;
  title: string;
};

// Loader animado de 3 caixas usado no loading global e local
import { mountBoxLoader, type BoxLoaderHandle } from './components/loader/box-loader';

// Cache de elementos do DOM da shell (index.html)
const statusEl = document.getElementById('status') as HTMLDivElement; // "X micro frontends disponíveis"
const container = document.getElementById('microfrontends') as HTMLDivElement; // onde os Wrappers são inseridos
const sidebarNav = document.getElementById('sidebarNav') as HTMLElement; // nav lateral com botões
const logoutBtn = document.getElementById('logoutBtn') as HTMLButtonElement; // botão Sair
const userInfo = document.getElementById('userInfo') as HTMLSpanElement; // nome do usuário logado
const appLayout = document.getElementById('appLayout') as HTMLDivElement; // grid sidebar + main (escondido até auth)
const loadingEl = document.getElementById('loading') as HTMLDivElement; // tela de loading
const errorBox = document.getElementById('errorBox') as HTMLDivElement; // caixa vermelha de erro Keycloak
const errorMsg = document.getElementById('errorMsg') as HTMLParagraphElement;
const retryBtn = document.getElementById('retryBtn') as HTMLButtonElement; // botão Tentar novamente
const sidebarToggle = document.getElementById('sidebarToggle') as HTMLButtonElement | null; // botão ☰ abre/fecha sidebar
const siteHeader = document.getElementById('siteHeader') as HTMLElement; // header (escondido no loading)
const headerTitle = document.getElementById('headerTitle') as HTMLHeadingElement;
const sideUserName = document.getElementById('sideUserName') as HTMLElement;
const logoutBtnSide = document.getElementById('logoutBtnSide') as HTMLButtonElement;
const searchBtn = document.getElementById('searchBtn') as HTMLButtonElement;
const searchModal = document.getElementById('searchModal') as HTMLDivElement;
const searchInput = document.getElementById('searchInput') as HTMLInputElement;
const searchList = document.getElementById('searchList') as HTMLDivElement;
const searchClose = document.getElementById('searchClose') as HTMLButtonElement;
const avatarBtn = document.getElementById('avatarBtn') as HTMLButtonElement;
const profileModal = document.getElementById('profileModal') as HTMLDivElement;
const profileClose = document.getElementById('profileClose') as HTMLButtonElement;

// Ícones inline (estilo lucide) por micro frontend
const ICONS: Record<string, string> = {
  users: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  file: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
  grid: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
};

function iconFor(tag: string): string {
  if (tag.includes('member')) return ICONS.users;
  if (tag.includes('project') || tag.includes('post')) return ICONS.file;
  return ICONS.grid;
}

// Sidebar retrátil (persiste preferência)
function initSidebarToggle(): void {
  try {
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
      appLayout.classList.add('sidebar-collapsed');
    }
  } catch { /* ignore */ }
  sidebarToggle?.addEventListener('click', () => {
    const collapsed = appLayout.classList.toggle('sidebar-collapsed');
    try {
      localStorage.setItem('sidebarCollapsed', String(collapsed));
    } catch { /* ignore */ }
  });
}

initSidebarToggle();

let globalLoader: BoxLoaderHandle | null = null;

// Mostra loader global só se ainda não estiver tudo carregado
function startGlobalLoader(): void {
  // Evita piscar loader se já buscou antes e todos customElements já existem
  if (container.children.length > 0 && microfrontends.length > 0 && microfrontends.every((entry) => customElements.get(entry.tag))) {
    return;
  }
  loadingEl.innerHTML = '';
  loadingEl.style.display = 'grid';
  errorBox.style.display = 'none';
  globalLoader = mountBoxLoader(loadingEl);
}

function stopGlobalLoader(): void {
  if (globalLoader) {
    globalLoader.destroy();
    globalLoader = null;
  }
}

async function finishGlobalLoader(): Promise<void> {
  if (globalLoader) {
    await globalLoader.showFinal(); // animação final antes de sumir
    globalLoader.destroy();
    globalLoader = null;
  }
}

let microfrontends: Microfrontend[] = []; // lista vinda de /microfrontends.json
let activeTag: string | null = null; // qual micro frontend está visível

// Config do Keycloak - lê do .env (VITE_KEYCLOAK_*) com fallback localhost para dev
const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'atividadengx',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID ?? 'frontend',
});

// Fluxo principal: autentica -> carrega micro frontends -> mostra app
async function initAuth(): Promise<void> {
  const shouldShowLoader = !isAlreadyLoaded();
  if (shouldShowLoader) startGlobalLoader();
  try {
    await keycloak.init({
      onLoad: 'login-required', // obriga login, redireciona para Keycloak se não logado
      pkceMethod: 'S256', // PKCE para publicClient (sem secret), precisa estar em realm.json
      checkLoginIframe: false, // desativa iframe de checagem (usa silent-check-sso.html se precisar)
    });
    updateAuthUi(true); // mostra Sair + username
    scheduleRefresh(); // agenda renovação de token a cada 20s
    await loadMicrofrontends(); // busca JSON e monta DOM
    if (shouldShowLoader) await finishGlobalLoader();
    showApp(); // esconde loading/error, mostra grid sidebar+main
  } catch (error) {
    updateAuthUi(false);
    showError(error); // mostra caixa vermelha com mensagem
  } finally {
    stopGlobalLoader();
  }
}

// Verifica se já carregou antes (evita refazer fetch e piscar loader)
function isAlreadyLoaded(): boolean {
  return microfrontends.length > 0 && microfrontends.every((entry) => customElements.get(entry.tag) !== undefined);
}

// Atualiza header + sidebar com nome do usuário logado
function updateAuthUi(authenticated: boolean): void {
  const name = authenticated
    ? ((keycloak.tokenParsed as { preferred_username?: string })?.preferred_username ?? 'autenticado')
    : '';
  const first = name.split('@')[0].split(' ')[0] || name || 'Micro Frontends';
  headerTitle.textContent = authenticated ? `bem vindo, ${first}` : 'Micro Frontends';
  userInfo.textContent = name;
  sideUserName.textContent = name;
  profileModal.style.display = 'none';
}

function showApp(): void {
  loadingEl.style.display = 'none';
  errorBox.style.display = 'none';
  siteHeader.style.display = 'flex';
  appLayout.style.display = 'grid';
}

function showError(error: unknown): void {
  stopGlobalLoader();
  loadingEl.style.display = 'none';
  errorBox.style.display = 'block';
  const message = error instanceof Error ? error.message : String(error);
  errorMsg.textContent = `Falha ao conectar no Keycloak: ${message}. Verifique se o container keycloak esta em http://localhost:8080 e se o realm atividadengx foi importado.`;
}

// Renova token a cada 20s; se falhar, força login de novo
function scheduleRefresh(): void {
  setInterval(async () => {
    try {
      await keycloak.updateToken(30); // renova se expira em <30s
    } catch {
      await keycloak.login();
    }
  }, 20000);
}

function doLogout(): void {
  void keycloak.logout({ redirectUri: window.location.origin });
}
logoutBtn.addEventListener('click', doLogout);
logoutBtnSide.addEventListener('click', doLogout);
retryBtn.addEventListener('click', () => {
  errorBox.style.display = 'none';
  loadingEl.style.display = 'grid';
  void initAuth();
});

// --- Pesquisa da sidebar (lupa abre modal, filtra itens, Enter navega) ---
function renderSearch(filter: string): void {
  const q = filter.trim().toLowerCase();
  const items = microfrontends.filter(
    (entry) =>
      !q ||
      entry.title.toLowerCase().includes(q) ||
      entry.tag.toLowerCase().includes(q),
  );
  searchList.innerHTML = '';
  if (items.length === 0) {
    searchList.innerHTML = '<p class="search-empty muted">Nada encontrado na sidebar.</p>';
    return;
  }
  for (const entry of items) {
    const item = document.createElement('button');
    item.className = 'search-item';
    item.innerHTML = `<span class="nav-icon">${iconFor(entry.tag)}</span><span></span><small></small>`;
    (item.children[1] as HTMLSpanElement).textContent = entry.title;
    (item.children[2] as HTMLElement).textContent = entry.tag;
    item.addEventListener('click', () => {
      closeSearch();
      void selectMicrofrontend(entry.tag);
    });
    searchList.appendChild(item);
  }
}

function openSearch(): void {
  searchModal.style.display = 'flex';
  searchInput.value = '';
  renderSearch('');
  setTimeout(() => searchInput.focus(), 0);
}

function closeSearch(): void {
  searchModal.style.display = 'none';
}

searchBtn.addEventListener('click', openSearch);
searchClose.addEventListener('click', closeSearch);
searchInput.addEventListener('input', () => renderSearch(searchInput.value));
searchInput.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') {
    const first = searchList.querySelector<HTMLButtonElement>('.search-item');
    first?.click();
  }
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    closeSearch();
    closeProfile();
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault();
    if (appLayout.style.display !== 'none') openSearch();
  }
});

// --- Perfil (modal central com nome, Sair e X) ---
function openProfile(): void {
  profileModal.style.display = 'flex';
}

function closeProfile(): void {
  profileModal.style.display = 'none';
}

avatarBtn.addEventListener('click', openProfile);
profileClose.addEventListener('click', closeProfile);
profileModal.addEventListener('click', (ev) => {
  if (ev.target === profileModal) closeProfile();
});

// Busca /microfrontends.json, cria botão na sidebar e wrapper <tag></tag> para cada entrada
async function loadMicrofrontends(): Promise<void> {
  const response = await fetch('/microfrontends.json');
  microfrontends = await response.json();

  statusEl.textContent = `${microfrontends.length} micro frontends disponiveis`;

  sidebarNav.innerHTML = '';

  for (const entry of microfrontends) {
    // Botão na sidebar com ícone
    const button = document.createElement('button');
    button.className = 'sidebar-btn';
    button.title = entry.tag;
    button.innerHTML = `<span class="nav-icon">${iconFor(entry.tag)}</span><span></span>`;
    (button.lastElementChild as HTMLSpanElement).textContent = entry.title;
    button.addEventListener('click', () => void selectMicrofrontend(entry.tag));
    sidebarNav.appendChild(button);

    // Wrapper em tela cheia (sem header de debug) — só o mount do Web Component
    const wrapper = document.createElement('div');
    wrapper.className = 'microfrontend-wrapper hidden';
    wrapper.id = `wrapper-${entry.tag}`;

    // Mount onde o Custom Element vive: <member-manager></member-manager>
    const mount = document.createElement('div');
    mount.className = 'microfrontend-mount';
    mount.innerHTML = `<${entry.tag}></${entry.tag}>`;
    wrapper.appendChild(mount);
    container.appendChild(wrapper);
  }

  wireProjectLink();

  // Auto-seleciona o primeiro micro frontend
  if (microfrontends.length > 0) {
    await selectMicrofrontend(microfrontends[0].tag);
  }
}

// --- Comunicação PROJETOS <-> MEMBROS (sem rebuild, sem banner visual) ---
// project-list emite `project-selected`; a shell repassa como atributo/prop para member-manager
function applyProjectToMembers(projectId: string): void {
  try {
    localStorage.setItem('selectedProjectId', projectId);
  } catch { /* ignore */ }
  const memberEl = document.querySelector('member-manager') as unknown as HTMLElement & { projectId?: string };
  if (memberEl) {
    memberEl.setAttribute('projectid', projectId);
    memberEl.setAttribute('project-id', projectId);
    try {
      (memberEl as unknown as Record<string, unknown>)['projectId'] = projectId;
    } catch { /* ignore */ }
  }
  window.dispatchEvent(new CustomEvent('project-selected', { detail: projectId }));
}

function wireProjectLink(): void {
  const projectEl = document.querySelector('mfe-project-list') as unknown as HTMLElement | null;
  if (projectEl && !projectEl.hasAttribute('data-link-wired')) {
    projectEl.setAttribute('data-link-wired', 'true');
    projectEl.addEventListener('project-selected', (ev) => {
      const id = (ev as CustomEvent).detail as string;
      if (id != null) {
        applyProjectToMembers(String(id));
      }
    });
  }
  window.addEventListener('project-selected', (ev) => {
    const id = String((ev as CustomEvent).detail ?? '');
    if (id) {
      const m = document.querySelector('member-manager');
      if (m && !m.hasAttribute('projectid')) {
        applyProjectToMembers(id);
      }
    }
  });
}

// Troca visibilidade entre wrappers e carrega script se ainda não registrado
async function selectMicrofrontend(tag: string): Promise<void> {
  activeTag = tag;

  // Marca botão ativo na sidebar (compara pela tag, o botão tem ícone + texto)
  document.querySelectorAll<HTMLButtonElement>('.sidebar-btn').forEach((button) => {
    button.classList.toggle('active', button.title === tag);
  });

  // Mostra só o wrapper da tag selecionada
  document.querySelectorAll<HTMLDivElement>('.microfrontend-wrapper').forEach((wrapper) => {
    const shouldShow = wrapper.id === `wrapper-${tag}`;
    wrapper.classList.toggle('hidden', !shouldShow);
  });

  const entry = microfrontends.find((item) => item.tag === tag);
  if (!entry) return;

  const wrapper = document.getElementById(`wrapper-${tag}`) as HTMLDivElement | null;
  const mount = wrapper?.lastElementChild as HTMLDivElement | null;
  let loaderHost: HTMLDivElement | null = null;
  let localLoader: BoxLoaderHandle | null = null;

  // Loader local só se ainda não carregou o script (customElements.get == undefined)
  if (wrapper && mount && !customElements.get(tag)) {
    loaderHost = document.createElement('div');
    mount.appendChild(loaderHost);
    localLoader = mountBoxLoader(loaderHost);
  }

  try {
    await loadScript(entry.url, entry.tag);
  } finally {
    if (localLoader) localLoader.destroy();
    if (loaderHost) loaderHost.remove();
  }
}

// Injeta <script type="module" src=url> se ainda não existe customElements.get(tag)
// O outro projeto precisa servir url com CORS * e registrar customElements.define(tag)
function loadScript(url: string, tag: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (customElements.get(tag)) {
      resolve(); // já carregado, evita redefinir
      return;
    }
    const script = document.createElement('script');
    script.type = 'module';
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`falha ao carregar ${url}`));
    document.head.appendChild(script);
  });
}

void initAuth();

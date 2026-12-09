import Keycloak from 'keycloak-js';
import { mountBoxLoader, type BoxLoaderHandle } from './components/loader/box-loader';
import { installLocalApi } from './local-api';
import { AUTH_MODE, REGISTRY_URL } from './config';
import {
  canAccess,
  clearSession,
  ensureSeed,
  getSession,
  type Section,
  type Session,
} from './auth';
import { hideLogin, showLogin } from './views/login';
import { renderAdminUsers } from './views/admin-users';
import { createDocsView, type DocsHandle } from './views/docs';

type Microfrontend = {
  tag: string;
  url: string;
  title: string;
};

const statusEl = document.getElementById('status') as HTMLDivElement;
const container = document.getElementById('microfrontends') as HTMLDivElement;
const adminView = document.getElementById('adminView') as HTMLDivElement;
const docsView = document.getElementById('docsView') as HTMLDivElement;
const sidebarNav = document.getElementById('sidebarNav') as HTMLElement;
const logoutBtn = document.getElementById('logoutBtn') as HTMLButtonElement;
const userInfo = document.getElementById('userInfo') as HTMLSpanElement;
const appLayout = document.getElementById('appLayout') as HTMLDivElement;
const loadingEl = document.getElementById('loading') as HTMLDivElement;
const errorBox = document.getElementById('errorBox') as HTMLDivElement;
const errorMsg = document.getElementById('errorMsg') as HTMLParagraphElement;
const retryBtn = document.getElementById('retryBtn') as HTMLButtonElement;
const sidebarToggle = document.getElementById('sidebarToggle') as HTMLButtonElement | null;
const siteHeader = document.getElementById('siteHeader') as HTMLElement;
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

const ICONS: Record<string, string> = {
  users:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  file:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
  grid:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
  book:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
  shield:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
};

function iconFor(tag: string): string {
  if (tag.includes('member')) return ICONS.users;
  if (tag.includes('project') || tag.includes('post')) return ICONS.file;
  return ICONS.grid;
}

function sectionForTag(tag: string): Section {
  if (tag.includes('member')) return 'members';
  if (tag.includes('project')) return 'projects';
  if (tag.includes('tags')) return 'tags';
  if (tag.includes('gateway')) return 'gateway';
  return 'posts';
}

function initSidebarToggle(): void {
  try {
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
      appLayout.classList.add('sidebar-collapsed');
    }
  } catch {
    void 0;
  }
  sidebarToggle?.addEventListener('click', () => {
    const collapsed = appLayout.classList.toggle('sidebar-collapsed');
    try {
      localStorage.setItem('sidebarCollapsed', String(collapsed));
    } catch {
      void 0;
    }
  });
}

initSidebarToggle();

let globalLoader: BoxLoaderHandle | null = null;

function startGlobalLoader(): void {
  if (
    container.children.length > 0 &&
    microfrontends.length > 0 &&
    microfrontends.every((entry) => customElements.get(entry.tag))
  ) {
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
    await globalLoader.showFinal();
    globalLoader.destroy();
    globalLoader = null;
  }
}

let microfrontends: Microfrontend[] = [];
let activeTag: string | null = null;
let docsHandle: DocsHandle | null = null;
let keycloakIdentity: { name: string; email: string } | null = null;
let keycloakIsAdmin = false;

/** Rótulos curtos usados na downbar do mobile. O title mantém o nome completo. */
const NAV_SHORT: Record<string, string> = {
  'member-manager': 'Members',
  'mfe-project-list': 'Projetos',
  'mfe-crud-tags': 'Tags',
  'apicenter-gateway-list': 'Gateway',
  'posts-crud': 'Posts',
};

const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'atividadengx',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID ?? 'frontend',
});

function updateHeader(name: string): void {
  const first = name.split('@')[0].split(' ')[0] || name || 'Micro Frontends';
  headerTitle.textContent = name ? `bem vindo, ${first}` : 'Micro Frontends';
  userInfo.textContent = name || 'autenticado';
  sideUserName.textContent = name || 'autenticado';
  profileModal.style.display = 'none';
}

function showApp(): void {
  loadingEl.style.display = 'none';
  errorBox.style.display = 'none';
  siteHeader.style.display = 'flex';
  appLayout.style.display = 'grid';
  preloadModules();
  void import('./pet/mount-pet').then((m) => m.mountPet()).catch(() => undefined);
}

function preloadModules(): void {
  const pending = microfrontends.filter(
    (entry) => entry.tag !== activeTag && !customElements.get(entry.tag),
  );
  let index = 0;
  const next = (): void => {
    if (index >= pending.length) return;
    const entry = pending[index];
    index += 1;
    void ensureModuleLoaded(entry)
      .catch(() => undefined)
      .finally(() => window.setTimeout(next, 300));
  };
  window.setTimeout(next, 1200);
}

function showError(message: string): void {
  stopGlobalLoader();
  loadingEl.style.display = 'none';
  siteHeader.style.display = 'none';
  appLayout.style.display = 'none';
  errorBox.style.display = 'block';
  errorMsg.textContent = message;
}

function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

function isAlreadyLoaded(): boolean {
  return (
    microfrontends.length > 0 &&
    microfrontends.every((entry) => customElements.get(entry.tag) !== undefined)
  );
}

function scheduleRefresh(): void {
  setInterval(async () => {
    try {
      await keycloak.updateToken(30);
    } catch {
      await keycloak.login();
    }
  }, 20000);
}

function doLogout(): void {
  if (AUTH_MODE === 'local') {
    clearSession();
    window.location.reload();
    return;
  }
  void keycloak.logout({ redirectUri: window.location.origin });
}

logoutBtn.addEventListener('click', doLogout);
logoutBtnSide.addEventListener('click', doLogout);

retryBtn.addEventListener('click', () => {
  if (AUTH_MODE === 'local') {
    window.location.reload();
    return;
  }
  errorBox.style.display = 'none';
  loadingEl.style.display = 'grid';
  void initKeycloakAuth();
});

function renderSearch(filter: string): void {
  const q = filter.trim().toLowerCase();
  const items = microfrontends.filter(
    (entry) =>
      !q || entry.title.toLowerCase().includes(q) || entry.tag.toLowerCase().includes(q),
  );
  searchList.innerHTML = '';
  const docsVisible =
    !q || 'documentação documentacao arquitetura adr apresentação slides'.includes(q);
  if (docsVisible) {
    const docsItem = document.createElement('button');
    docsItem.className = 'search-item';
    docsItem.innerHTML = `<span class="nav-icon">${ICONS.book}</span><span></span><small></small>`;
    (docsItem.children[1] as HTMLSpanElement).textContent = 'Documentação';
    (docsItem.children[2] as HTMLElement).textContent = 'arquitetura · ADR';
    docsItem.addEventListener('click', () => {
      closeSearch();
      openDocs();
    });
    searchList.appendChild(docsItem);
  }
  if (items.length === 0 && !docsVisible) {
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
    if (appLayout.style.display === 'none') return;
    if (activeTag === 'docs') {
      docsHandle?.focusSearch();
      return;
    }
    openSearch();
  }
});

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

function addDocsButton(): void {
  const button = document.createElement('button');
  button.className = 'sidebar-btn';
  button.title = 'documentacao';
  button.dataset.docs = 'true';
  button.innerHTML = `<span class="nav-icon">${ICONS.book}</span><span class="nav-label-full">Documentação</span><span class="nav-label-short">Docs</span>`;
  button.addEventListener('click', openDocs);
  sidebarNav.appendChild(button);
}

const docsHeaderSlot = document.getElementById('docsHeaderSlot') as HTMLDivElement;
let docsBar: HTMLElement | null = null;

function mountDocsHeader(): void {
  docsBar = docsView.querySelector<HTMLElement>('.dx-bar');
  if (docsBar && docsBar.parentElement !== docsHeaderSlot) {
    docsHeaderSlot.appendChild(docsBar);
  }
  siteHeader.classList.add('docs-active');
  document.body.classList.add('docs-active');
}

function unmountDocsHeader(): void {
  if (docsBar && docsBar.parentElement === docsHeaderSlot) {
    docsView.prepend(docsBar);
  }
  siteHeader.classList.remove('docs-active');
  document.body.classList.remove('docs-active');
}

function openDocs(): void {
  activeTag = 'docs';
  adminView.style.display = 'none';
  container.style.display = 'none';
  docsView.style.display = 'block';
  appLayout.classList.add('docs-open');
  appLayout.classList.add('sidebar-collapsed');
  document
    .querySelectorAll<HTMLButtonElement>('.sidebar-btn')
    .forEach((button) => button.classList.toggle('active', button.dataset.docs === 'true'));
  if (!docsHandle) {
    docsHandle = createDocsView(docsView);
  }
  mountDocsHeader();
  docsHandle.open();
}

function addAdminButton(identity: { name: string; email: string }): void {
  const button = document.createElement('button');
  button.className = 'sidebar-btn';
  button.title = 'Administração de usuários';
  button.dataset.admin = 'true';
  button.innerHTML = `<span class="nav-icon">${ICONS.shield}</span><span class="nav-label-full">Administração</span><span class="nav-label-short">Admin</span>`;
  button.addEventListener('click', () => openAdmin(identity));
  sidebarNav.appendChild(button);

  // No mobile o atalho vive no modal do avatar.
  const profileAdminBtn = document.getElementById('adminBtnProfile') as HTMLButtonElement | null;
  if (profileAdminBtn) {
    profileAdminBtn.style.display = 'block';
    profileAdminBtn.addEventListener('click', () => {
      closeProfile();
      openAdmin(identity);
    });
  }
}

function openAdmin(identity: { name: string; email: string }): void {
  activeTag = 'admin-users';
  docsView.style.display = 'none';
  appLayout.classList.remove('docs-open');
  unmountDocsHeader();
  docsHandle?.close();
  document
    .querySelectorAll<HTMLButtonElement>('.sidebar-btn')
    .forEach((button) => button.classList.toggle('active', button.dataset.admin === 'true'));
  document
    .querySelectorAll<HTMLDivElement>('.microfrontend-wrapper')
    .forEach((wrapper) => wrapper.classList.add('hidden'));
  container.style.display = 'none';
  adminView.style.display = 'block';
  renderAdminUsers(adminView, {
    currentUserEmail: identity.email,
    onChange: () => {
      if (AUTH_MODE !== 'local') {
        updateHeader(identity.name);
        return;
      }
      const atual = getSession();
      if (!atual || atual.role !== 'Admin') {
        window.location.reload();
        return;
      }
      updateHeader(atual.name);
    },
  });
}

async function loadMicrofrontends(session?: Session): Promise<void> {
  const response = await fetch(REGISTRY_URL);
  if (!response.ok) {
    throw new Error(`registry ${REGISTRY_URL} respondeu ${response.status}`);
  }
  const registry = (await response.json()) as Microfrontend[];
  microfrontends = session
    ? registry.filter((entry) => canAccess(session, sectionForTag(entry.tag)))
    : registry;

  statusEl.textContent = `${microfrontends.length} micro frontends disponiveis`;
  sidebarNav.innerHTML = '';

  for (const entry of microfrontends) {
    const button = document.createElement('button');
    button.className = 'sidebar-btn';
    button.title = entry.title;
    button.dataset.navTag = entry.tag;
    const shortLabel = NAV_SHORT[entry.tag] ?? entry.title.split(' ')[0] ?? entry.title;
    button.innerHTML = `<span class="nav-icon">${iconFor(entry.tag)}</span><span class="nav-label-full"></span><span class="nav-label-short"></span>`;
    const fullLabelEl = button.querySelector('.nav-label-full') as HTMLSpanElement;
    const shortLabelEl = button.querySelector('.nav-label-short') as HTMLSpanElement;
    fullLabelEl.textContent = entry.title;
    shortLabelEl.textContent = shortLabel;
    button.addEventListener('click', () => void selectMicrofrontend(entry.tag));
    sidebarNav.appendChild(button);

    const wrapper = document.createElement('div');
    wrapper.className = 'microfrontend-wrapper hidden';
    wrapper.id = `wrapper-${entry.tag}`;

    const mount = document.createElement('div');
    mount.className = 'microfrontend-mount';
    mount.innerHTML = `<${entry.tag}></${entry.tag}>`;
    wrapper.appendChild(mount);
    container.appendChild(wrapper);
  }

  if (session && AUTH_MODE === 'local' && session.role === 'Admin') {
    addDocsButton();
    addAdminButton({ name: session.name, email: session.email });
  } else if (!session && keycloakIsAdmin && keycloakIdentity) {
    addDocsButton();
    addAdminButton(keycloakIdentity);
  } else {
    addDocsButton();
  }

  wireProjectLink();

  if (microfrontends.length > 0) {
    await selectMicrofrontend(microfrontends[0].tag);
  } else if (session && session.role === 'Admin') {
    openAdmin({ name: session.name, email: session.email });
  } else if (keycloakIsAdmin && keycloakIdentity) {
    openAdmin(keycloakIdentity);
  }
}

function applyProjectToMembers(projectId: string): void {
  try {
    localStorage.setItem('selectedProjectId', projectId);
  } catch {
    void 0;
  }
  const memberEl = document.querySelector('member-manager') as unknown as HTMLElement & {
    projectId?: string;
  };
  if (memberEl) {
    memberEl.setAttribute('projectid', projectId);
    memberEl.setAttribute('project-id', projectId);
    try {
      (memberEl as unknown as Record<string, unknown>)['projectId'] = projectId;
    } catch {
      void 0;
    }
  }
  window.dispatchEvent(new CustomEvent('project-selected', { detail: projectId }));
}

function wireProjectLink(): void {
  const projectEl = document.querySelector('mfe-project-list') as HTMLElement | null;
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

async function selectMicrofrontend(tag: string): Promise<void> {
  activeTag = tag;
  adminView.style.display = 'none';
  docsView.style.display = 'none';
  appLayout.classList.remove('docs-open');
  unmountDocsHeader();
  docsHandle?.close();
  container.style.display = '';

  document.querySelectorAll<HTMLButtonElement>('.sidebar-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.navTag === tag);
  });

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

  if (wrapper && mount && !customElements.get(tag)) {
    loaderHost = document.createElement('div');
    mount.appendChild(loaderHost);
    localLoader = mountBoxLoader(loaderHost);
  }

  try {
    await ensureModuleLoaded(entry);
  } finally {
    if (localLoader) localLoader.destroy();
    if (loaderHost) loaderHost.remove();
  }

  if (tag.includes('member')) {
    const savedProject = localStorage.getItem('selectedProjectId') ?? '1';
    if (savedProject) {
      window.dispatchEvent(new CustomEvent('project-selected', { detail: savedProject }));
    }
  }
}

const moduleLoads = new Map<string, Promise<void>>();

function ensureModuleLoaded(entry: Microfrontend): Promise<void> {
  const running = moduleLoads.get(entry.tag);
  if (running) {
    return running;
  }
  if (customElements.get(entry.tag)) {
    const ready = Promise.resolve();
    moduleLoads.set(entry.tag, ready);
    return ready;
  }
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = entry.url;
    script.onerror = () => {
      moduleLoads.delete(entry.tag);
      reject(new Error(`falha ao carregar ${entry.url}`));
    };
    document.head.appendChild(script);
    const defined = customElements.whenDefined(entry.tag);
    const guard = new Promise<void>((done) => window.setTimeout(done, 60000));
    void Promise.race([defined, guard]).then(() => resolve());
  });
  moduleLoads.set(entry.tag, promise);
  return promise;
}

async function initKeycloakAuth(): Promise<void> {
  const shouldShowLoader = !isAlreadyLoaded();
  if (shouldShowLoader) startGlobalLoader();
  try {
    await keycloak.init({
      onLoad: 'login-required',
      pkceMethod: 'S256',
      checkLoginIframe: false,
    });
    const parsed = keycloak.tokenParsed as
      | {
          preferred_username?: string;
          email?: string;
          realm_access?: { roles?: string[] };
        }
      | undefined;
    const roles = parsed?.realm_access?.roles ?? [];
    keycloakIdentity = {
      name: parsed?.preferred_username ?? 'autenticado',
      email: parsed?.email ?? '',
    };
    keycloakIsAdmin = roles.includes('admin');
    updateHeader(parsed?.preferred_username ?? 'autenticado');
    scheduleRefresh();
    await loadMicrofrontends();
    if (shouldShowLoader) await finishGlobalLoader();
    showApp();
  } catch (error) {
    updateHeader('');
    const message = error instanceof Error ? error.message : String(error);
    showError(
      `Falha ao conectar no Keycloak: ${message}. Verifique se o container keycloak esta em http://localhost:8080 e se o realm atividadengx foi importado.`,
    );
  } finally {
    stopGlobalLoader();
  }
}

async function startLocalApp(session: Session): Promise<void> {
  hideLogin();
  startGlobalLoader();
  try {
    updateHeader(session.name);
    await loadMicrofrontends(session);
    showApp();
    await finishGlobalLoader();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    showError(`Falha ao carregar micro frontends: ${message}.`);
  } finally {
    stopGlobalLoader();
  }
}

/** O celular abre a página de controle por QR: não passa pela autenticação. */
function mountSlideRemote(code: string, network: 'local' | 'relay'): void {
  const container = document.createElement('div');
  container.id = 'slideRemoteRoot';
  document.body.appendChild(container);
  loadingEl.style.display = 'none';
  void import('./components/presentation/mount-remote').then(({ mountRemotePage }) => {
    mountRemotePage(code, container, network);
  });
}

async function bootstrap(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const remoteCode = params.get('remote');
  if (remoteCode) {
    mountSlideRemote(remoteCode, params.get('net') === 'relay' ? 'relay' : 'local');
    return;
  }

  registerServiceWorker();
  installLocalApi();
  if (AUTH_MODE === 'local') {
    await ensureSeed();
    const session = getSession();
    if (!session) {
      loadingEl.style.display = 'none';
      showLogin((newSession) => void startLocalApp(newSession));
      return;
    }
    await startLocalApp(session);
    return;
  }
  await initKeycloakAuth();
}

void bootstrap();

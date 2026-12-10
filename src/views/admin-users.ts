import {
  ALL_SECTIONS,
  SECTION_LABELS,
  type Role,
  type Section,
} from '../auth';
import {
  createDirectoryUser,
  deleteDirectoryUser,
  listDirectoryUsers,
  listProjectOptions,
  updateDirectoryUser,
  type DirectoryInput,
  type DirectoryUser,
} from '../user-directory';

export interface AdminUsersOptions {
  currentUserEmail: string;
  onChange: () => void;
}

const DRAFT_KEY = 'apicenter:admin-user-draft';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function roleOptions(selected: Role): string {
  return (['Admin', 'Operator', 'Viewer'] as Role[])
    .map(
      (role) =>
        `<option value="${role}" ${role === selected ? 'selected' : ''}>${role}</option>`,
    )
    .join('');
}

function sectionChecks(sections: Section[], disabled: boolean): string {
  return ALL_SECTIONS.map(
    (section) => `
      <label class="admin-check">
        <input type="checkbox" class="au-section" value="${section}"
          ${sections.includes(section) ? 'checked' : ''} ${disabled ? 'disabled' : ''} />
        ${SECTION_LABELS[section]}
      </label>
    `,
  ).join('');
}

function sectionsLabel(user: DirectoryUser): string {
  if (user.role === 'Admin') {
    return 'todos';
  }
  if (user.sections.length === 0) {
    return 'nenhum';
  }
  return user.sections.map((section) => SECTION_LABELS[section]).join(', ');
}

export function renderAdminUsers(host: HTMLElement, options: AdminUsersOptions): void {
  let editingId: string | null = null;
  let editingEmail = '';

  host.innerHTML = `
    <section class="admin-view-inner">
      <header class="admin-head">
        <div>
          <span class="eyebrow">Administração</span>
          <h2>Usuários e acessos</h2>
          <p class="muted">Crie contas e defina quais áreas cada pessoa pode acessar.</p>
        </div>
      </header>

      <div class="admin-card">
        <h3 id="au-form-title">Novo usuário</h3>
        <form id="au-form" class="admin-form" novalidate>
          <div class="admin-grid">
            <label class="admin-field">
              <span>Nome</span>
              <input id="au-name" type="text" autocomplete="off" />
            </label>
            <label class="admin-field">
              <span>E-mail</span>
              <input id="au-email" type="email" autocomplete="off" />
            </label>
            <label class="admin-field">
              <span>Senha</span>
              <input id="au-password" type="password" autocomplete="new-password" />
            </label>
            <label class="admin-field">
              <span>Perfil</span>
              <select id="au-role">${roleOptions('Viewer')}</select>
            </label>
            <label class="admin-field">
              <span>Projeto</span>
              <select id="au-project"><option value="">Selecione um projeto</option></select>
            </label>
          </div>

          <fieldset class="admin-sections">
            <legend>Acessos</legend>
            <div id="au-sections" class="admin-checks">${sectionChecks(ALL_SECTIONS, false)}</div>
          </fieldset>

          <label class="admin-check admin-active">
            <input id="au-active" type="checkbox" checked />
            Usuário ativo
          </label>

          <div class="admin-actions">
            <button id="au-submit" class="btn btn-primary" type="submit">Criar usuário</button>
            <button id="au-cancel" class="btn" type="button" hidden>Cancelar</button>
          </div>
        </form>
      </div>

      <p id="au-feedback" class="admin-feedback" role="status"></p>

      <div class="admin-card">
        <h3>Usuários cadastrados</h3>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Acessos</th>
                <th>Status</th>
                <th class="admin-col-actions">Ações</th>
              </tr>
            </thead>
            <tbody id="au-rows"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  const form = host.querySelector('#au-form') as HTMLFormElement;
  const formTitle = host.querySelector('#au-form-title') as HTMLHeadingElement;
  const nameInput = host.querySelector('#au-name') as HTMLInputElement;
  const emailInput = host.querySelector('#au-email') as HTMLInputElement;
  const passwordInput = host.querySelector('#au-password') as HTMLInputElement;
  const roleSelect = host.querySelector('#au-role') as HTMLSelectElement;
  const projectSelect = host.querySelector('#au-project') as HTMLSelectElement;
  const sectionsHost = host.querySelector('#au-sections') as HTMLDivElement;
  const activeInput = host.querySelector('#au-active') as HTMLInputElement;
  const submitBtn = host.querySelector('#au-submit') as HTMLButtonElement;
  const cancelBtn = host.querySelector('#au-cancel') as HTMLButtonElement;
  const feedback = host.querySelector('#au-feedback') as HTMLParagraphElement;
  const rows = host.querySelector('#au-rows') as HTMLTableSectionElement;

  let cachedUsers: DirectoryUser[] = [];

  function currentSections(): Section[] {
    return Array.from(host.querySelectorAll<HTMLInputElement>('.au-section'))
      .filter((input) => input.checked)
      .map((input) => input.value as Section);
  }

  function syncSectionsForRole(): void {
    const locked = roleSelect.value === 'Admin';
    sectionsHost.innerHTML = sectionChecks(
      locked ? ALL_SECTIONS : currentSections(),
      locked,
    );
  }

  function clearDraft(): void {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      void 0;
    }
  }

  function saveDraft(): void {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          editingId,
          name: nameInput.value,
          email: emailInput.value,
          role: roleSelect.value,
          projectId: projectSelect.value,
          sections: currentSections(),
          active: activeInput.checked,
        }),
      );
    } catch {
      void 0;
    }
  }

  function restoreDraft(): void {
    let draft:
      | {
          editingId?: string | null;
          name?: string;
          email?: string;
          role?: string;
          projectId?: string;
          sections?: Section[];
          active?: boolean;
        }
      | null = null;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      draft = raw ? JSON.parse(raw) : null;
    } catch {
      draft = null;
    }
    if (!draft) {
      return;
    }
    const target = draft.editingId
      ? cachedUsers.find((user) => user.id === draft?.editingId)
      : undefined;
    editingId = target ? target.id : null;
    editingEmail = target ? target.email : '';
    nameInput.value = draft.name ?? '';
    emailInput.value = draft.email ?? '';
    roleSelect.value = draft.role ?? 'Viewer';
    projectSelect.value = draft.projectId ?? '';
    activeInput.checked = draft.active !== false;
    const role = roleSelect.value as Role;
    const sections = Array.isArray(draft.sections) ? draft.sections : [];
    sectionsHost.innerHTML = sectionChecks(
      role === 'Admin' ? ALL_SECTIONS : sections,
      role === 'Admin',
    );
    if (editingId) {
      passwordInput.placeholder = 'Nova senha (opcional)';
      formTitle.textContent = `Editar ${draft.name || target?.name || ''}`;
      submitBtn.textContent = 'Salvar alterações';
      cancelBtn.hidden = false;
    }
  }

  async function loadProjects(): Promise<void> {
    const projects = await listProjectOptions();
    projectSelect.innerHTML = [
      '<option value="">Selecione um projeto</option>',
      ...projects.map(
        (project) =>
          `<option value="${escapeHtml(String(project.id))}">${escapeHtml(project.nome)}</option>`,
      ),
    ].join('');
  }

  async function paintRows(): Promise<void> {
    try {
      cachedUsers = await listDirectoryUsers();
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Falha ao carregar usuários.',
        'error',
      );
      return;
    }
    rows.innerHTML = cachedUsers
      .map(
        (user) => `
          <tr>
            <td data-label="Nome">${escapeHtml(user.name)}</td>
            <td data-label="E-mail">${escapeHtml(user.email)}</td>
            <td data-label="Perfil"><span class="admin-pill">${user.role}</span></td>
            <td class="admin-access" data-label="Acessos">${escapeHtml(sectionsLabel(user))}</td>
            <td data-label="Status">
              <span class="admin-status ${user.active ? 'on' : 'off'}">
                ${user.active ? 'Ativo' : 'Inativo'}
              </span>
            </td>
            <td class="admin-col-actions">
              <button class="link-btn" data-action="edit" data-id="${user.id}">Editar</button>
              <button class="link-btn danger" data-action="delete" data-id="${user.id}">Excluir</button>
            </td>
          </tr>
        `,
      )
      .join('');
  }

  function setFeedback(text: string, kind: 'ok' | 'error' | '' = ''): void {
    feedback.textContent = text;
    feedback.className = `admin-feedback ${kind}`;
  }

  function resetForm(): void {
    clearDraft();
    editingId = null;
    editingEmail = '';
    form.reset();
    roleSelect.value = 'Viewer';
    projectSelect.value = '';
    activeInput.checked = true;
    sectionsHost.innerHTML = sectionChecks(ALL_SECTIONS, false);
    passwordInput.value = '';
    passwordInput.placeholder = '';
    formTitle.textContent = 'Novo usuário';
    submitBtn.textContent = 'Criar usuário';
    cancelBtn.hidden = true;
  }

  function startEdit(id: string): void {
    const user = cachedUsers.find((item) => item.id === id);
    if (!user) {
      return;
    }
    editingId = id;
    editingEmail = user.email;
    nameInput.value = user.name;
    emailInput.value = user.email;
    passwordInput.value = '';
    passwordInput.placeholder = 'Nova senha (opcional)';
    roleSelect.value = user.role;
    projectSelect.value = user.projectId != null ? String(user.projectId) : '';
    activeInput.checked = user.active;
    sectionsHost.innerHTML = sectionChecks(
      user.role === 'Admin' ? ALL_SECTIONS : user.sections,
      user.role === 'Admin',
    );
    formTitle.textContent = `Editar ${user.name}`;
    submitBtn.textContent = 'Salvar alterações';
    cancelBtn.hidden = false;
    setFeedback('');
    nameInput.focus();
    saveDraft();
  }

  function collect(): DirectoryInput {
    const projectId = Number(projectSelect.value);
    return {
      name: nameInput.value,
      email: emailInput.value,
      password: passwordInput.value || undefined,
      role: roleSelect.value as Role,
      sections: currentSections(),
      active: activeInput.checked,
      projectId: Number.isFinite(projectId) && projectSelect.value !== '' ? projectId : undefined,
    };
  }

  roleSelect.addEventListener('change', syncSectionsForRole);
  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);

  cancelBtn.addEventListener('click', () => {
    resetForm();
    setFeedback('');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitBtn.disabled = true;
    const input = collect();
    const editing = editingId;
    const previousEmail = editingEmail;
    const action = editing
      ? updateDirectoryUser(editing, input, previousEmail)
      : createDirectoryUser(input);
    action
      .then(async () => {
        setFeedback(editing ? 'Usuário atualizado.' : 'Usuário criado.', 'ok');
        if (input.projectId != null) {
          localStorage.setItem('selectedProjectId', String(input.projectId));
        }
        resetForm();
        await paintRows();
        options.onChange();
      })
      .catch((error: unknown) => {
        setFeedback(error instanceof Error ? error.message : 'Falha ao salvar usuário.', 'error');
      })
      .finally(() => {
        submitBtn.disabled = false;
      });
  });

  rows.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
    if (!target) {
      return;
    }
    const id = target.dataset.id;
    if (!id) {
      return;
    }
    if (target.dataset.action === 'edit') {
      startEdit(id);
      return;
    }
    if (target.dataset.action === 'delete') {
      const user = cachedUsers.find((item) => item.id === id);
      if (user && window.confirm(`Excluir o usuário "${user.name}"?`)) {
        deleteDirectoryUser(user, options.currentUserEmail)
          .then(async () => {
            setFeedback('Usuário excluído.', 'ok');
            await paintRows();
            options.onChange();
          })
          .catch((error: unknown) => {
            setFeedback(error instanceof Error ? error.message : 'Falha ao excluir.', 'error');
          });
      }
    }
  });

  void (async () => {
    await paintRows();
    await loadProjects();
    restoreDraft();
  })();
}

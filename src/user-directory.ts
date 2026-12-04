import { AUTH_MODE } from './config';
import {
  ALL_SECTIONS,
  createUser,
  deleteUser,
  listUsers,
  updateUser,
  type Role,
  type Section,
} from './auth';
import { listMockProjects, listMockRows, saveMockRows } from './local-api';

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  sections: Section[];
  active: boolean;
  projectId?: number;
}

export interface DirectoryInput {
  name: string;
  email: string;
  password?: string;
  role: Role;
  sections: Section[];
  active: boolean;
  projectId?: number;
}

export interface ProjectOption {
  id: string;
  nome: string;
}

type MemberRow = {
  id: number | string;
  projectId?: number;
  email: string;
  role: string;
  tags?: string[];
};

const MEMBERS_API = 'http://localhost:3002/members';
const KC_TOKEN_URL = '/kc-token/realms/master/protocol/openid-connect/token';
const KC_ADMIN_BASE = '/kc-admin/realms';
const KC_REALM = import.meta.env.VITE_KEYCLOAK_REALM ?? 'atividadengx';
const KC_ADMIN = import.meta.env.VITE_KEYCLOAK_ADMIN ?? 'admin';
const KC_ADMIN_PASSWORD = import.meta.env.VITE_KEYCLOAK_ADMIN_PASSWORD ?? 'admin';

const isCloud = AUTH_MODE === 'local';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validate(input: DirectoryInput, editing: boolean): void {
  if (input.name.trim().length < 2) {
    throw new Error('Informe um nome com ao menos 2 caracteres.');
  }
  if (!input.email.includes('@')) {
    throw new Error('Informe um e-mail válido.');
  }
  if (!editing && (input.password ?? '').length < 4) {
    throw new Error('A senha precisa ter ao menos 4 caracteres.');
  }
  if (editing && input.password && input.password.length < 4) {
    throw new Error('A nova senha precisa ter ao menos 4 caracteres.');
  }
}

function readCloudMembers(): MemberRow[] {
  return listMockRows('members') as MemberRow[];
}

function writeCloudMembers(rows: MemberRow[]): void {
  saveMockRows('members', rows);
}

function nextCloudMemberId(rows: MemberRow[]): number {
  const numbers = rows
    .map((row) => Number(row.id))
    .filter((value) => Number.isFinite(value));
  return numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
}

function cloudUpsertMember(user: DirectoryUser): void {
  if (user.projectId == null) {
    return;
  }
  const rows = readCloudMembers();
  const index = rows.findIndex((row) => normalizeEmail(row.email) === user.email);
  const member: MemberRow = {
    id: index >= 0 ? rows[index].id : nextCloudMemberId(rows),
    projectId: user.projectId,
    email: user.email,
    role: user.role,
    tags: index >= 0 ? rows[index].tags : undefined,
  };
  if (index >= 0) {
    rows[index] = member;
  } else {
    rows.push(member);
  }
  writeCloudMembers(rows);
}

function cloudRemoveMember(email: string): void {
  const rows = readCloudMembers().filter(
    (row) => normalizeEmail(row.email) !== normalizeEmail(email),
  );
  writeCloudMembers(rows);
}

async function fetchLocalMembers(): Promise<MemberRow[]> {
  const response = await fetch(MEMBERS_API);
  if (!response.ok) {
    throw new Error('Falha ao consultar membros.');
  }
  return (await response.json()) as MemberRow[];
}

async function localUpsertMember(user: DirectoryUser): Promise<void> {
  if (user.projectId == null) {
    return;
  }
  try {
    const rows = await fetchLocalMembers();
    const existing = rows.find((row) => normalizeEmail(row.email) === user.email);
    if (existing) {
      await fetch(`${MEMBERS_API}/${existing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: existing.id,
          projectId: user.projectId,
          email: user.email,
          role: user.role,
          tags: existing.tags,
        }),
      });
      return;
    }
    const numbers = rows
      .map((row) => Number(row.id))
      .filter((value) => Number.isFinite(value));
    const id = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
    await fetch(MEMBERS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        projectId: user.projectId,
        email: user.email,
        role: user.role,
      }),
    });
  } catch {
    void 0;
  }
}

async function localRemoveMember(email: string): Promise<void> {
  try {
    const rows = await fetchLocalMembers();
    const targets = rows.filter((row) => normalizeEmail(row.email) === normalizeEmail(email));
    await Promise.all(
      targets.map((row) =>
        fetch(`${MEMBERS_API}/${row.id}`, { method: 'DELETE' }).catch(() => undefined),
      ),
    );
  } catch {
    void 0;
  }
}

function syncMemberCreated(user: DirectoryUser): void {
  if (isCloud) {
    cloudUpsertMember(user);
    return;
  }
  void localUpsertMember(user);
}

function syncMemberUpdated(user: DirectoryUser, previousEmail: string): void {
  if (isCloud) {
    if (normalizeEmail(previousEmail) !== user.email) {
      cloudRemoveMember(previousEmail);
    }
    cloudUpsertMember(user);
    return;
  }
  void localRemoveMember(previousEmail).then(() => localUpsertMember(user));
}

function syncMemberRemoved(email: string): void {
  if (isCloud) {
    cloudRemoveMember(email);
    return;
  }
  void localRemoveMember(email);
}

let adminToken: { value: string; expiresAt: number } | null = null;
let profileReady = false;

async function ensureProfile(): Promise<void> {
  if (profileReady) {
    return;
  }
  try {
    const response = await kcFetch('/users/profile');
    if (response.ok) {
      const profile = (await response.json()) as {
        unmanagedAttributePolicy?: string;
      } & Record<string, unknown>;
      if (profile.unmanagedAttributePolicy !== 'ENABLED') {
        profile.unmanagedAttributePolicy = 'ENABLED';
        await kcFetch('/users/profile', {
          method: 'PUT',
          body: JSON.stringify(profile),
        });
      }
    }
  } catch {
    void 0;
  }
  profileReady = true;
}

async function getAdminToken(force = false): Promise<string> {
  if (!force && adminToken && adminToken.expiresAt > Date.now() + 5000) {
    return adminToken.value;
  }
  const body = new URLSearchParams({
    client_id: 'admin-cli',
    username: KC_ADMIN,
    password: KC_ADMIN_PASSWORD,
    grant_type: 'password',
  });
  const response = await fetch(KC_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!response.ok) {
    throw new Error('Não foi possível autenticar no Keycloak Admin.');
  }
  const data = (await response.json()) as { access_token: string; expires_in?: number };
  adminToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 60) * 1000,
  };
  return adminToken.value;
}

type KeycloakUser = {
  id: string;
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  attributes?: Record<string, string[]>;
};

async function kcFetch(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = await getAdminToken();
  const response = await fetch(`${KC_ADMIN_BASE}/${KC_REALM}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  if (response.status === 401 && retry) {
    adminToken = null;
    return kcFetch(path, init, false);
  }
  return response;
}

async function kcJson<T>(path: string): Promise<T> {
  const response = await kcFetch(path);
  if (!response.ok) {
    throw new Error(`Keycloak respondeu ${response.status}.`);
  }
  return (await response.json()) as T;
}

function kcAttribute(user: KeycloakUser, name: string): string | undefined {
  return user.attributes?.[name]?.[0];
}

function kcRole(user: KeycloakUser): Role {
  const stored = kcAttribute(user, 'appRole');
  if (stored === 'Admin' || stored === 'Operator' || stored === 'Viewer') {
    return stored;
  }
  return 'Viewer';
}

function kcSections(user: KeycloakUser, role: Role): Section[] {
  if (role === 'Admin') {
    return [...ALL_SECTIONS];
  }
  const raw = kcAttribute(user, 'sections') ?? '';
  const stored = raw.split(',').filter(Boolean) as Section[];
  return ALL_SECTIONS.filter((section) => stored.includes(section));
}

function kcProjectId(user: KeycloakUser): number | undefined {
  const raw = kcAttribute(user, 'projectId');
  if (!raw) {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function splitName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? name.trim();
  const lastName = parts.slice(1).join(' ') || firstName;
  return { firstName, lastName };
}

function fromKeycloak(user: KeycloakUser): DirectoryUser {
  const role = kcRole(user);
  const storedName = kcAttribute(user, 'fullName');
  return {
    id: user.id,
    name:
      storedName ||
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      user.username ||
      '',
    email: normalizeEmail(user.email ?? user.username ?? ''),
    role,
    sections: kcSections(user, role),
    active: user.enabled !== false,
    projectId: kcProjectId(user),
  };
}

function kcAttributes(input: DirectoryInput): Record<string, string[]> {
  const attributes: Record<string, string[]> = {
    appRole: [input.role],
    sections: [input.sections.join(',')],
    fullName: [input.name.trim()],
  };
  if (input.projectId != null) {
    attributes.projectId = [String(input.projectId)];
  }
  return attributes;
}

async function kcSetPassword(id: string, password: string): Promise<void> {
  const response = await kcFetch(`/users/${id}/reset-password`, {
    method: 'PUT',
    body: JSON.stringify({ type: 'password', value: password, temporary: false }),
  });
  if (!response.ok && response.status !== 204) {
    throw new Error('Usuário criado, mas falhou ao definir a senha no Keycloak.');
  }
}

async function kcSetRealmRole(id: string, role: Role): Promise<void> {
  const roleName = role === 'Admin' ? 'admin' : 'user';
  const desired = await kcJson<{ id: string; name: string }>(`/roles/${roleName}`);
  const current = await kcJson<Array<{ id: string; name: string }>>(
    `/users/${id}/role-mappings/realm`,
  );
  const toRemove = current.filter(
    (item) => (item.name === 'admin' || item.name === 'user') && item.name !== roleName,
  );
  if (toRemove.length > 0) {
    await kcFetch(`/users/${id}/role-mappings/realm`, {
      method: 'DELETE',
      body: JSON.stringify(toRemove),
    });
  }
  if (!current.some((item) => item.name === roleName)) {
    await kcFetch(`/users/${id}/role-mappings/realm`, {
      method: 'POST',
      body: JSON.stringify([desired]),
    });
  }
}

async function kcFindIdByEmail(email: string): Promise<string | null> {
  const users = await kcJson<KeycloakUser[]>(
    `/users?email=${encodeURIComponent(email)}&exact=true&max=5`,
  );
  const found = users.find((user) => normalizeEmail(user.email ?? '') === normalizeEmail(email));
  return found?.id ?? null;
}

export async function listDirectoryUsers(): Promise<DirectoryUser[]> {
  if (isCloud) {
    return listUsers().map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      sections: user.sections,
      active: user.active,
      projectId: user.projectId,
    }));
  }
  await ensureProfile();
  const users = await kcJson<KeycloakUser[]>('/users?max=500');
  return users
    .map(fromKeycloak)
    .filter((user) => user.email.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createDirectoryUser(input: DirectoryInput): Promise<void> {
  validate(input, false);
  if (isCloud) {
    const user = await createUser(input);
    syncMemberCreated({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      sections: user.sections,
      active: user.active,
      projectId: user.projectId,
    });
    return;
  }
  await ensureProfile();
  const response = await kcFetch('/users', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizeEmail(input.email),
      email: normalizeEmail(input.email),
      firstName: splitName(input.name).firstName,
      lastName: splitName(input.name).lastName,
      enabled: input.active,
      emailVerified: true,
      attributes: kcAttributes(input),
    }),
  });
  if (response.status === 409) {
    throw new Error('Já existe um usuário com este e-mail.');
  }
  if (!response.ok) {
    throw new Error(`Keycloak respondeu ${response.status}.`);
  }
  const location = response.headers.get('Location') ?? '';
  let id = location.split('/').pop() ?? '';
  if (!id) {
    id = (await kcFindIdByEmail(input.email)) ?? '';
  }
  if (!id) {
    throw new Error('Usuário criado, mas não foi possível localizá-lo no Keycloak.');
  }
  if (input.password) {
    await kcSetPassword(id, input.password);
  }
  await kcSetRealmRole(id, input.role);
  syncMemberCreated({
    id,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    role: input.role,
    sections: input.role === 'Admin' ? [...ALL_SECTIONS] : input.sections,
    active: input.active,
    projectId: input.projectId,
  });
}

export async function updateDirectoryUser(
  id: string,
  input: DirectoryInput,
  previousEmail: string,
): Promise<void> {
  validate(input, true);
  if (isCloud) {
    const user = await updateUser(id, input);
    syncMemberUpdated(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        sections: user.sections,
        active: user.active,
        projectId: user.projectId,
      },
      previousEmail,
    );
    return;
  }
  await ensureProfile();
  const response = await kcFetch(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      email: normalizeEmail(input.email),
      firstName: splitName(input.name).firstName,
      lastName: splitName(input.name).lastName,
      enabled: input.active,
      emailVerified: true,
      attributes: kcAttributes(input),
    }),
  });
  if (!response.ok) {
    throw new Error(`Keycloak respondeu ${response.status}.`);
  }
  if (input.password) {
    await kcSetPassword(id, input.password);
  }
  await kcSetRealmRole(id, input.role);
  syncMemberUpdated(
    {
      id,
      name: input.name.trim(),
      email: normalizeEmail(input.email),
      role: input.role,
      sections: input.role === 'Admin' ? [...ALL_SECTIONS] : input.sections,
      active: input.active,
      projectId: input.projectId,
    },
    previousEmail,
  );
}

export async function deleteDirectoryUser(
  user: DirectoryUser,
  currentUserEmail: string,
): Promise<void> {
  if (isCloud) {
    if (normalizeEmail(user.email) === normalizeEmail(currentUserEmail)) {
      throw new Error('Você não pode excluir o próprio usuário.');
    }
    const current = listUsers().find(
      (item) => normalizeEmail(item.email) === normalizeEmail(currentUserEmail),
    );
    deleteUser(user.id, current?.id ?? '');
    syncMemberRemoved(user.email);
    return;
  }
  if (normalizeEmail(user.email) === normalizeEmail(currentUserEmail)) {
    throw new Error('Você não pode excluir o próprio usuário.');
  }
  const response = await kcFetch(`/users/${user.id}`, { method: 'DELETE' });
  if (!response.ok && response.status !== 204) {
    throw new Error(`Keycloak respondeu ${response.status}.`);
  }
  syncMemberRemoved(user.email);
}

export async function listProjectOptions(): Promise<ProjectOption[]> {
  if (isCloud) {
    return listMockProjects();
  }
  try {
    const response = await fetch('http://localhost:1080/projetos');
    if (response.ok) {
      return (await response.json()) as ProjectOption[];
    }
  } catch {
    void 0;
  }
  return [];
}

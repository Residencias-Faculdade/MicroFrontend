export type Role = 'Admin' | 'Operator' | 'Viewer';

export type Section = 'members' | 'projects' | 'tags' | 'gateway' | 'posts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  sections: Section[];
  active: boolean;
  projectId?: number;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface Session {
  userId: string;
  name: string;
  email: string;
  role: Role;
  sections: Section[];
  expiresAt: number;
}

export interface UserInput {
  name: string;
  email: string;
  password?: string;
  role: Role;
  sections: Section[];
  active: boolean;
  projectId?: number;
}

const USERS_KEY = 'apicenter:users';
const SESSION_KEY = 'apicenter:session';
const SESSION_TTL = 8 * 60 * 60 * 1000;
const SESSION_TTL_REMEMBER = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_ITERATIONS = 120000;
const encoder = new TextEncoder();

export const ALL_SECTIONS: Section[] = ['members', 'projects', 'tags', 'gateway', 'posts'];

export const SECTION_LABELS: Record<Section, string> = {
  members: 'Members',
  projects: 'Projects',
  tags: 'Tags',
  gateway: 'API Gateway',
  posts: 'Posts + Laboratório',
};

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function randomSalt(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)));
}

function newId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fallbackHash(password: string, salt: string): string {
  const input = `${salt}:${password}`;
  let hashA = 0x811c9dc5;
  let hashB = 0x9e3779b9;
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    hashA = Math.imul(hashA ^ code, 0x01000193) >>> 0;
    hashB = Math.imul(hashB ^ code, 0x85ebca6b) >>> 0;
  }
  return toBase64(new Uint8Array([
    hashA & 0xff,
    (hashA >>> 8) & 0xff,
    (hashA >>> 16) & 0xff,
    (hashA >>> 24) & 0xff,
    hashB & 0xff,
    (hashB >>> 8) & 0xff,
    (hashB >>> 16) & 0xff,
    (hashB >>> 24) & 0xff,
  ]));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  if (!crypto.subtle) {
    return fallbackHash(password, salt);
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromBase64(salt), iterations: PASSWORD_ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  );
  return toBase64(new Uint8Array(bits));
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeSections(sections: Section[], role: Role): Section[] {
  if (role === 'Admin') {
    return [...ALL_SECTIONS];
  }
  return ALL_SECTIONS.filter((section) => sections.includes(section));
}

function sessionFrom(user: StoredUser): Session {
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    sections: normalizeSections(user.sections, user.role),
    expiresAt: Date.now() + SESSION_TTL,
  };
}

function saveSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function adminCount(users: StoredUser[]): number {
  return users.filter((user) => user.role === 'Admin' && user.active).length;
}

function validateInput(input: UserInput, editingId: string | null): void {
  if (input.name.trim().length < 2) {
    throw new Error('Informe um nome com ao menos 2 caracteres.');
  }
  if (!input.email.includes('@')) {
    throw new Error('Informe um e-mail válido.');
  }
  if (!editingId && (input.password ?? '').length < 4) {
    throw new Error('A senha precisa ter ao menos 4 caracteres.');
  }
  if (editingId && input.password && input.password.length < 4) {
    throw new Error('A nova senha precisa ter ao menos 4 caracteres.');
  }
}

export async function ensureSeed(): Promise<void> {
  if (readUsers().length > 0) {
    return;
  }
  const salt = randomSalt();
  const admin: StoredUser = {
    id: newId(),
    name: 'Administrador',
    email: 'admin@apicenter',
    role: 'Admin',
    sections: [...ALL_SECTIONS],
    active: true,
    passwordHash: await hashPassword('admin123', salt),
    salt,
    createdAt: new Date().toISOString(),
  };
  writeUsers([admin]);
}

export async function login(email: string, password: string, remember = false): Promise<Session> {
  const user = readUsers().find((item) => normalizeEmail(item.email) === normalizeEmail(email));
  if (!user) {
    throw new Error('E-mail ou senha inválidos.');
  }
  if (!user.active) {
    throw new Error('Este usuário está desativado.');
  }
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    throw new Error('E-mail ou senha inválidos.');
  }
  const session = sessionFrom(user);
  if (remember) {
    session.expiresAt = Date.now() + SESSION_TTL_REMEMBER;
  }
  saveSession(session);
  return session;
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Session;
    if (!parsed.expiresAt || parsed.expiresAt < Date.now()) {
      clearSession();
      return null;
    }
    const user = readUsers().find((item) => item.id === parsed.userId);
    if (!user || !user.active) {
      clearSession();
      return null;
    }
    const session = { ...sessionFrom(user), expiresAt: parsed.expiresAt };
    saveSession(session);
    return session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function listUsers(): StoredUser[] {
  return readUsers().sort((a, b) => a.name.localeCompare(b.name));
}

export async function createUser(input: UserInput): Promise<StoredUser> {
  validateInput(input, null);
  const users = readUsers();
  if (users.some((user) => normalizeEmail(user.email) === normalizeEmail(input.email))) {
    throw new Error('Já existe um usuário com este e-mail.');
  }
  const salt = randomSalt();
  const user: StoredUser = {
    id: newId(),
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    role: input.role,
    sections: normalizeSections(input.sections, input.role),
    active: input.active,
    projectId: input.projectId,
    passwordHash: await hashPassword(input.password ?? '', salt),
    salt,
    createdAt: new Date().toISOString(),
  };
  writeUsers([...users, user]);
  return user;
}

export async function updateUser(id: string, input: UserInput): Promise<StoredUser> {
  validateInput(input, id);
  const users = readUsers();
  const index = users.findIndex((user) => user.id === id);
  if (index === -1) {
    throw new Error('Usuário não encontrado.');
  }
  if (
    users.some(
      (user) => user.id !== id && normalizeEmail(user.email) === normalizeEmail(input.email),
    )
  ) {
    throw new Error('Já existe um usuário com este e-mail.');
  }
  const current = users[index];
  if (
    current.role === 'Admin' &&
    current.active &&
    (input.role !== 'Admin' || !input.active) &&
    adminCount(users) === 1
  ) {
    throw new Error('É preciso manter ao menos um administrador ativo.');
  }
  const next: StoredUser = {
    ...current,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    role: input.role,
    sections: normalizeSections(input.sections, input.role),
    active: input.active,
    projectId: input.projectId,
  };
  if (input.password) {
    next.salt = randomSalt();
    next.passwordHash = await hashPassword(input.password, next.salt);
  }
  users[index] = next;
  writeUsers(users);
  return next;
}

export function deleteUser(id: string, currentUserId: string): void {
  if (id === currentUserId) {
    throw new Error('Você não pode excluir o próprio usuário.');
  }
  const users = readUsers();
  const target = users.find((user) => user.id === id);
  if (!target) {
    throw new Error('Usuário não encontrado.');
  }
  if (target.role === 'Admin' && adminCount(users) === 1) {
    throw new Error('É preciso manter ao menos um administrador ativo.');
  }
  writeUsers(users.filter((user) => user.id !== id));
}

export function canAccess(session: Session, section: Section): boolean {
  return session.role === 'Admin' || session.sections.includes(section);
}

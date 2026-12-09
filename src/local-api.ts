type Row = Record<string, unknown>;

type CollectionConfig = {
  path: string;
  seed: Row[];
  numericId: boolean;
};

const STORAGE_PREFIX = 'apicenter:mockdb:v2:';

const projetosSeed: Row[] = [
  { id: '1', nome: 'Sistema de Gerenciamento de Usuários', ambiente: 'dev' },
  { id: '2', nome: 'API de Controle de Estoque', ambiente: 'prod' },
  { id: '3', nome: 'Sistema de Cadastro de Clientes', ambiente: 'dev' },
  { id: '4', nome: 'Aplicativo de Controle Financeiro', ambiente: 'prod' },
  { id: '5', nome: 'Plataforma de Gerenciamento de Tarefas', ambiente: 'dev' },
  { id: '6', nome: 'Sistema de Agendamento Online', ambiente: 'prod' },
  { id: '7', nome: 'API de Autenticação de Usuários', ambiente: 'dev' },
  { id: '8', nome: 'Sistema de Controle de Vendas', ambiente: 'prod' },
  { id: '9', nome: 'Dashboard de Indicadores', ambiente: 'dev' },
  { id: '10', nome: 'Sistema de Gerenciamento de produtos', ambiente: 'prod' },
];

const tagsSeed: Row[] = [
  { id: '1', name: 'financeiro', description: 'Arrecadação, repasses e conciliação', type: 'backend' },
  { id: '2', name: 'fiscal', description: 'Tributos, notas e obrigações acessórias', type: 'backend' },
  { id: '3', name: 'cadastro', description: 'Contribuintes, empresas e credenciais', type: 'frontend' },
  { id: '4', name: 'seguranca', description: 'Identidade, auditoria e conformidade', type: 'infra' },
  { id: '5', name: 'observabilidade', description: 'Métricas, logs e rastreamento', type: 'observabilidade' },
  { id: '6', name: 'infraestrutura', description: 'Cluster, rede e publicação', type: 'infra' },
];

const membersSeed: Row[] = [
  { id: '1', projectId: 1, email: 'ana.silva@sefaz.se.gov.br', role: 'Admin', tags: ['financeiro', 'cadastro'] },
  { id: '2', projectId: 1, email: 'carlos.souza@sefaz.se.gov.br', role: 'Operator', tags: ['fiscal'] },
  { id: '3', projectId: 1, email: 'bia.lima@sefaz.se.gov.br', role: 'Viewer', tags: [] },
  { id: '4', projectId: 2, email: 'diego.alves@sefaz.se.gov.br', role: 'Admin', tags: ['financeiro'] },
  { id: '5', projectId: 2, email: 'elisa.rocha@sefaz.se.gov.br', role: 'Operator', tags: ['observabilidade'] },
  { id: '6', projectId: 3, email: 'fabio.melo@sefaz.se.gov.br', role: 'Admin', tags: ['cadastro', 'seguranca'] },
  { id: '7', projectId: 3, email: 'gabriela.dias@sefaz.se.gov.br', role: 'Viewer', tags: [] },
  { id: '8', projectId: 4, email: 'heitor.lima@sefaz.se.gov.br', role: 'Operator', tags: ['fiscal'] },
  { id: '9', projectId: 4, email: 'isabela.pereira@sefaz.se.gov.br', role: 'Admin', tags: ['financeiro', 'observabilidade'] },
  { id: '10', projectId: 5, email: 'joao.santos@sefaz.se.gov.br', role: 'Viewer', tags: [] },
  { id: '11', projectId: 6, email: 'karina.alves@sefaz.se.gov.br', role: 'Operator', tags: ['seguranca'] },
  { id: '12', projectId: 7, email: 'lucas.ferreira@sefaz.se.gov.br', role: 'Admin', tags: ['infraestrutura'] },
];

const backendsSeed: Row[] = [
  {
    id: 1,
    nome: 'Backend Pagamentos',
    descricao: 'Processa pagamentos',
    versao: '1.0.0',
    gitlabId: 201,
    status: 'UP',
    ultimoStatus: 'UP',
    ambiente: 'PRD',
    responsavel: 'equipe.pagamentos',
    baseUrl: 'https://pag-api.empresa.com',
    urlRepo: 'https://gitlab.empresa.com/pagamentos',
    urlDocumentacao: 'https://docs.empresa.com/pagamentos',
    urlLogs: 'https://logs.empresa.com/pagamentos',
    urlHealthCheck: 'https://pag-api.empresa.com/health',
    apiNumero: 'API-001',
    stack: ['Java', 'Spring Boot'],
    techTags: ['pagamento', 'cartao'],
    detalhesErro: '',
    dataUltimaVerificacao: '2026-10-17T10:00:00Z',
    gatewayId: 1,
  },
  {
    id: 2,
    nome: 'Backend Cadastro',
    descricao: 'Cadastro de clientes',
    versao: '2.1.0',
    gitlabId: 202,
    status: 'UP',
    ultimoStatus: 'UP',
    ambiente: 'HML',
    responsavel: 'equipe.cadastro',
    baseUrl: 'https://cad-api.empresa.com',
    urlRepo: 'https://gitlab.empresa.com/cadastro',
    urlDocumentacao: 'https://docs.empresa.com/cadastro',
    urlLogs: 'https://logs.empresa.com/cadastro',
    urlHealthCheck: 'https://cad-api.empresa.com/health',
    apiNumero: 'API-002',
    stack: ['Node.js', 'Express'],
    techTags: ['cadastro', 'cliente'],
    detalhesErro: '',
    dataUltimaVerificacao: '2026-10-17T10:00:00Z',
    gatewayId: 1,
  },
  {
    id: 3,
    nome: 'Backend Clientes',
    descricao: 'Gerencia dados de clientes',
    versao: '3.0.0',
    gitlabId: 203,
    status: 'DOWN',
    ultimoStatus: 'DOWN',
    ambiente: 'DEV',
    responsavel: 'equipe.clientes',
    baseUrl: 'https://clientes-api.empresa.com',
    urlRepo: 'https://gitlab.empresa.com/clientes',
    urlDocumentacao: 'https://docs.empresa.com/clientes',
    urlLogs: 'https://logs.empresa.com/clientes',
    urlHealthCheck: 'https://clientes-api.empresa.com/health',
    apiNumero: 'API-003',
    stack: ['Python', 'Django'],
    techTags: ['cliente', 'crud'],
    detalhesErro: 'Servidor fora do ar',
    dataUltimaVerificacao: '2026-10-17T09:30:00Z',
    gatewayId: 2,
  },
];

const gatewaysSeed: Row[] = [
  {
    id: 1,
    nome: 'Gateway Arrecadação',
    enderecoIp: '192.168.1.10',
    ativo: true,
    contextPath: '/arrecadacao',
    gitlabId: 101,
    tags: ['financeiro', 'cadastro'],
    porta: 8081,
    nodePort: null,
    tentativasRetentativa: 3,
    host: 'gw-arrecadacao.internal',
    descricao: 'Entrada dos serviços de arrecadação',
    urlMetricas: 'http://metrics:9090',
    urlExterna: 'https://arrecadacao.sefaz.se.gov.br',
    urlInterna: 'http://gw-arrecadacao.internal:8081',
    rateLimit: 1000,
    backendIds: [1, 2],
    backends: [
      { id: 1, descricao: 'Backend Pagamentos', status: 'UP', baseUrl: 'https://pag-api.empresa.com' },
      { id: 2, descricao: 'Backend Cadastro', status: 'UP', baseUrl: 'https://cad-api.empresa.com' },
    ],
    status: 'UP',
    latenciaMs: 38,
    desiredReplicas: 2,
    readyReplicas: 2,
    ultimoErro: '',
  },
  {
    id: 2,
    nome: 'Gateway Fiscal',
    enderecoIp: '192.168.1.20',
    ativo: true,
    contextPath: '/fiscal',
    gitlabId: 102,
    tags: ['fiscal'],
    porta: 8082,
    nodePort: null,
    tentativasRetentativa: 2,
    host: 'gw-fiscal.internal',
    descricao: 'Tributos, notas e obrigações acessórias',
    urlMetricas: 'http://metrics:9090',
    urlExterna: 'https://fiscal.sefaz.se.gov.br',
    urlInterna: 'http://gw-fiscal.internal:8082',
    rateLimit: 500,
    backendIds: [3],
    backends: [
      { id: 3, descricao: 'Backend Clientes', status: 'DOWN', baseUrl: 'https://clientes-api.empresa.com' },
    ],
    status: 'DEGRADED',
    latenciaMs: 412,
    desiredReplicas: 2,
    readyReplicas: 1,
    ultimoErro: 'réplica 2 reiniciando',
  },
  {
    id: 3,
    nome: 'Gateway Cadastro',
    enderecoIp: '192.168.1.30',
    ativo: true,
    contextPath: '/cadastro',
    gitlabId: 103,
    tags: ['cadastro', 'seguranca'],
    porta: 8083,
    nodePort: null,
    tentativasRetentativa: 3,
    host: 'gw-cadastro.internal',
    descricao: 'Cadastro de contribuintes e credenciais',
    urlMetricas: '',
    urlExterna: 'https://cadastro.sefaz.se.gov.br',
    urlInterna: 'http://gw-cadastro.internal:8083',
    rateLimit: 800,
    backendIds: [2],
    backends: [
      { id: 2, descricao: 'Backend Cadastro', status: 'UP', baseUrl: 'https://cad-api.empresa.com' },
    ],
    status: 'UP',
    latenciaMs: 57,
    desiredReplicas: 2,
    readyReplicas: 2,
    ultimoErro: '',
  },
  {
    id: 4,
    nome: 'Gateway Auditoria',
    enderecoIp: '192.168.1.40',
    ativo: true,
    contextPath: '/auditoria',
    gitlabId: 104,
    tags: ['seguranca', 'observabilidade'],
    porta: 8084,
    nodePort: null,
    tentativasRetentativa: 4,
    host: 'gw-auditoria.internal',
    descricao: 'Malha fiscal e consultas de auditoria',
    urlMetricas: 'http://metrics:9090',
    urlExterna: '',
    urlInterna: 'http://gw-auditoria.internal:8084',
    rateLimit: 300,
    backendIds: [],
    backends: [],
    status: 'DOWN',
    latenciaMs: 0,
    desiredReplicas: 2,
    readyReplicas: 0,
    ultimoErro: 'sem réplicas prontas',
  },
  {
    id: 5,
    nome: 'Gateway Relatórios',
    enderecoIp: '192.168.1.50',
    ativo: false,
    contextPath: '/relatorios',
    gitlabId: 105,
    tags: ['observabilidade'],
    porta: 8085,
    nodePort: null,
    tentativasRetentativa: 5,
    host: 'gw-relatorios.internal',
    descricao: 'Relatórios gerenciais e indicadores',
    urlMetricas: '',
    urlExterna: '',
    urlInterna: '',
    rateLimit: 200,
    backendIds: [],
    backends: [],
    status: 'UNKNOWN',
    latenciaMs: null,
    desiredReplicas: 0,
    readyReplicas: 0,
    ultimoErro: '',
  },
];

const COLLECTIONS: Record<string, CollectionConfig> = {
  tags: { path: 'tags', seed: tagsSeed, numericId: false },
  members: { path: 'members', seed: membersSeed, numericId: true },
  projetos: { path: 'projetos', seed: projetosSeed, numericId: false },
  gateways: { path: 'v1/gateways', seed: gatewaysSeed, numericId: true },
  backends: { path: 'v1/backends', seed: backendsSeed, numericId: true },
};

export function listMockProjects(): Array<{ id: string; nome: string }> {
  return readRows('projetos').map((row) => ({
    id: String(row['id']),
    nome: String(row['nome'] ?? ''),
  }));
}

export function listMockRows(collection: string): Row[] {
  return readRows(collection);
}

export function saveMockRows(collection: string, rows: Row[]): void {
  writeRows(collection, rows);
}

function storeKey(collection: string): string {
  return `${STORAGE_PREFIX}${collection}`;
}

function readRows(collection: string): Row[] {
  const config = COLLECTIONS[collection];
  try {
    const raw = localStorage.getItem(storeKey(collection));
    if (raw) {
      return JSON.parse(raw) as Row[];
    }
  } catch {
    void 0;
  }
  const seed = JSON.parse(JSON.stringify(config.seed)) as Row[];
  writeRows(collection, seed);
  return seed;
}

function writeRows(collection: string, rows: Row[]): void {
  try {
    localStorage.setItem(storeKey(collection), JSON.stringify(rows));
  } catch {
    void 0;
  }
}

function nextId(rows: Row[], numeric: boolean): string | number {
  if (!numeric) {
    return String(rows.length + 1);
  }
  const numbers = rows
    .map((row) => Number(row['id']))
    .filter((value) => Number.isFinite(value));
  return numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
}

function resolveCollection(pathname: string): { collection: string; rest: string[] } | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return null;
  }
  if (segments[0] === 'v1' && segments[1]) {
    const collection = segments[1];
    return COLLECTIONS[collection] ? { collection, rest: segments.slice(2) } : null;
  }
  const collection = segments[0];
  return COLLECTIONS[collection] ? { collection, rest: segments.slice(1) } : null;
}

function matchesQuery(row: Row, params: URLSearchParams): boolean {
  for (const [key, value] of params.entries()) {
    if (key === 'page' || key === 'size') {
      continue;
    }
    if (key === 'tag') {
      const tags = Array.isArray(row['tags']) ? row['tags'].map((item) => String(item)) : [];
      if (value.trim() !== '' && !tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
        return false;
      }
      continue;
    }
    if (String(row[key]) !== value) {
      return false;
    }
  }
  return true;
}

function paginate(rows: Row[], params: URLSearchParams): Row {
  const page = Number(params.get('page') ?? '0');
  const size = Number(params.get('size') ?? '10');
  const start = page * size;
  const content = rows.slice(start, start + size);
  return {
    totalElements: rows.length,
    totalPages: Math.ceil(rows.length / size),
    size,
    content,
    number: page,
    first: page === 0,
    last: start + size >= rows.length,
    empty: content.length === 0,
  };
}

type ApiResult = { status: number; body: unknown };

function handleRequest(method: string, url: URL, body: string | null): ApiResult {
  if (url.pathname === '/health') {
    return { status: 200, body: { status: 'UP', timestamp: new Date().toISOString() } };
  }

  const resolved = resolveCollection(url.pathname);
  if (!resolved) {
    return { status: 404, body: { message: 'Rota nao encontrada' } };
  }

  const { collection, rest } = resolved;
  const config = COLLECTIONS[collection];
  const rows = readRows(collection);
  const id = rest[0];
  const action = rest[1];
  const payload = body ? (JSON.parse(body) as Row) : ({} as Row);

  if (!id) {
    if (method === 'GET') {
      const filtered = rows.filter((row) => matchesQuery(row, url.searchParams));
      if (collection === 'backends' || collection === 'gateways') {
        return { status: 200, body: paginate(filtered, url.searchParams) };
      }
      return { status: 200, body: filtered };
    }
    if (method === 'POST') {
      const created: Row = { ...payload, id: payload['id'] ?? nextId(rows, config.numericId) };
      rows.push(created);
      writeRows(collection, rows);
      return { status: 201, body: created };
    }
    return { status: 405, body: { message: 'Metodo nao permitido' } };
  }

  const index = rows.findIndex((row) => String(row['id']) === String(id));
  if (index === -1) {
    return { status: 404, body: { message: 'Registro nao encontrado' } };
  }

  if (method === 'GET') {
    return { status: 200, body: rows[index] };
  }

  if (method === 'PUT') {
    rows[index] = { ...rows[index], ...payload, id: rows[index]['id'] };
    writeRows(collection, rows);
    return { status: 200, body: rows[index] };
  }

  if (method === 'PATCH') {
    if (action === 'ativar') {
      rows[index] = { ...rows[index], ativo: true };
    } else if (action === 'desativar') {
      rows[index] = { ...rows[index], ativo: false };
    } else {
      rows[index] = { ...rows[index], ...payload };
    }
    writeRows(collection, rows);
    return { status: 200, body: rows[index] };
  }

  if (method === 'DELETE') {
    rows.splice(index, 1);
    writeRows(collection, rows);
    return { status: 200, body: { message: 'Registro removido' } };
  }

  return { status: 405, body: { message: 'Metodo nao permitido' } };
}

function isLocalApi(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

const NativeXHR = window.XMLHttpRequest;
let installed = false;

class LocalXhr {
  onreadystatechange: ((this: XMLHttpRequest, ev: Event) => unknown) | null = null;
  onload: ((this: XMLHttpRequest, ev: ProgressEvent) => unknown) | null = null;
  onerror: ((this: XMLHttpRequest, ev: ProgressEvent) => unknown) | null = null;
  onabort: ((this: XMLHttpRequest, ev: ProgressEvent) => unknown) | null = null;
  ontimeout: ((this: XMLHttpRequest, ev: ProgressEvent) => unknown) | null = null;
  upload = {};
  readyState = 0;
  status = 0;
  statusText = '';
  responseType = '';
  response: unknown = null;
  responseText = '';
  timeout = 0;
  withCredentials = false;

  private method = 'GET';
  private url = '';
  private headers: Record<string, string> = {};
  private listeners: Record<string, Array<(event: Event) => void>> = {};
  private intercept = false;
  private native: XMLHttpRequest | null = null;
  private body: string | null = null;

  open(method: string, url: string, async = true): void {
    this.method = method.toUpperCase();
    this.url = url;
    this.intercept = isLocalApi(url);
    this.readyState = 1;
    if (!this.intercept) {
      this.native = new NativeXHR();
      this.native.open(method, url, async);
    }
  }

  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
    this.native?.setRequestHeader(name, value);
  }

  addEventListener(type: string, listener: (event: Event) => void): void {
    (this.listeners[type] ??= []).push(listener);
  }

  removeEventListener(type: string, listener: (event: Event) => void): void {
    const list = this.listeners[type];
    if (!list) {
      return;
    }
    const index = list.indexOf(listener);
    if (index >= 0) {
      list.splice(index, 1);
    }
  }

  getAllResponseHeaders(): string {
    if (!this.intercept) {
      return this.native?.getAllResponseHeaders() ?? '';
    }
    return 'content-type: application/json\r\n';
  }

  getResponseHeader(name: string): string | null {
    if (!this.intercept) {
      return this.native?.getResponseHeader(name) ?? null;
    }
    return name.toLowerCase() === 'content-type' ? 'application/json' : null;
  }

  abort(): void {
    this.native?.abort();
  }

  send(body?: string | null): void {
    this.body = body ?? null;
    if (!this.intercept) {
      this.sendNative();
      return;
    }
    setTimeout(() => this.respond(), 0);
  }

  private sendNative(): void {
    const native = this.native;
    if (!native) {
      return;
    }
    native.responseType = this.responseType as XMLHttpRequestResponseType;
    native.withCredentials = this.withCredentials;
    native.timeout = this.timeout;
    native.addEventListener('load', () => {
      this.status = native.status;
      this.statusText = native.statusText;
      this.response = native.response;
      this.responseText = native.responseText;
      this.readyState = 4;
      this.fire('load');
    });
    native.addEventListener('error', () => this.fire('error'));
    native.addEventListener('abort', () => this.fire('abort'));
    native.addEventListener('timeout', () => this.fire('timeout'));
    native.send(this.body);
  }

  private respond(): void {
    let result: ApiResult;
    try {
      const url = new URL(this.url, window.location.href);
      result = handleRequest(this.method, url, this.body);
    } catch (error) {
      result = { status: 500, body: { message: error instanceof Error ? error.message : 'Erro' } };
    }
    this.status = result.status;
    this.statusText = result.status === 201 ? 'Created' : result.status === 404 ? 'Not Found' : 'OK';
    this.response = result.body;
    this.responseText = JSON.stringify(result.body);
    this.readyState = 4;
    this.onreadystatechange?.call(this as unknown as XMLHttpRequest, new Event('readystatechange'));
    this.fire(result.status >= 400 ? 'error' : 'load');
  }

  private fire(type: 'load' | 'error' | 'abort' | 'timeout'): void {
    const event = new Event(type) as ProgressEvent;
    const handler = {
      load: this.onload,
      error: this.onerror,
      abort: this.onabort,
      timeout: this.ontimeout,
    }[type];
    handler?.call(this as unknown as XMLHttpRequest, event);
    for (const listener of this.listeners[type] ?? []) {
      listener.call(this, event);
    }
  }
}

function PatchedXHR(this: unknown): XMLHttpRequest {
  return new LocalXhr() as unknown as XMLHttpRequest;
}

export function installLocalApi(): void {
  if (installed) {
    return;
  }
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return;
  }
  PatchedXHR.prototype = NativeXHR.prototype;
  window.XMLHttpRequest = PatchedXHR as unknown as typeof XMLHttpRequest;
  installed = true;
}

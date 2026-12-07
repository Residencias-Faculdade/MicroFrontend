/**
 * Biblioteca de conceitos — conteúdo publicado por outros autores.
 *
 * Nada de texto de artigo dentro do bundle: o conteúdo é buscado sob demanda
 * (por aba), sanitizado e guardado em localStorage por 7 dias. Fontes:
 *  - dev.to: API oficial (`/api/articles/{user}/{slug}`), com CORS liberado.
 *  - Medium: feed RSS via proxy rss2json (o feed original não tem CORS);
 *    se o proxy falhar, cai no snapshot estático `public/docs/medium.json`.
 *
 * Quando existir um backend, basta trocar `fetchSource()` por
 * `fetch(`/api/concepts/${id}`)` — o resto da view não muda.
 */

export type ConceptPlatform = 'dev.to' | 'Medium';

export type ConceptAuthor = {
  name: string;
  handle: string;
  url: string;
  platform: ConceptPlatform;
};

export type ConceptSource =
  | { kind: 'devto'; user: string; slug: string; author: ConceptAuthor; publishedAt: string }
  | { kind: 'medium'; guid: string; author: ConceptAuthor; publishedAt: string };

export type ConceptMeta = {
  id: string;
  title: string;
  lead: string;
  sources: ConceptSource[];
};

export const CONCEPT_GROUP = 'Biblioteca de conceitos';

const JOAO: ConceptAuthor = {
  name: 'João Gustavo',
  handle: '@pcgustavo7',
  url: 'https://dev.to/pcgustavo7',
  platform: 'dev.to',
};

const VINI_DEVTO: ConceptAuthor = {
  name: 'Vinícius Carregosa',
  handle: '@vinicarregosa',
  url: 'https://dev.to/vinicarregosa',
  platform: 'dev.to',
};

const VINI_MEDIUM: ConceptAuthor = {
  name: 'Vinícius Carregosa',
  handle: '@viniciuscarregosa26',
  url: 'https://medium.com/@viniciuscarregosa26',
  platform: 'Medium',
};

const devto = (
  user: string,
  slug: string,
  author: ConceptAuthor,
  publishedAt: string,
): ConceptSource => ({ kind: 'devto', user, slug, author, publishedAt });

const medium = (guid: string, publishedAt: string): ConceptSource => ({
  kind: 'medium',
  guid,
  author: VINI_MEDIUM,
  publishedAt,
});

export const CONCEPTS: ConceptMeta[] = [
  {
    id: 'conceito-biblioteca',
    title: 'Bibliotecas (Lib)',
    lead: 'O que é uma biblioteca, por que usamos npm install e como isso difere de um framework.',
    sources: [devto('pcgustavo7', 'bibliotecas-lib-jfl', JOAO, '2026-09-23T20:58:44Z')],
  },
  {
    id: 'conceito-load-balancer',
    title: 'Load Balancer',
    lead: 'Balanceador de carga: o que é, por que existe e como distribui tráfego entre instâncias.',
    sources: [
      devto('pcgustavo7', 'load-balancer-balanceador-de-carga-3jmj', JOAO, '2026-09-23T20:58:28Z'),
    ],
  },
  {
    id: 'conceito-mock-server',
    title: 'MockServer',
    lead: 'Servidor de mocks: simular dependências externas sem depender de um backend real.',
    sources: [devto('pcgustavo7', 'mockserver-555j', JOAO, '2026-09-23T20:52:22Z')],
  },
  {
    id: 'conceito-redis',
    title: 'Redis',
    lead: 'Cache em memória, estruturas de dados e os casos de uso mais comuns do Redis.',
    sources: [devto('pcgustavo7', 'redis-16hb', JOAO, '2026-09-23T20:45:30Z')],
  },
  {
    id: 'conceito-keycloak',
    title: 'Keycloak',
    lead: 'Gerenciamento de identidade e acesso: realms, clients, papéis e OIDC.',
    sources: [devto('pcgustavo7', 'keycloack-2m6i', JOAO, '2026-09-23T20:45:10Z')],
  },
  {
    id: 'conceito-jwt',
    title: 'JWT',
    lead: 'JSON Web Token: estrutura em três partes, assinatura, claims e cuidados de segurança.',
    sources: [devto('pcgustavo7', 'jwt-9e1', JOAO, '2026-09-23T20:38:08Z')],
  },
  {
    id: 'conceito-redes',
    title: 'Redes de Computadores',
    lead: 'Fundamentos de redes: camadas, protocolos e como os pacotes chegam ao destino.',
    sources: [devto('pcgustavo7', 'redes-de-computadores-4io0', JOAO, '2026-09-23T20:21:40Z')],
  },
  {
    id: 'conceito-api-rest',
    title: 'API & API REST',
    lead: 'Do que é uma API à arquitetura REST — dois artigos de autores diferentes sobre o mesmo tema.',
    sources: [
      devto('pcgustavo7', 'api-api-rest-1bnk', JOAO, '2026-09-23T20:22:40Z'),
      devto(
        'vinicarregosa',
        'api-rest-principios-arquiteturais-e-comunicacao-entre-sistemas-1npd',
        VINI_DEVTO,
        '2026-11-08T14:46:43Z',
      ),
    ],
  },
  {
    id: 'conceito-payload',
    title: 'Payload',
    lead: 'O que é payload e como ele carrega os dados úteis de uma requisição.',
    sources: [medium('d61d0350e13a', '2026-11-08T01:41:29Z')],
  },
  {
    id: 'conceito-http',
    title: 'Entendendo HTTP',
    lead: 'Como acontece a comunicação entre aplicações pela web.',
    sources: [medium('feb05807d766', '2026-11-08T13:47:34Z')],
  },
  {
    id: 'conceito-headers',
    title: 'Headers HTTP',
    lead: 'O que são cabeçalhos, para que servem e como funcionam.',
    sources: [medium('3f90ca80fee8', '2026-11-08T13:51:35Z')],
  },
  {
    id: 'conceito-cors',
    title: 'CORS',
    lead: 'Por que o navegador bloqueia algumas requisições entre aplicações.',
    sources: [medium('742987d82221', '2026-11-08T13:56:50Z')],
  },
  {
    id: 'conceito-metodos-http',
    title: 'Métodos HTTP',
    lead: 'GET, POST, PUT, PATCH e DELETE: semântica de cada verbo da web.',
    sources: [
      devto(
        'vinicarregosa',
        'metodos-http-entendendo-get-post-put-patch-e-delete-4990',
        VINI_DEVTO,
        '2026-11-08T14:01:16Z',
      ),
    ],
  },
  {
    id: 'conceito-status-codes',
    title: 'HTTP Status Codes',
    lead: 'Semântica dos códigos de status e comunicação entre cliente e servidor.',
    sources: [
      devto(
        'vinicarregosa',
        'http-status-codes-semantica-e-comunicacao-entre-cliente-e-servidor-2d8n',
        VINI_DEVTO,
        '2026-11-08T14:43:39Z',
      ),
    ],
  },
  {
    id: 'conceito-json-yaml-openapi',
    title: 'JSON, YAML e OpenAPI',
    lead: 'Representação de dados e documentação de APIs.',
    sources: [
      devto(
        'vinicarregosa',
        'json-yaml-e-openapi-representacao-de-dados-e-documentacao-de-apis-28ek',
        VINI_DEVTO,
        '2026-11-08T14:48:11Z',
      ),
    ],
  },
  {
    id: 'conceito-api-gateway',
    title: 'API Gateway',
    lead: 'Arquitetura, responsabilidades e gerenciamento de tráfego.',
    sources: [
      devto(
        'vinicarregosa',
        'api-gateway-arquitetura-responsabilidades-e-gerenciamento-de-trafego-4d58',
        VINI_DEVTO,
        '2026-11-08T14:50:04Z',
      ),
    ],
  },
];

export const CONCEPT_BY_ID = new Map(CONCEPTS.map((concept) => [concept.id, concept]));

/** Data de publicação no formato curto pt-BR: `23 set 2026`. */
export function formatConceptDate(iso: string): string {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${day} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function conceptAuthorsLabel(concept: ConceptMeta): string {
  return [...new Set(concept.sources.map((source) => source.author.name))].join(' · ');
}

export function conceptDateLabel(concept: ConceptMeta): string {
  return [...new Set(concept.sources.map((source) => formatConceptDate(source.publishedAt)))].join(' · ');
}

export function conceptPlatformLabel(concept: ConceptMeta): string {
  return [...new Set(concept.sources.map((source) => source.author.platform))].join(' · ');
}

// ---------------------------------------------------------------------------
// cache
// ---------------------------------------------------------------------------

const CACHE_VERSION = 'v1';
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const contentKey = (id: string): string => `docs:concept:${CACHE_VERSION}:${id}`;
const mediumKey = `docs:medium-feed:${CACHE_VERSION}`;

type Cached = { at: number; html: string };

function readCache(key: string): string | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached;
    if (!parsed || typeof parsed.html !== 'string') return null;
    if (Date.now() - parsed.at > CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.html;
  } catch {
    return null;
  }
}

function writeCache(key: string, html: string): void {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), html } satisfies Cached));
  } catch {
    // storage cheio ou bloqueado: segue sem cache
  }
}

const inflight = new Map<string, Promise<string>>();

// ---------------------------------------------------------------------------
// fontes
// ---------------------------------------------------------------------------

const TIMEOUT = 15000;

async function getJson<T>(url: string, attempt = 0): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (response.status === 429 && attempt < 2) {
    // dev.to limita requisições por janela de tempo; respeita Retry-After.
    const header = Number(response.headers.get('retry-after'));
    const wait = Number.isFinite(header) && header > 0 ? header * 1000 : 1600 * (attempt + 1);
    await new Promise((resolve) => setTimeout(resolve, wait));
    return getJson<T>(url, attempt + 1);
  }
  if (!response.ok) {
    throw new Error(response.status === 429 ? 'limite de requisições da API' : `HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

type DevtoArticle = { body_html?: string };

async function fromDevto(source: Extract<ConceptSource, { kind: 'devto' }>): Promise<string> {
  const article = await getJson<DevtoArticle>(
    `https://dev.to/api/articles/${source.user}/${source.slug}`,
  );
  if (!article.body_html) throw new Error('artigo sem corpo');
  return article.body_html;
}

type MediumItem = { guid?: string; record_id?: string; link?: string; content?: string };
type MediumFeed = { items?: MediumItem[] };
type MediumSnapshot = { items?: MediumItem[] };

function mediumId(item: MediumItem): string {
  if (item.guid?.startsWith('https://medium.com/p/')) return item.guid.split('/p/')[1] ?? '';
  const match = (item.link ?? '').match(/-([0-9a-f]{10,})/);
  return match?.[1] ?? '';
}

async function mediumFeed(): Promise<MediumItem[]> {
  const cached = (() => {
    try {
      const raw = localStorage.getItem(mediumKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { at: number; items: MediumItem[] };
      if (!parsed?.items || Date.now() - parsed.at > CACHE_TTL) return null;
      return parsed.items;
    } catch {
      return null;
    }
  })();
  if (cached) return cached;

  let items: MediumItem[] = [];
  try {
    const feed = 'https://medium.com/feed/@viniciuscarregosa26';
    const data = await getJson<MediumFeed>(
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`,
    );
    items = data.items ?? [];
  } catch {
    items = [];
  }

  if (items.length === 0) {
    // Proxy fora do ar ou com rate limit: usa o snapshot gerado por
    // `node scripts/build-medium-snapshot.mjs`.
    const snapshot = await getJson<MediumSnapshot>('/docs/medium.json');
    items = snapshot.items ?? [];
  }

  if (items.length > 0) {
    try {
      localStorage.setItem(mediumKey, JSON.stringify({ at: Date.now(), items }));
    } catch {
      void 0;
    }
  }
  return items;
}

async function fromMedium(guid: string): Promise<string> {
  const items = await mediumFeed();
  const item = items.find((candidate) => mediumId(candidate) === guid);
  if (!item?.content) throw new Error('artigo não encontrado no feed');
  return item.content;
}

// ---------------------------------------------------------------------------
// sanitização
// ---------------------------------------------------------------------------

const ALLOWED_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
  'strong', 'em', 'b', 'i', 'u', 's', 'a', 'img', 'figure', 'figcaption', 'hr', 'br',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'sup', 'sub', 'span', 'div',
]);

const ALLOWED_ATTRS = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'lang']);

const DROP_SELECTORS = [
  'script', 'style', 'iframe', 'form', 'button', 'input', 'noscript',
  '.highlight__panel', '.js-actions-panel', '.ltag__twitter-tweet', '.ltag__link',
  '.article-footer', '.follow-action', '.crayons-btn',
  'img[src*="/_/stat"]',
];

const NOISE = /^\s*(enter|exit) fullscreen mode\s*$/i;

const LANGUAGE_MAP: Record<string, string> = {
  shell: 'bash',
  sh: 'bash',
  js: 'javascript',
  ts: 'typescript',
  jsonc: 'json',
  html: 'html',
  css: 'css',
  py: 'python',
  yml: 'yaml',
};

/** `div.highlight > pre` → `pre` solto, mantendo a linguagem para depois. */
function unwrapHighlights(root: Element): Map<Element, string> {
  const languages = new Map<Element, string>();
  root.querySelectorAll('pre').forEach((pre) => {
    const raw = Array.from(pre.classList).find((name) => name !== 'highlight') ?? '';
    languages.set(pre, LANGUAGE_MAP[raw] ?? raw);
  });
  root.querySelectorAll('div.highlight').forEach((block) => {
    const pre = block.querySelector('pre');
    if (pre) block.replaceWith(pre);
    else block.replaceWith(...Array.from(block.childNodes));
  });
  return languages;
}

/** `enhanceCodeBlocks` reconhece `div.code-title` + `pre` e adiciona o botão
 *  Copiar. Roda depois da limpeza, senão a classe seria removida junto. */
function insertCodeTitles(root: Element, languages: Map<Element, string>): void {
  for (const [pre, language] of languages) {
    if (!pre.isConnected) continue;
    const title = document.createElement('div');
    title.className = 'code-title';
    title.textContent = language || 'bash';
    pre.replaceWith(title, pre);
  }
}

function cleanTree(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    if (NOISE.test(node.textContent ?? '')) node.parentNode?.removeChild(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    node.parentNode?.removeChild(node);
    return;
  }
  const element = node as Element;
  for (const child of Array.from(element.childNodes)) cleanTree(child);

  const tag = element.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tag)) {
    element.replaceWith(...Array.from(element.childNodes));
    return;
  }

  for (const attribute of Array.from(element.attributes)) {
    if (!ALLOWED_ATTRS.has(attribute.name.toLowerCase())) element.removeAttribute(attribute.name);
  }

  if (tag === 'h1' || tag === 'h5' || tag === 'h6') {
    const replacement = document.createElement('h3');
    replacement.append(...Array.from(element.childNodes));
    element.replaceWith(replacement);
    return;
  }

  if (tag === 'a') {
    const href = element.getAttribute('href') ?? '';
    if (href.startsWith('http')) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    } else {
      element.removeAttribute('href');
    }
  }

  if (tag === 'img') {
    element.setAttribute('loading', 'lazy');
    element.setAttribute('decoding', 'async');
    element.setAttribute('referrerpolicy', 'no-referrer');
    if (!element.getAttribute('alt')) element.setAttribute('alt', '');
  }
}

function paragraphText(element: Element): string {
  let text = '';
  element.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === 'BR') {
      text += '\n';
    } else {
      text += node.textContent ?? '';
    }
  });
  return text
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line) => line.trim() !== '')
    .join('\n');
}

/** Alguns autores escrevem diagramas ASCII em blocos cercados por ``` e o
 *  dev.to converte isso em `<p>` com `<br>`. Reagrupamos esses parágrafos em um
 *  `<pre>`, que é o que o autor quis, sem alterar o texto. */
function restoreAsciiDiagrams(root: Element): void {
  const BOX = /[│├└┌┐┘┬┴┼▼▲►◄]/;
  root.querySelectorAll('p').forEach((paragraph) => {
    if (paragraph.querySelectorAll('br').length < 2) return;
    const text = paragraphText(paragraph);
    if (!BOX.test(text)) return;

    // O parágrafo anterior às vezes é a "legenda" com a cerca ``` e o título.
    const previous = paragraph.previousElementSibling;
    let caption = '';
    if (previous && previous.tagName === 'P') {
      const previousText = paragraphText(previous);
      if (/^\s*```|^text\b/i.test(previousText)) {
        caption = previousText;
        previous.remove();
      }
    }

    const lines = `${caption}\n${text}`
      .split('\n')
      .filter((line) => line.trim() !== '' && !/^\s*```/.test(line));
    if (lines.length < 3) return;

    const title = document.createElement('div');
    title.className = 'code-title';
    title.textContent = 'diagrama';
    const pre = document.createElement('pre');
    pre.textContent = lines.join('\n');
    paragraph.replaceWith(title, pre);
  });
}

/** HTML do artigo → HTML seguro, no vocabulário visual da documentação. */
export function sanitizeArticle(html: string): string {
  const parsed = new DOMParser().parseFromString(`<div id="concept-root">${html}</div>`, 'text/html');
  const root = parsed.getElementById('concept-root');
  if (!root) return '';

  DROP_SELECTORS.forEach((selector) => {
    root.querySelectorAll(selector).forEach((element) => element.remove());
  });
  // Pixels de rastreamento e imagens inválidas: algumas fontes não têm imagem
  // real, só um 1x1 de analytics. Fora do HTML e sem requisição ao terceiro.
  root.querySelectorAll('img').forEach((image) => {
    const src = image.getAttribute('src') ?? '';
    const width = Number(image.getAttribute('width'));
    const height = Number(image.getAttribute('height'));
    if (!src || /pixel|analytics|doubleclick|googletag/i.test(src) || width === 1 || height === 1) {
      image.remove();
    }
  });
  const languages = unwrapHighlights(root);
  for (const child of Array.from(root.childNodes)) cleanTree(child);
  insertCodeTitles(root, languages);
  restoreAsciiDiagrams(root);

  return root.innerHTML;
}

/** Imagens do Medium/dev.to vêm por hotlink; se a CDN falhar, some a figura e
 *  o texto/código continuam legíveis, como se a imagem não existisse. */
export function attachImageFallbacks(scope: ParentNode): void {
  scope.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
    if (image.dataset.fallbackReady === 'true') return;
    image.dataset.fallbackReady = 'true';
    image.addEventListener('error', () => {
      const figure = image.closest('figure');
      if (figure && figure.querySelectorAll('img').length <= 1) {
        figure.remove();
      } else {
        image.remove();
      }
    });
    if (image.complete && image.naturalWidth === 0) {
      image.dispatchEvent(new Event('error'));
    }
  });
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export function conceptByline(concept: ConceptMeta): string {
  const rows = concept.sources
    .map((source) => {
      const { author } = source;
      const original = source.kind === 'devto'
        ? `https://dev.to/${source.user}/${source.slug}`
        : `https://medium.com/@viniciuscarregosa26`;
      return `
        <li>
          <a class="concept-author" href="${author.url}" target="_blank" rel="noopener noreferrer">${author.name}</a>
          <span class="concept-author-meta">${author.handle} · ${author.platform} · ${formatConceptDate(source.publishedAt)}</span>
          <a class="concept-original" href="${original}" target="_blank" rel="noopener noreferrer">ler o original ↗</a>
        </li>`;
    })
    .join('');
  return `
    <div class="concept-source">
      <p class="concept-source-title">Conteúdo original · reproduzido com crédito ao autor</p>
      <ul class="concept-source-list">${rows}</ul>
    </div>`;
}

function partLabel(concept: ConceptMeta, index: number): string {
  const source = concept.sources[index];
  const author = source?.author;
  if (!author || concept.sources.length < 2) return '';
  return `<p class="concept-part-label">Parte ${index + 1} de ${concept.sources.length} · por <a href="${author.url}" target="_blank" rel="noopener noreferrer">${author.name}</a> · ${author.platform}</p>`;
}

async function fetchSource(source: ConceptSource): Promise<string> {
  const html = source.kind === 'devto' ? await fromDevto(source) : await fromMedium(source.guid);
  return sanitizeArticle(html);
}

/** Carrega (com cache) o HTML de uma aba. Resolve uma única vez por id. */
export function loadConcept(id: string): Promise<string> {
  const cached = readCache(contentKey(id));
  if (cached) return Promise.resolve(cached);

  const running = inflight.get(id);
  if (running) return running;

  const concept = CONCEPT_BY_ID.get(id);
  if (!concept) return Promise.reject(new Error(`conceito desconhecido: ${id}`));

  const task = (async () => {
    const parts = [];
    for (let index = 0; index < concept.sources.length; index += 1) {
      const html = await fetchSource(concept.sources[index]);
      const label = partLabel(concept, index);
      parts.push(`<div class="concept-part">${label}${html}</div>`);
    }
    const html = parts.join('');
    writeCache(contentKey(id), html);
    return html;
  })().finally(() => {
    inflight.delete(id);
  });

  inflight.set(id, task);
  return task;
}

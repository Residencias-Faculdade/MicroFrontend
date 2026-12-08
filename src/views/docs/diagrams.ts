/**
 * Diagramas de arquitetura em Mermaid.
 *
 * Fonte única: a apresentação, a documentação e o PDF gerado leem daqui.
 * Não há SVG desenhado à mão — todo desenho de arquitetura é código Mermaid
 * editável. O tema (claro/escuro) é aplicado em tempo de renderização.
 */

const DIAGRAMS = {
  // O problema: um artefato para todos os setores.
  acoplamento: `flowchart LR
  D["Um único deploy<br/>para todos os setores"] --> A["Arrecadação"]
  A -.->|"CSS global"| AU["Auditoria"]
  AU -.->|"refatoração cruzada"| T["Tesouro"]`,

  // ADR 001: topologia da plataforma.
  topologia: `flowchart TB
  U["Usuário SEFAZ"] --> P["APIcenter<br/>login, menu, rotas"]
  P -->|"SSO / OIDC"| K["Keycloak"]
  P --> D1["Members"]
  P --> D2["Projetos"]
  P --> D3["Tags"]
  P --> D4["Posts + Lab"]
  P --> D5["Gateway"]
  D1 --> B1[("BFF + storage")]
  D2 --> B2[("BFF + storage")]
  D3 --> B3[("BFF + storage")]
  D4 --> B4[("BFF + storage")]
  D5 --> B5[("BFF + storage")]`,

  // Anatomia: do build ao navegador.
  integracao: `flowchart LR
  B["ng build<br/>artefato estático"] --> N["Nginx<br/>/mfe/members/main.js"]
  N --> R["microfrontends.json<br/>contrato do portal"]
  R --> P["APIcenter<br/>injeta a tag"]
  P --> C["Navegador<br/>Custom Element"]`,

  // Segurança e identidade.
  seguranca: `flowchart LR
  U["Usuário"] --> P["APIcenter"]
  P -->|"Authorization Code + PKCE"| K["Keycloak"]
  K -->|"JWT com papéis"| P
  P -->|"contexto + token"| M["Módulo Angular"]
  M -->|"Bearer token"| B["BFF do domínio"]
  B --> S[("Storage isolado")]`,

  // CI/CD no GitLab.
  pipeline: `flowchart LR
  C["Commit"] --> P1["package<br/>docker build"]
  P1 --> P2["publish<br/>registry"]
  P2 --> P3["verify<br/>smoke Nginx"]
  P3 --> P4["deploy<br/>compose de produção"]`,

  // Operação no cluster.
  kubernetes: `flowchart LR
  P["Painel Gateway"] -->|"GET /v1/..."| A["gateway-api<br/>RBAC de leitura"]
  A --> K["API do Kubernetes"]
  subgraph C["Cluster k3d / k3s"]
    D["6 Deployments<br/>2 réplicas cada"]
    S["readiness + liveness<br/>NodePort"]
  end
  K --> C`,

  // ADR 002: ingestão do Gateway.
  ingestao: `flowchart LR
  W["Agente do Kubernetes<br/>watch de recursos"] -->|"POST /api/gateway/ingest"| B["BFF Gateway"]
  B --> S[("Storage do domínio")]
  P["Painel Gateway"] -->|"GET /api/gateway/hosts"| B`,

  // ADRs 001-003: o que foi rejeitado.
  adr: `flowchart TB
  A1["ADR 001<br/>APIcenter + Web Components + BFF"] -.-> R1["Rejeitado<br/>monolito compartilhado"]
  A2["ADR 002<br/>push do cluster + DTO de 4 campos"] -.-> R2["Rejeitado<br/>polling contínuo"]
  A3["ADR 003<br/>sandbox fora do build"] -.-> R3["Rejeitado<br/>comportamento condicional"]`,
};

export const MERMAID_DIAGRAMS: Record<string, string> = DIAGRAMS;

type DiagramId = keyof typeof DIAGRAMS;

type MermaidPresetMeta = { title: string; summary: string };

const PRESET_META: Record<DiagramId, MermaidPresetMeta> = {
  acoplamento: {
    title: 'Um deploy para todos',
    summary: 'O problema: um artefato compartilhado entre setores.',
  },
  topologia: {
    title: 'Topologia da plataforma',
    summary: 'APIcenter + cinco domínios, cada um com BFF e storage.',
  },
  integracao: {
    title: 'Anatomia do micro frontend',
    summary: 'Do ng build ao Custom Element no navegador.',
  },
  seguranca: {
    title: 'Segurança e identidade',
    summary: 'PKCE, JWT com papéis e token no BFF.',
  },
  pipeline: {
    title: 'Pipeline de CI/CD',
    summary: 'Quatro estágios, com smoke do Nginx no verify.',
  },
  kubernetes: {
    title: 'Operação no cluster',
    summary: 'Seis deployments, readiness/liveness e NodePort.',
  },
  ingestao: {
    title: 'Ingestão do Gateway',
    summary: 'Watch do cluster por DTO de quatro campos.',
  },
  adr: {
    title: 'Decisões rejeitadas',
    summary: 'As alternativas descartadas nos ADRs 001 a 003.',
  },
};

const PRESET_ORDER: DiagramId[] = [
  'acoplamento',
  'topologia',
  'integracao',
  'seguranca',
  'pipeline',
  'kubernetes',
  'ingestao',
  'adr',
];

export type MermaidPreset = { id: string; title: string; summary: string };

export const MERMAID_PRESETS: MermaidPreset[] = PRESET_ORDER.map((id) => ({
  id,
  title: PRESET_META[id].title,
  summary: PRESET_META[id].summary,
}));

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

type ThemeVars = Record<string, string>;

const DARK_VARS: ThemeVars = {
  background: '#0B1118',
  primaryColor: '#0E2233',
  primaryBorderColor: '#2E6FA3',
  primaryTextColor: '#E6EDF3',
  secondaryColor: '#1351B4',
  tertiaryColor: '#0B1F33',
  lineColor: '#5E8FB5',
  textColor: '#DCE8F5',
  nodeBorder: '#2E6FA3',
  clusterBkg: '#0B1F33',
  clusterBorder: '#1F3A4D',
  edgeLabelBackground: '#0B1118',
  fontFamily: 'Inter, system-ui, sans-serif',
};

const LIGHT_VARS: ThemeVars = {
  background: '#ffffff',
  primaryColor: '#EAF2FD',
  primaryBorderColor: '#1351B4',
  primaryTextColor: '#0B1F33',
  secondaryColor: '#DCE9FA',
  tertiaryColor: '#F4F8FE',
  lineColor: '#3B6FA0',
  textColor: '#17263A',
  nodeBorder: '#1351B4',
  clusterBkg: '#F7FAFE',
  clusterBorder: '#C9D8EA',
  edgeLabelBackground: '#ffffff',
  fontFamily: 'Inter, system-ui, sans-serif',
};

const DIAGRAM_CONFIG = {
  startOnLoad: false,
  theme: 'base' as const,
  securityLevel: 'strict' as const,
  flowchart: { htmlLabels: false, curve: 'basis' as const, padding: 14, nodeSpacing: 34, rankSpacing: 46 },
  sequence: { useMaxWidth: true },
};

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, code: string) => Promise<{ svg: string }>;
};

let mermaidPromise: Promise<MermaidApi> | null = null;

function loadMermaid(): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => (mod.default ?? mod) as unknown as MermaidApi);
  }
  return mermaidPromise;
}

let renderSeq = 0;

/** Renderiza todos os diagramas de um escopo. É seguro chamar de novo: cada
 *  nó guarda a assinatura do que já foi desenhado. */
export async function renderMermaidDiagrams(
  scope: ParentNode,
  options: { dark: boolean },
): Promise<void> {
  const nodes = Array.from(scope.querySelectorAll<HTMLElement>('[data-mermaid]'));
  if (nodes.length === 0) return;
  const mermaid = await loadMermaid();

  for (const node of nodes) {
    const id = node.dataset.mermaid ?? '';
    const code = MERMAID_DIAGRAMS[id];
    if (!code) continue;
    const signature = `${id}:${options.dark ? 'dark' : 'light'}`;
    if (node.dataset.rendered === signature) continue;
    const hostDark = node.dataset.mermaidTone === 'dark';
    const dark = node.dataset.mermaidTone ? hostDark : options.dark;
    try {
      mermaid.initialize({ ...DIAGRAM_CONFIG, themeVariables: dark ? DARK_VARS : LIGHT_VARS });
      renderSeq += 1;
      const { svg } = await mermaid.render(`mermaid-${id}-${renderSeq}`, code);
      node.innerHTML = svg;
      node.dataset.rendered = `${id}:${dark ? 'dark' : 'light'}`;
    } catch (error) {
      node.innerHTML = '';
      node.dataset.rendered = '';
      const message = error instanceof Error ? error.message : 'falha desconhecida';
      const fallback = document.createElement('p');
      fallback.className = 'mermaid-error';
      fallback.textContent = `Não foi possível desenhar este diagrama (${message}). O código Mermaid está disponível abaixo.`;
      node.replaceChildren(fallback);
    }
  }
}

/** Renderiza um diagrama isolado e devolve o SVG (tema claro/escuro). */
export async function renderMermaidSvg(id: string, dark: boolean): Promise<string> {
  const code = MERMAID_DIAGRAMS[id];
  if (!code) return '';
  try {
    const mermaid = await loadMermaid();
    mermaid.initialize({ ...DIAGRAM_CONFIG, themeVariables: dark ? DARK_VARS : LIGHT_VARS });
    renderSeq += 1;
    const { svg } = await mermaid.render(`svg-once-${id}-${renderSeq}`, code);
    return svg;
  } catch {
    return '';
  }
}

/** Bloco de arquitetura: desenho + legenda + código Mermaid copiável. */
export function mermaidFigure(id: string, caption: string, dark = false): string {
  const code = MERMAID_DIAGRAMS[id] ?? '';
  if (!code) return '';
  return `
    <figure class="mermaid-figure">
      <div class="mermaid-canvas" data-mermaid="${id}"${dark ? ' data-mermaid-tone="dark"' : ''}></div>
      <figcaption>${escapeHtml(caption)}</figcaption>
      <details class="mermaid-source">
        <summary>Código Mermaid</summary>
        <div class="mermaid-source-body">
          <pre><code>${escapeHtml(code)}</code></pre>
          <button type="button" class="mermaid-copy" data-copy-mermaid="${id}">Copiar</button>
        </div>
      </details>
    </figure>`;
}

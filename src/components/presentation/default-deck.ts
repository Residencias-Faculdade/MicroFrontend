import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';
import type { SlideCard } from '@/components/presentation/editor-capture';

const TOTAL = 13;
const BASE = '/assets/pdf/apicenter';
const VERSION = '2026-12-09-3';

const SHEET_W = 1440;
const SHEET_H = 900;

const CARD_TITLE = 'Arquitetura do sistema';
const CARD_HINT = 'Clique para visualizar';
const CARD_COLOR = '#003680';

type CardPlacement = { size?: number; x: number; y: number };

type Architecture = {
  diagram: string;
  title: string;
  code: string;
  card: CardPlacement;
};

const ARCHITECTURES: Record<number, Architecture> = {
  5: {
    diagram: 'visao-geral',
    title: 'Topologia da plataforma',
    code: `flowchart TB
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
    card: { size: 320, x: 59.3, y: 56.5 },
  },
  7: {
    diagram: 'arquitetura-modulos',
    title: 'Arquitetura dos módulos',
    code: `flowchart TB
  subgraph M["Members"]
    direction LR
    M1["member-manager"] --> M2["BFF"] --> M3[("Storage")]
  end
  subgraph P["Projetos"]
    direction LR
    P1["mfe-project-list"] --> P2["BFF"] --> P3[("Storage")]
  end
  subgraph T["Tags"]
    direction LR
    T1["mfe-crud-tags"] --> T2["BFF"] --> T3[("Storage")]
  end
  subgraph L["Posts + Lab"]
    direction LR
    L1["posts-crud"] --> L2["BFF"] --> L3[("Storage")]
  end
  subgraph G["Gateway"]
    direction LR
    G1["apicenter-gateway-list"] --> G2["BFF"] --> G3[("Storage")]
  end
  M ~~~ P ~~~ T ~~~ L ~~~ G`,
    card: { x: 73.8, y: 60.5 },
  },
  8: {
    diagram: 'microfrontend-build',
    title: 'Build e carregamento do microfrontend',
    code: `flowchart LR
  B["ng build<br/>artefato estático"] --> N["Nginx<br/>/mfe/members/main.js"]
  N --> R["microfrontends.json<br/>contrato do portal"]
  R --> P["APIcenter<br/>injeta a tag"]
  P --> C["Navegador<br/>Custom Element"]`,
    card: { size: 280, x: 66.9, y: 50.2 },
  },
  9: {
    diagram: 'sso-token',
    title: 'SSO e propagação de token',
    code: `flowchart LR
  U["Usuário"] --> P["APIcenter"]
  P -->|"Authorization Code + PKCE"| K["Keycloak"]
  K -->|"JWT com papéis"| P
  P -->|"contexto + token"| M["Módulo Angular"]
  M -->|"Bearer token"| B["BFF do domínio"]
  B --> S[("Storage isolado")]`,
    card: { x: 67.8, y: 59.2 },
  },
  10: {
    diagram: 'pipeline-deploy',
    title: 'Pipeline e deploy',
    code: `flowchart TB
  subgraph CI["Pipeline no GitLab"]
    direction LR
    C["Commit"] --> P1["package<br/>docker build"] --> P2["publish<br/>registry"] --> P3["verify<br/>smoke Nginx"] --> P4["deploy<br/>compose de produção"]
  end
  subgraph K["Cluster k3d / k3s (prova técnica)"]
    direction LR
    A["Painel Gateway"] --> B["gateway-api<br/>RBAC de leitura"] --> D["6 Deployments<br/>2 réplicas cada"]
  end`,
    card: { x: 67.4, y: 60.1 },
  },
};

function cardSpot(card: CardPlacement): NonNullable<PaperCurlItem['canvasSpot']> {
  const side = card.size ?? 520;
  const width = (side / SHEET_W) * 100;
  const height = (side / SHEET_H) * 100;
  return { left: card.x - width / 2, top: card.y - height / 2, width, height };
}

function architectureItem(number: string, arch: Architecture): Pick<PaperCurlItem, 'diagrams' | 'canvasSpot' | 'cover' | 'draft'> {
  const cover: SlideCard = {
    enabled: true,
    title: CARD_TITLE,
    hint: CARD_HINT,
    color: CARD_COLOR,
    size: arch.card.size,
    x: arch.card.x,
    y: arch.card.y,
  };
  return {
    diagrams: [{ src: `/assets/pdf/${arch.diagram}.svg?v=${VERSION}`, title: arch.title }],
    canvasSpot: cardSpot(arch.card),
    cover,
    draft: {
      title: '',
      subtitle: '',
      blocks: [
        {
          id: `bg-${number}`,
          kind: 'background',
          src: `${BASE}-${number}.jpg?v=${VERSION}`,
          dim: 0,
        },
        { id: `mm-${number}`, kind: 'mermaid', code: arch.code, svg: '', card: cover },
      ],
    },
  };
}

export const DEFAULT_DECK: PaperCurlItem[] = Array.from({ length: TOTAL }, (_, offset) => {
  const page = offset + 1;
  const number = String(page).padStart(2, '0');
  const arch = ARCHITECTURES[page];
  return {
    id: `pdf-apicenter-${number}`,
    src: `${BASE}-${number}.jpg?v=${VERSION}`,
    fit: 'cover',
    title: page === 5 ? 'Visão Geral da Solução' : 'APIcenter',
    caption: `PDF · página ${page} de ${TOTAL}`,
    alt: `APIcenter — página ${page}`,
    ...(arch ? architectureItem(number, arch) : null),
  };
});

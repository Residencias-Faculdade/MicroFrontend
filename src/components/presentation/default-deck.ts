import type { PaperCurlItem } from '@/components/ui/paper-curl-carousel';

// Slides do PDF institucional convertidos em imagens (public/assets/pdf), para
// o deck abrir pronto, sem depender do pdf.js nem de importar o arquivo.
const TOTAL = 13;
const BASE = '/assets/pdf/apicenter';
// Muda quando as imagens são regeradas, para o navegador não servir a antiga.
const VERSION = '2026-12-09-2';

// Slide 5: a página do PDF traz um retângulo tracejado reservado para a
// arquitetura. A imagem apicenter-05.jpg já tem o cartão desenhado no lugar, e
// este rascunho mantém o bloco Mermaid editável (o fundo aponta para a página
// limpa, sem o cartão, para reeditar não duplicar).
const TOPOLOGIA = `flowchart TB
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
  D5 --> B5[("BFF + storage")]`;

const VISAO_GERAL: Pick<PaperCurlItem, 'diagrams' | 'canvasSpot' | 'draft'> = {
  // O quadro abre o SVG vetorial, que continua nítido no zoom.
  diagrams: [{ src: `/assets/pdf/visao-geral.svg?v=${VERSION}`, title: 'Topologia da plataforma' }],
  // Onde o cartão está na folha de 1440x900 (o mesmo retângulo tracejado da página).
  canvasSpot: { left: 47.82, top: 36.99, width: 24.31, height: 38.89 },
  draft: {
    title: '',
    subtitle: '',
    blocks: [
      {
        id: 'bg-visao-geral',
        kind: 'background',
        src: `/assets/pdf/visao-geral-base.jpg?v=${VERSION}`,
        dim: 0,
      },
      {
        id: 'mm-topologia',
        kind: 'mermaid',
        code: TOPOLOGIA,
        svg: '',
        card: {
          enabled: true,
          title: 'Arquitetura do sistema',
          hint: 'Clique para visualizar',
          color: '#003680',
          size: 350,
          x: 59.97,
          y: 56.44,
        },
      },
    ],
  },
};

export const DEFAULT_DECK: PaperCurlItem[] = Array.from({ length: TOTAL }, (_, offset) => {
  const page = offset + 1;
  const number = String(page).padStart(2, '0');
  return {
    id: `pdf-apicenter-${number}`,
    src: `${BASE}-${number}.jpg?v=${VERSION}`,
    fit: 'cover',
    title: page === 5 ? 'Visão Geral da Solução' : 'APIcenter',
    caption: `PDF · página ${page} de ${TOTAL}`,
    alt: `APIcenter — página ${page}`,
    ...(page === 5 ? VISAO_GERAL : null),
  };
});

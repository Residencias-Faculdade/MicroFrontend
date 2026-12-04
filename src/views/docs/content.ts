export type DocSection = {
  id: string;
  group: string;
  title: string;
  lead?: string;
  html: string;
};

export type Slide = {
  kicker: string;
  title: string;
  lead?: string;
  tone?: 'title';
  html: string;
};

const ICON_INFO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`;
const ICON_OK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>`;
const ICON_WARN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;


function callout(tipo: 'info' | 'ok' | 'warn', titulo: string, texto: string): string {
  const icone = tipo === 'ok' ? ICON_OK : tipo === 'warn' ? ICON_WARN : ICON_INFO;
  return `<div class="callout ${tipo}">${icone}<p><strong>${titulo}</strong>${texto}</p></div>`;
}

function svgTopologia(): string {
  const dominio = (fx: number, rotulo: string, tag: string, sub: string) => {
    const cx = fx + 225;
    return `
      <g>
        <rect x="${fx}" y="190" width="450" height="330" rx="14" class="dg-frame"/>
        <text x="${fx + 18}" y="213" class="dg-frame-label">${rotulo}</text>
        <rect x="${fx + 24}" y="228" width="402" height="60" rx="10" class="dg-node"/>
        <text x="${fx + 42}" y="252" class="dg-title">Web Component</text>
        <text x="${fx + 42}" y="271" class="dg-sub">${tag}</text>
        <path d="M${cx} 288 V326" class="dg-edge" marker-end="url(#dg1-arrow)"/>
        <text x="${cx + 10}" y="311" class="dg-label">GET /api do domínio</text>
        <rect x="${fx + 24}" y="326" width="402" height="64" rx="10" class="dg-node accent"/>
        <text x="${fx + 42}" y="351" class="dg-title">Mini-backend do domínio</text>
        <text x="${fx + 42}" y="370" class="dg-sub">${sub}</text>
        <path d="M${cx} 390 V434" class="dg-edge" marker-end="url(#dg1-arrow)"/>
        <text x="${cx + 10}" y="415" class="dg-label">persiste DTO</text>
        <ellipse cx="${cx}" cy="438" rx="76" ry="8" fill="#eaf1fb" stroke="#c6d9f6"/>
        <path d="M${cx - 76} 438 V488 A76 8 0 0 0 ${cx + 76} 488 V438" fill="#fbfdff" stroke="#c6d9f6"/>
        <ellipse cx="${cx}" cy="438" rx="76" ry="8" fill="none" stroke="#c6d9f6"/>
        <text x="${cx}" y="468" text-anchor="middle" class="dg-title" font-size="11">Storage isolado</text>
        <text x="${cx}" y="484" text-anchor="middle" class="dg-sub">${tag.includes('gateway') ? 'estado do cluster k3s' : 'json-server do squad'}</text>
      </g>`;
  };

  return `
  <figure class="diagram">
    <figcaption>Topologia da plataforma · ADR 001</figcaption>
    <svg viewBox="0 0 940 540" role="img" aria-label="Diagrama de topologia: usuário, Nginx, App Shell e Keycloak no centro, com domínios isolados contendo Web Component, mini-backend e storage próprio.">
      <defs>
        <marker id="dg1-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#8ba6c6"/></marker>
        <marker id="dg1-arrow-strong" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#1351b4"/></marker>
        <marker id="dg1-arrow-start" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#8ba6c6"/></marker>
      </defs>

      <rect x="20" y="16" width="900" height="140" rx="16" class="dg-frame"/>
      <text x="38" y="39" class="dg-frame-label">Plataforma central</text>

      <rect x="44" y="56" width="116" height="52" rx="26" class="dg-node"/>
      <text x="102" y="79" text-anchor="middle" class="dg-title">Usuário</text>
      <text x="102" y="95" text-anchor="middle" class="dg-sub">sessão única</text>

      <path d="M160 82 H208" class="dg-edge" marker-end="url(#dg1-arrow)"/>
      <text x="184" y="73" text-anchor="middle" class="dg-label">HTTPS</text>

      <rect x="210" y="52" width="200" height="60" rx="10" class="dg-node"/>
      <text x="228" y="77" class="dg-title">Nginx</text>
      <text x="228" y="95" class="dg-sub">estáticos · proxy /mfe · /api</text>

      <path d="M410 82 H460" class="dg-edge" marker-end="url(#dg1-arrow)"/>
      <text x="435" y="73" text-anchor="middle" class="dg-label">estático</text>

      <rect x="462" y="52" width="200" height="60" rx="10" class="dg-node dark"/>
      <text x="480" y="77" class="dg-title light">App Shell</text>
      <text x="480" y="95" class="dg-sub light">menu · rotas · sessão</text>

      <path d="M662 82 H712" class="dg-edge" marker-end="url(#dg1-arrow)" marker-start="url(#dg1-arrow-start)"/>
      <text x="687" y="73" text-anchor="middle" class="dg-label">SSO</text>

      <rect x="714" y="52" width="190" height="60" rx="10" class="dg-node accent"/>
      <text x="732" y="77" class="dg-title">Keycloak</text>
      <text x="732" y="95" class="dg-sub">OIDC · PKCE S256</text>

      <path d="M562 112 V172 H245 V226" class="dg-edge strong" marker-end="url(#dg1-arrow-strong)"/>
      <text x="392" y="165" text-anchor="middle" class="dg-label accent">injeta tag + contexto</text>
      <path d="M562 112 V164 H760 V226" class="dg-edge strong" marker-end="url(#dg1-arrow-strong)"/>
      <text x="682" y="157" text-anchor="middle" class="dg-label accent">injeta tag + contexto</text>

      ${dominio(20, 'Domínio isolado · squad gateway', 'apicenter-gateway-list', 'DTO enxuto · cache de 3 s')}
      ${dominio(470, 'Domínio isolado · squad web component', 'mfe-project-list', 'DTO próprio do domínio')}

      <text x="470" y="535" text-anchor="middle" class="dg-sub">Cada domínio tem deploy, pipeline e storage próprios — sem escrita cruzada e sem transação distribuída.</text>
    </svg>
    <div class="diagram-legend">
      <span><i></i> entrega estática / chamada HTTP</span>
      <span><i class="dashed"></i> fronteira de domínio</span>
      <span><i class="fill"></i> componente com storage isolado</span>
    </div>
  </figure>`;
}

function svgIngestao(): string {
  return `
  <figure class="diagram">
    <figcaption>Fluxo de ingestão e consulta · ADR 002</figcaption>
    <svg viewBox="0 0 940 560" role="img" aria-label="Diagrama de sequência: o cluster envia POST para o backend do gateway, que persiste o DTO; o usuário abre o painel, o Web Component consulta GET /api/gateway/hosts e renderiza a saúde.">
      <defs>
        <marker id="dg2-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#8ba6c6"/></marker>
        <marker id="dg2-arrow-strong" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#1351b4"/></marker>
      </defs>

      <rect x="45" y="14" width="150" height="46" rx="10" class="dg-seq"/>
      <text x="120" y="34" text-anchor="middle" class="dg-title">Cluster K8s</text>
      <text x="120" y="49" text-anchor="middle" class="dg-sub">watch de recursos</text>

      <rect x="255" y="14" width="190" height="46" rx="10" class="dg-seq active"/>
      <text x="350" y="34" text-anchor="middle" class="dg-title">Backend do Gateway</text>
      <text x="350" y="49" text-anchor="middle" class="dg-sub">squad gateway · BFF</text>

      <rect x="515" y="14" width="190" height="46" rx="10" class="dg-seq"/>
      <text x="610" y="34" text-anchor="middle" class="dg-title">Web Component</text>
      <text x="610" y="49" text-anchor="middle" class="dg-sub">painel de gateways</text>

      <rect x="745" y="14" width="170" height="46" rx="10" class="dg-seq"/>
      <text x="830" y="34" text-anchor="middle" class="dg-title">Usuário</text>
      <text x="830" y="49" text-anchor="middle" class="dg-sub">API Center</text>

      <line x1="120" y1="60" x2="120" y2="540" class="dg-lifeline"/>
      <line x1="350" y1="60" x2="350" y2="540" class="dg-lifeline"/>
      <line x1="610" y1="60" x2="610" y2="540" class="dg-lifeline"/>
      <line x1="830" y1="60" x2="830" y2="540" class="dg-lifeline"/>

      <rect x="40" y="88" width="860" height="140" rx="14" class="dg-frame"/>
      <text x="58" y="110" class="dg-frame-label">Ingestão assíncrona · push do cluster</text>

      <path d="M120 150 H332" class="dg-edge" marker-end="url(#dg2-arrow)"/>
      <text x="226" y="142" text-anchor="middle" class="dg-label">1 · POST /api/gateway/ingest</text>

      <rect x="342" y="142" width="14" height="72" rx="4" class="dg-activation"/>
      <rect x="366" y="158" width="300" height="46" rx="9" class="dg-node accent"/>
      <text x="380" y="177" class="dg-title" font-size="10.5">Atualiza a persistência local</text>
      <text x="380" y="192" class="dg-sub">DTO enxuto · 4 atributos</text>

      <rect x="40" y="250" width="860" height="280" rx="14" class="dg-frame"/>
      <text x="58" y="272" class="dg-frame-label">Consulta síncrona do painel</text>

      <path d="M830 312 H626" class="dg-edge" marker-end="url(#dg2-arrow)"/>
      <text x="728" y="304" text-anchor="middle" class="dg-label">2 · abre a aba de monitoramento</text>

      <rect x="602" y="304" width="16" height="160" rx="4" class="dg-activation"/>
      <rect x="342" y="344" width="16" height="92" rx="4" class="dg-activation"/>

      <path d="M602 352 H366" class="dg-edge" marker-end="url(#dg2-arrow)"/>
      <text x="484" y="344" text-anchor="middle" class="dg-label">3 · GET /api/gateway/hosts</text>

      <path d="M366 400 H602" class="dg-edge dashed" marker-end="url(#dg2-arrow)"/>
      <text x="484" y="392" text-anchor="middle" class="dg-label">4 · JSON · nome, host, endpoints, status</text>

      <path d="M618 452 H830" class="dg-edge dashed" marker-end="url(#dg2-arrow)"/>
      <text x="724" y="444" text-anchor="middle" class="dg-label">5 · renderiza a saúde na UI</text>
    </svg>
    <div class="diagram-legend">
      <span><i></i> mensagem síncrona (HTTP)</span>
      <span><i class="dashed"></i> resposta / atualização de tela</span>
      <span><i class="fill"></i> período de ativação do participante</span>
    </div>
  </figure>`;
}

function svgPipeline(): string {
  return `
  <figure class="diagram">
    <figcaption>Do sandbox ao bundle puro · ADR 003</figcaption>
    <svg viewBox="0 0 940 300" role="img" aria-label="Diagrama de fluxo: ambiente local com index.html e Custom Element, esteira de build que descarta a sandbox, e produção com App Shell e Custom Element.">
      <defs>
        <marker id="dg3-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#8ba6c6"/></marker>
        <marker id="dg3-arrow-strong" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#1351b4"/></marker>
      </defs>

      <rect x="20" y="20" width="280" height="240" rx="14" class="dg-frame"/>
      <text x="38" y="43" class="dg-frame-label">Ambiente local do squad</text>
      <rect x="42" y="66" width="236" height="58" rx="10" class="dg-node"/>
      <text x="58" y="90" class="dg-title">index.html local</text>
      <text x="58" y="107" class="dg-sub">mock de login e menu</text>
      <path d="M160 124 V164" class="dg-edge" marker-end="url(#dg3-arrow)"/>
      <text x="170" y="150" class="dg-label">sandbox</text>
      <rect x="42" y="164" width="236" height="58" rx="10" class="dg-node accent"/>
      <text x="58" y="188" class="dg-title">Custom Element</text>
      <text x="58" y="205" class="dg-sub">roda fora do portal</text>

      <rect x="340" y="20" width="250" height="240" rx="14" class="dg-frame"/>
      <text x="358" y="43" class="dg-frame-label">Esteira CI/CD</text>
      <rect x="362" y="110" width="206" height="64" rx="10" class="dg-node dark"/>
      <text x="380" y="136" class="dg-title light">Build</text>
      <text x="380" y="154" class="dg-sub light">descarta a sandbox</text>

      <rect x="630" y="20" width="290" height="240" rx="14" class="dg-frame"/>
      <text x="648" y="43" class="dg-frame-label">Servidor estático produtivo</text>
      <rect x="652" y="56" width="246" height="54" rx="10" class="dg-node"/>
      <text x="668" y="79" class="dg-title">App Shell real</text>
      <text x="668" y="96" class="dg-sub">login e menu oficiais</text>
      <path d="M775 110 V136" class="dg-edge" marker-end="url(#dg3-arrow)"/>
      <text x="785" y="128" class="dg-label">injeta tag</text>
      <rect x="652" y="136" width="246" height="58" rx="10" class="dg-node accent"/>
      <text x="668" y="160" class="dg-title">Custom Element</text>
      <text x="668" y="177" class="dg-sub">bundle puro em produção</text>

      <path d="M300 150 H338" class="dg-edge strong" marker-end="url(#dg3-arrow-strong)"/>
      <text x="319" y="141" text-anchor="middle" class="dg-label accent">commit</text>
      <path d="M590 150 H628" class="dg-edge strong" marker-end="url(#dg3-arrow-strong)"/>
      <text x="609" y="141" text-anchor="middle" class="dg-label accent">publica</text>
    </svg>
    <div class="diagram-legend">
      <span><i></i> artefato publicado</span>
      <span><i class="fill"></i> sandbox descartado no build</span>
      <span>o mesmo componente, dois ambientes</span>
    </div>
  </figure>`;
}

const HERO = `
  <div class="docs-hero">
    <p class="docs-eyebrow">Documentação técnica · v1.0 · SEFAZ-SE</p>
    <h1>Arquitetura do API Center.</h1>
    <p class="docs-lead">
      Uma plataforma que cresce por adição, não por acoplamento: App Shell centralizado,
      Web Components padronizados e backends de domínio isolados. O desenho sustenta seis novos
      squads por semestre, salas separadas de Frontend, Backend e Fullstack e implantação
      independente por módulo — sem transações distribuídas e sem monolito compartilhado.
    </p>
    <div class="docs-badges">
      <span class="docs-pill accent"><span class="dot"></span>ADR 001–003 aceitos</span>
      <span class="docs-pill">5 módulos em operação</span>
      <span class="docs-pill">Contract-First · OpenAPI</span>
      <span class="docs-pill">Kubernetes local</span>
    </div>
    <div class="docs-actions">
      <button type="button" class="doc-btn primary" data-doc-action="slides">
        Iniciar apresentação
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </button>
      <button type="button" class="doc-btn" data-doc-action="goto" data-target="topologia">Ver topologia</button>
      <button type="button" class="doc-btn" data-doc-action="goto" data-target="adr-001">Ler ADR 001</button>
    </div>
    <div class="dx-hero-stats">
      <div><strong>5</strong><span>módulos com deploy próprio</span></div>
      <div><strong>3</strong><span>decisões arquiteturais registradas</span></div>
      <div><strong>13</strong><span>slides prontos para apresentar</span></div>
    </div>
  </div>`;


export const DOC_SECTIONS: DocSection[] = [
  {
    id: 'visao-geral',
    group: 'Começando',
    title: 'Visão geral',
    lead: 'O que é o API Center, qual problema ele resolve e quais princípios guiam a plataforma.',
    html: `
      <p>
        O <strong>API Center</strong> é uma plataforma centralizadora composta por módulos funcionais
        independentes, como monitoramento de gateways, catálogo de tags, gestão de membros e projetos.
        Ela nasceu em um ambiente de residência tecnológica no qual <strong>seis novos squads por semestre</strong>
        assumem frentes distintas, com turmas separadas por especialidade: Frontend, Backend e Fullstack.
      </p>
      <p>
        O desenho evita dois extremos. De um lado, o monolito compartilhado: barato de operar, mas com
        um único pipeline e um único banco para todos os squads, onde o erro de um grupo derruba a
        entrega de todos. Do outro, microsserviços distribuídos puros: autonomia real, porém com custo
        de orquestração, consistência eventual e o padrão SAGA para operações que antes eram
        transacionais.
      </p>
      <div class="doc-grid cols-3">
        <div class="doc-card emphasis">
          <h3>App Shell único</h3>
          <p>Login, sessão, menu e rotas vivem em um só lugar. O módulo não reimplementa a casca.</p>
        </div>
        <div class="doc-card emphasis">
          <h3>Domínios verticais</h3>
          <p>Cada squad entrega seu Web Component, seu BFF e seu storage. Falhas ficam contidas no módulo.</p>
        </div>
        <div class="doc-card emphasis">
          <h3>Contrato primeiro</h3>
          <p>OpenAPI e mocks permitem que Frontend e Backend avancem em paralelo, sem espera cruzada.</p>
        </div>
      </div>
      <h3>Decisão em uma frase</h3>
      <div class="doc-quote">
        App Shell centralizado para identidade e navegação; domínios verticais isolados para
        responsabilidade, dados e implantação.
        <cite>ADR 001 · Topologia Arquitetural da Plataforma</cite>
      </div>
      ${callout(
        'info',
        'O que esta documentação cobre',
        'As três decisões arquiteturais (ADR 001, 002 e 003), o fluxo de execução da plataforma, os módulos que já existem, as regras de isolamento, a operação local com Docker e k3s e as lacunas entre a decisão registrada e o estado atual da implementação.',
      )}
    `,
  },
  {
    id: 'contexto',
    group: 'Começando',
    title: 'Problema e contexto',
    lead: 'Por que nem o monolito nem o microsserviço puro atendem ao modelo de residência.',
    html: `
      <p>
        O crescimento é previsível: a cada semestre entram novos squads, e as salas são divididas por
        especialidade. Isso impõe três restrições simultâneas: <strong>times paralelos no mesmo produto</strong>,
        <strong>baixa carga cognitiva para quem está aprendendo</strong> e <strong>integração semestral previsível</strong>.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Critério</th><th>Azul/Verde puro<br>microsserviços + SAGA</th><th>Vermelha pura<br>mini-monolito camaleão</th><th>Híbrida escolhida<br>App Shell + BFF isolado</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Complexidade DevOps</strong></td><td>Altíssima: orquestração e mensageria</td><td>Média no servidor, complexa no roteamento de autenticação</td><td>Baixa: servidor estático no Front e rotas isoladas no Back</td></tr>
            <tr><td><strong>Carga cognitiva</strong></td><td>Alta: perda de ACID e necessidade de SAGA</td><td>Altíssima: codificar dois modos de execução</td><td>Mínima: foco no Web Component e no DTO enxuto</td></tr>
            <tr><td><strong>Consistência e dados</strong></td><td>Consistência eventual, sem rollback automático</td><td>Forte por domínio, inviável para salas separadas</td><td>Forte por domínio, com Bounded Context</td></tr>
            <tr><td><strong>Aderência às salas</strong></td><td>Boa em camadas, arriscada na integração semestral</td><td>Inviável para Front e Back puros</td><td>Total via Contract-First (OpenAPI e mocks)</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Por que as alternativas foram rejeitadas</h3>
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Monolito compartilhado</h3>
          <p>Um único repositório e banco para todos os squads. O acoplamento no pipeline e nos dados faz com que qualquer regressão tenha alcance sistêmico.</p>
        </div>
        <div class="doc-card">
          <h3>Mini-monolito camaleão</h3>
          <p>Cada módulo teria login e menu próprios fora do portal e os esconderia quando aberto dentro dele. O artefato de produção carregaria dois comportamentos e duas formas de autenticar.</p>
        </div>
      </div>
      ${callout(
        'warn',
        'O custo que evitamos',
        'Transações distribuídas exigem SAGA, compensações e consistência eventual. Para um ecossistema de ensino com integração semestral, esse custo não se paga: os domínios não escrevem uns nos outros, então cada backend mantém transações locais simples.',
      )}
    `,
  },
  {
    id: 'topologia',
    group: 'Arquitetura',
    title: 'Topologia da plataforma',
    lead: 'Uma casca estática no centro, módulos verticais nas pontas e um único ponto de identidade.',
    html: `
      <p>
        O App Shell é servido como aplicação estática pelo Nginx. Ele é o único responsável por
        autenticação, sessão, menu global e roteamento. Cada módulo é entregue como um
        <strong>Custom Element</strong> que o shell instancia no DOM, e cada domínio possui seu próprio
        backend de leitura e escrita.
      </p>
      ${svgTopologia()}
      <h3>As quatro fronteiras</h3>
      <ul class="rule-list">
        <li><strong>Identidade:</strong> só o App Shell conversa com o provedor de identidade. O módulo recebe contexto e token prontos.</li>
        <li><strong>Navegação:</strong> só o App Shell define menu, rotas e layout global. O módulo não desenha a casca.</li>
        <li><strong>Dados:</strong> cada domínio tem seu storage. É proibido compartilhar tabelas entre squads.</li>
        <li><strong>Deploy:</strong> cada módulo tem seu repositório, seu pipeline e sua versão. O portal não é reconstruído a cada entrega.</li>
      </ul>
      <h3>Rede e DOM são camadas diferentes</h3>
      <p>
        O Nginx entrega o arquivo <code>.js</code> do módulo como estático. Depois que o navegador
        registra o Custom Element, o App Shell não precisa pedir o arquivo novamente: ele apenas injeta
        a tag e passa o contexto. Essa distinção evita confundir “quem serve o código” com “quem
        orquestra a tela”.
      </p>
      ${callout(
        'info',
        'Consequência aceita',
        'Se o servidor estático do portal cair, o usuário não abre os módulos mesmo com os BFFs no ar. É o trade-off explícito do ADR 001, mitigado com CDN, cache agressivo de assets e disponibilidade do host estático.',
      )}
    `,
  },
  {
    id: 'fluxo',
    group: 'Arquitetura',
    title: 'Fluxo de execução',
    lead: 'Do login à renderização de um domínio, sem acoplamento entre as equipes.',
    html: `
      <div class="timeline">
        <div class="timeline-item"><span class="timeline-num">1</span><div><strong>Autenticação central</strong><p>O usuário entra pelo App Shell. O provedor de identidade devolve um token com papéis e dados de sessão.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">2</span><div><strong>Resolução do menu</strong><p>O shell cruza o papel do usuário com as seções permitidas e monta a navegação. O módulo não decide o que o usuário pode acessar.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">3</span><div><strong>Carregamento do bundle</strong><p>Ao abrir um módulo, o navegador baixa o <code>.js</code> do Custom Element servido pelo Nginx ou pelo host estático do módulo.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">4</span><div><strong>Injeção de tag e contexto</strong><p>O shell cria o elemento no DOM e injeta propriedades de sessão, projeto e rota. A partir daqui, o componente é dono da sua tela.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">5</span><div><strong>Chamada ao BFF do domínio</strong><p>O componente envia HTTP com o token para o seu backend. Cada BFF valida, aplica as regras do domínio e responde com um DTO próprio.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">6</span><div><strong>Persistência isolada</strong><p>O BFF grava apenas no seu storage. Não há escrita cruzada nem transação distribuída: cada operação é local e ACID dentro do domínio.</p></div></div>
      </div>
      <h3>Fluxo do Gateway, pelo ADR 002</h3>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Etapa</th><th>Quem executa</th><th>Contrato</th></tr></thead>
          <tbody>
            <tr><td>Observar mudanças reais no cluster</td><td>Agente nativo do Kubernetes</td><td>watch de recursos</td></tr>
            <tr><td>Notificar o domínio</td><td>Agente → BFF do Gateway</td><td><code>POST /api/gateway/ingest</code></td></tr>
            <tr><td>Atualizar o DTO enxuto</td><td>BFF do Gateway</td><td>nome, host, endpoints, status</td></tr>
            <tr><td>Consultar o painel</td><td>Web Component → BFF</td><td><code>GET /api/gateway/hosts</code></td></tr>
          </tbody>
        </table>
      </div>
      ${callout(
        'warn',
        'Estado atual',
        'A implementação local do Gateway ainda lê o estado do cluster sob demanda, com cache de 3 segundos, em vez de receber push do agente. A decisão registrada continua sendo ingestão passiva; a convergência está detalhada na seção de conformidade.',
      )}
    `,
  },
  {
    id: 'modulos',
    group: 'Arquitetura',
    title: 'Módulos e contratos',
    lead: 'O que já está em operação e como cada domínio se conecta ao shell.',
    html: `
      <p>
        Os cinco módulos abaixo são Custom Elements registrados no shell e carregados por um registry
        de micro frontends. Cada um tem seu próprio bundle e seu próprio backend.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Domínio</th><th>Custom Element</th><th>Backend local</th><th>Persistência</th></tr></thead>
          <tbody>
            <tr><td><strong>Members</strong></td><td class="tag-cell"><span class="tag">member-manager</span></td><td><code>:3002/members</code></td><td>json-server isolado</td></tr>
            <tr><td><strong>Projects</strong></td><td class="tag-cell"><span class="tag">mfe-project-list</span></td><td><code>:1080/projetos</code></td><td>json-server isolado</td></tr>
            <tr><td><strong>Tags</strong></td><td class="tag-cell"><span class="tag">mfe-crud-tags</span></td><td><code>:1083/tags</code></td><td>json-server isolado</td></tr>
            <tr><td><strong>Gateway</strong></td><td class="tag-cell"><span class="tag">apicenter-gateway-list</span></td><td><code>:4000/v1/*</code></td><td>estado do cluster k3s</td></tr>
            <tr><td><strong>Posts + Lab</strong></td><td class="tag-cell"><span class="tag">posts-crud</span></td><td><code>/posts</code></td><td>estado local do módulo</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Contratos do Gateway</h3>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Rota</th><th>Uso</th><th>Resposta</th></tr></thead>
          <tbody>
            <tr><td><code>GET /v1/gateways?page=0&amp;size=8&amp;tag=</code></td><td>Listagem paginada do painel</td><td><code>content</code>, <code>totalElements</code>, <code>totalPages</code>, <code>first</code>, <code>last</code></td></tr>
            <tr><td><code>GET /v1/gateways/status</code></td><td>Leitura leve de saúde</td><td><code>atualizadoEm</code>, <code>modo</code>, <code>itens[]</code></td></tr>
            <tr><td><code>GET /v1/k8s/overview</code></td><td>Visão de réplicas e pods</td><td><code>desiredReplicas</code>, <code>readyReplicas</code>, <code>restarts</code>, <code>pods[]</code></td></tr>
            <tr><td><code>GET /v1/backends</code></td><td>Backends associados aos gateways</td><td>DTO paginado com <code>baseUrl</code> e status</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Contract-First na prática</h3>
      <p>
        O contrato é o ponto de encontro das salas. O time de Backend publica a especificação e o BFF;
        o time de Frontend consome o mesmo contrato com dados simulados. O DTO é desenhado para a tela
        do domínio, não para reutilizar a entidade inteira de outro sistema. É isso que permite que
        Front e Back trabalhem em paralelo sem bloquear um ao outro.
      </p>
      ${callout(
        'info',
        'Regra de contrato',
        'O módulo nunca importa o modelo interno de outro domínio. Se precisa de um dado, consome uma rota pública ou navega pelo shell. Banco de outro squad não é contrato.',
      )}
    `,
  },
  {
    id: 'dados',
    group: 'Arquitetura',
    title: 'Dados e integração',
    lead: 'Bounded Context, storage isolado e ausência de SAGA por construção.',
    html: `
      <p>
        Como cada domínio é dono do seu fluxo de escrita, não existe operação que atravesse dois
        bancos. Isso preserva as garantias locais de ACID e elimina a necessidade de coordenar
        rollbacks distribuídos. A integração entre domínios acontece por <strong>rota no shell</strong> ou
        por <strong>chamada explícita a uma API pública</strong>, nunca por acesso direto ao banco do vizinho.
      </p>
      <div class="doc-grid cols-3">
        <div class="doc-card">
          <h3>Um dono por dado</h3>
          <p>Cada entidade tem um único domínio responsável pela escrita e pelo ciclo de vida.</p>
        </div>
        <div class="doc-card">
          <h3>Leitura sob contrato</h3>
          <p>Outros módulos leem por API e recebem apenas o DTO necessário para a sua tela.</p>
        </div>
        <div class="doc-card">
          <h3>Sem consistência eventual</h3>
          <p>Não há coreografia de eventos para fechar transações entre domínios. Cada operação termina no seu BFF.</p>
        </div>
      </div>
      <h3>O DTO enxuto do Gateway</h3>
      <p>
        O módulo de monitoramento de Backend possui cerca de vinte atributos. O Gateway não reutiliza
        essa entidade: ele mantém um contexto delimitado com apenas quatro informações.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Atributo</th><th>Por que existe</th></tr></thead>
          <tbody>
            <tr><td><strong>nome</strong></td><td>Identifica o gateway para o usuário e para o roteamento.</td></tr>
            <tr><td><strong>host</strong></td><td>Endereço lógico do serviço monitorado.</td></tr>
            <tr><td><strong>endpoints</strong></td><td>Lista de APIs expostas pelo gateway.</td></tr>
            <tr><td><strong>status</strong></td><td>Distingue timeout no gateway de queda do backend subjacente.</td></tr>
          </tbody>
        </table>
      </div>
      ${callout(
        'ok',
        'Desacoplamento real',
        'Mudanças nos vinte atributos do domínio de Backend não quebram o contrato do Gateway. O DTO é uma fronteira, não uma cópia.',
      )}
      <h3>Rascunhos e estado de interface</h3>
      <p>
        Rascunhos de formulário e preferências de filtro ficam no <code>localStorage</code> do navegador.
        Eles são estado de interface, não dado de domínio: nunca substituem a persistência do BFF e
        não são compartilhados entre squads.
      </p>
    `,
  },
  {
    id: 'seguranca',
    group: 'Arquitetura',
    title: 'Segurança e identidade',
    lead: 'Um único login, um token com contexto e nenhuma tela de autenticação dentro dos módulos.',
    html: `
      <p>
        A autenticação é centralizada no App Shell com Keycloak, usando Authorization Code Flow com
        PKCE S256. O token carrega identidade, papéis e metadados de seção. O módulo recebe o contexto
        pronto e apenas apresenta a interface permitida; ele não implementa login, recuperação de
        senha ou menu global.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Camada</th><th>Responsabilidade</th></tr></thead>
          <tbody>
            <tr><td><strong>App Shell</strong></td><td>Inicia o fluxo OIDC, renova o token, aplica RBAC de navegação e injeta o contexto nos módulos.</td></tr>
            <tr><td><strong>Keycloak</strong></td><td>Autentica, emite JWT e mantém os papéis <code>admin</code> e <code>user</code>.</td></tr>
            <tr><td><strong>Web Component</strong></td><td>Lê o contexto recebido, chama o BFF com o token e renderiza apenas o seu domínio.</td></tr>
            <tr><td><strong>BFF</strong></td><td>Valida o token, aplica autorização do domínio e persiste no storage isolado.</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Regras de conformidade</h3>
      <ul class="rule-list">
        <li>Nenhum módulo publica tela de login, recuperação de senha ou menu lateral global.</li>
        <li>Credenciais e sessão são obtidas exclusivamente do App Shell, por propriedades, atributos ou eventos.</li>
        <li>Chamadas entre módulos usam contratos explícitos; acesso direto ao banco de outro squad é proibido.</li>
        <li>Segredos de backend não vão para o bundle do navegador; o BFF é a fronteira de confiança.</li>
      </ul>
      ${callout(
        'warn',
        'Modo demonstração',
        'A publicação na Vercel roda em modo front-only, com sessão em localStorage e dados simulados no navegador. Isso serve para demonstrar a experiência, não como modelo de segurança de produção. Em produção, o fluxo OIDC e os BFFs são obrigatórios.',
      )}
    `,
  },
  {
    id: 'adr-001',
    group: 'Decisões',
    title: 'ADR 001 · Topologia arquitetural',
    lead: 'App Shell centralizado com Web Components e Backends de Domínio Isolado.',
    html: `
      <div class="adr-head">
        <span class="adr-number">ADR 001</span>
        <span class="tag green">Aceito</span>
        <span class="tag">2026-11-18</span>
        <span class="tag">v1.0</span>
      </div>
      <p>
        Define a decomposição, a hospedagem e a integração dos módulos da plataforma. A decisão
        substitui as hipóteses de monolito centralizado e de mini-monolitos camaleão por uma
        arquitetura híbrida.
      </p>
      <h3>Decisão</h3>
      <div class="doc-quote">
        Usar uma Arquitetura Híbrida de Plataforma: Application Shell centralizado, Web Components
        para o Frontend e Backends de Domínio Isolado (BFF) para o Backend. Rejeitar o comportamento
        duplo condicional — aplicação autônoma versus módulo — em tempo de execução.
      </div>
      <div class="adr-meta">
        <div><small>Frontend</small><strong>Web Component por domínio</strong></div>
        <div><small>Backend</small><strong>BFF com storage próprio</strong></div>
        <div><small>Plataforma</small><strong>App Shell estático</strong></div>
      </div>
      <h3>Consequências positivas</h3>
      <ul>
        <li>Servidor estático na carga inicial, com baixo desgaste computacional.</li>
        <li>Repositórios e implantações independentes, com suporte a Canary Deployment.</li>
        <li>Frontend e Backend trabalhando em paralelo por contrato e mocks.</li>
        <li>Sem SAGA e sem telas de login duplicadas nos módulos.</li>
      </ul>
      <h3>Consequências negativas</h3>
      <ul>
        <li>Se o host estático do portal cair, os módulos ficam inacessíveis mesmo com os BFFs no ar.</li>
        <li>É necessário disciplinar contratos e versões para que a autonomia não vire integração frágil.</li>
      </ul>
      <h3>Conformidade exigida</h3>
      <ul class="rule-list deny">
        <li>Proibido incluir login, gestão de senha ou menu lateral global no pacote de produção do módulo.</li>
        <li>Proibido compartilhar tabelas de banco entre squads.</li>
        <li>Integração apenas por rota no App Shell ou contrato de API explícito.</li>
        <li>Homologação de backend crítico deve preservar a versão estável durante o deploy canário.</li>
      </ul>
    `,
  },
  {
    id: 'adr-002',
    group: 'Decisões',
    title: 'ADR 002 · Ingestão do Gateway',
    lead: 'Eventos em vez de polling e um DTO de quatro atributos em vez da entidade inteira.',
    html: `
      <div class="adr-head">
        <span class="adr-number">ADR 002</span>
        <span class="tag green">Aceito</span>
        <span class="tag">2026-11-18</span>
        <span class="tag">v1.0</span>
      </div>
      <p>
        O módulo Gateway monitora gateways de API: se estão ativos e quais rotas expõem. O legado
        Cidadão não tinha webhooks e obrigava polling contínuo. Além disso, havia a tentação de
        reutilizar a entidade de aproximadamente vinte atributos do monitoramento de Backend.
      </p>
      <h3>Decisão</h3>
      <div class="doc-quote">
        Ingestão passiva orientada a eventos, com o agente do Kubernetes enviando
        <code>POST /api/gateway/ingest</code> apenas quando há mudança real, combinada com um DTO
        enxuto de quatro atributos.
      </div>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Regra</th><th>Implementação</th></tr></thead>
          <tbody>
            <tr><td><strong>Sem polling</strong></td><td>O backend expõe um receptor HTTP; o agente do cluster observa eventos e notifica sob mudança.</td></tr>
            <tr><td><strong>Bounded Context</strong></td><td>O contrato expõe somente nome, host, endpoints e status. Métricas internas de Backend ficam fora.</td></tr>
            <tr><td><strong>Consulta síncrona</strong></td><td>O painel chama <code>GET /api/gateway/hosts</code> e recebe o DTO já persistido.</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Fluxo aprovado</h3>
      ${svgIngestao()}
      <div class="timeline">
        <div class="timeline-item"><span class="timeline-num">1</span><div><strong>Kubernetes observa</strong><p>Um agente nativo acompanha os recursos do cluster e detecta mudança real de estado.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">2</span><div><strong>Push para o BFF</strong><p><code>POST /api/gateway/ingest</code> leva o DTO atualizado ao backend do domínio.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">3</span><div><strong>Persistência local</strong><p>O BFF atualiza seu storage isolado, sem consultar o domínio de Backend.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">4</span><div><strong>Leitura do painel</strong><p>O Web Component chama <code>GET /api/gateway/hosts</code> e renderiza nome, host, endpoints e status.</p></div></div>
      </div>
      ${callout(
        'warn',
        'Dependência externa',
        'A decisão depende de a infraestrutura conseguir disparar notificações ativas. Se o cluster não puder emitir o evento, o domínio precisa de um plano de contingência explícito.',
      )}
      ${callout(
        'info',
        'O que existe hoje',
        'O mock local e a PoC com k3s consultam a API do Kubernetes com cache de três segundos e expõem rotas próprias. É uma leitura agregada para demonstração, não a ingestão por push descrita acima.',
      )}
    `,
  },
  {
    id: 'adr-003',
    group: 'Decisões',
    title: 'ADR 003 · Empacotamento dos Web Components',
    lead: 'Sandbox local para desenvolver, bundle puro para produzir.',
    html: `
      <div class="adr-head">
        <span class="adr-number">ADR 003</span>
        <span class="tag green">Aceito</span>
        <span class="tag">2026-11-18</span>
        <span class="tag">v1.0</span>
      </div>
      <p>
        O módulo precisa rodar sozinho durante o desenvolvimento e, ao mesmo tempo, integrar-se ao
        portal em produção sem carregar login, cabeçalho ou menu próprios. A hipótese de detectar
        “quem chamou” e mudar o comportamento em tempo de execução foi rejeitada.
      </p>
      <h3>Decisão</h3>
      <div class="doc-quote">
        Usar Custom Elements da W3C e um ambiente de sandbox local descartado no build. O artefato de
        produção contém exclusivamente o Custom Element.
      </div>
      ${svgPipeline()}
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Desenvolvimento</h3>
          <p>O repositório inclui um <code>index.html</code> local que simula o shell e injeta propriedades falsas, como um JWT de teste. O squad roda e testa o componente fora do API Center.</p>
        </div>
        <div class="doc-card">
          <h3>Produção</h3>
          <p>O empacotador descarta o sandbox e publica apenas o bundle JS do Custom Element. Sem bibliotecas de autenticação ou layout duplicadas.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Conformidade</th><th>Regra</th></tr></thead>
          <tbody>
            <tr><td>Prefixo</td><td>Todo micro frontend deve usar o prefixo <code>apicenter-*</code> para evitar colisão no DOM.</td></tr>
            <tr><td>Credenciais</td><td>O componente lê o contexto apenas por atributos, propriedades ou eventos repassados pelo shell.</td></tr>
            <tr><td>Build</td><td>Arquivos de sandbox e mock não entram no artefato publicado.</td></tr>
            <tr><td>Escopo de falha</td><td>Uma falha de interface afeta apenas o pacote daquele componente.</td></tr>
          </tbody>
        </table>
      </div>
      ${callout(
        'ok',
        'Ganho principal',
        'Pacotes menores e independência de desenvolvimento sem criar um protocolo de adaptação comportamental dentro do artefato de produção.',
      )}
      ${callout(
        'warn',
        'Custo de disciplina',
        'Se o contrato de propriedades do shell mudar, o sandbox local precisa acompanhar. É um custo de manutenção, não de runtime.',
      )}
    `,
  },
  {
    id: 'conformidade',
    group: 'Decisões',
    title: 'ADR × implementação',
    lead: 'O que já está aderente, o que é decisão de produção e onde a PoC ainda diverge.',
    html: `
      <p>
        A documentação descreve a arquitetura decidida e o que está em execução. Esta seção explicita
        a diferença entre os dois para que a apresentação não venda como pronto algo que ainda é
        protótipo.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Ponto</th><th>ADR</th><th>Estado atual</th><th>Situação</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>Topologia</strong></td>
              <td>App Shell + BFFs isolados</td>
              <td>Shell, Web Components e APIs separadas por domínio</td>
              <td><span class="tag green">Aderente</span></td>
            </tr>
            <tr>
              <td><strong>Identidade</strong></td>
              <td>SSO central, sem login no módulo</td>
              <td>Keycloak no shell; módulos recebem contexto</td>
              <td><span class="tag green">Aderente</span></td>
            </tr>
            <tr>
              <td><strong>Dados</strong></td>
              <td>Storage isolado, sem tabela compartilhada</td>
              <td>Um json-server ou estado próprio por domínio</td>
              <td><span class="tag green">Aderente na PoC</span></td>
            </tr>
            <tr>
              <td><strong>Ingestão do Gateway</strong></td>
              <td>Push do agente K8s para <code>/api/gateway/ingest</code></td>
              <td>Leitura da API do cluster com cache de 3 s</td>
              <td><span class="tag amber">Convergência pendente</span></td>
            </tr>
            <tr>
              <td><strong>DTO do Gateway</strong></td>
              <td>4 atributos públicos</td>
              <td>Contrato rico com status, latência, réplicas e pods</td>
              <td><span class="tag amber">PoC expõe mais que o alvo</span></td>
            </tr>
            <tr>
              <td><strong>Prefixo dos elementos</strong></td>
              <td><code>apicenter-*</code></td>
              <td><code>member-manager</code>, <code>mfe-*</code>, <code>posts-crud</code></td>
              <td><span class="tag red">Não aderente</span></td>
            </tr>
            <tr>
              <td><strong>Entrada única / proxy</strong></td>
              <td>Chamadas por <code>/api/&lt;domínio&gt;</code></td>
              <td>Módulos apontam para <code>localhost:3002</code>, <code>:1080</code>, <code>:1083</code> e <code>:4000</code></td>
              <td><span class="tag red">Não aderente no Front</span></td>
            </tr>
            <tr>
              <td><strong>Sandbox e bundle puro</strong></td>
              <td>Sandbox descartado; só Custom Element</td>
              <td>Alguns módulos também inicializam app completo e fluxo de autenticação</td>
              <td><span class="tag amber">Parcial</span></td>
            </tr>
            <tr>
              <td><strong>Modo cloud</strong></td>
              <td>BFF e OIDC</td>
              <td>Front-only com localStorage para demonstração</td>
              <td><span class="tag amber">Demonstração</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3>Plano de convergência</h3>
      <ul>
        <li>Padronizar os nomes dos Custom Elements com o prefixo <code>apicenter-*</code> e manter aliases temporários durante a migração.</li>
        <li>Trocar URLs absolutas por caminhos relativos <code>/api/&lt;domínio&gt;</code>, usando o proxy do Nginx como única entrada.</li>
        <li>Implementar o receptor <code>POST /api/gateway/ingest</code> e um agente de observação no cluster, aposentando a leitura sob demanda.</li>
        <li>Separar o contrato público do painel (quatro atributos e saúde) dos dados operacionais internos usados na PoC.</li>
        <li>Retirar inicialização de autenticação e qualquer casca de aplicação do bundle de produção dos módulos.</li>
      </ul>
      ${callout(
        'info',
        'Como ler esta seção',
        'As lacunas não invalidam a arquitetura: elas mostram o caminho entre a decisão registrada e a implementação. Para a banca, é mais forte declarar o estágio real e o plano do que esconder a diferença.',
      )}
    `,
  },
  {
    id: 'operacao',
    group: 'Operação',
    title: 'Ambiente local',
    lead: 'Docker Compose para a plataforma e k3d para o plano de controle dos gateways.',
    html: `
      <p>
        O ambiente local sobe todos os serviços com Docker Compose. O shell é servido por Nginx, que
        também faz proxy dos módulos e das APIs. O Keycloak roda com o realm <code>atividadengx</code>.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Serviço</th><th>Porta</th><th>Papel</th></tr></thead>
          <tbody>
            <tr><td>Shell</td><td><code>3000</code></td><td>App Shell, login e orquestração dos módulos</td></tr>
            <tr><td>Members / Projects / Tags / Posts</td><td><code>4201–4204</code></td><td>Interfaces isoladas dos módulos</td></tr>
            <tr><td>Gateway UI</td><td><code>4205</code></td><td>Painel paginado com status e botão de teste</td></tr>
            <tr><td>APIs de domínio</td><td><code>3002 / 1080 / 1083</code></td><td>json-server isolado por domínio</td></tr>
            <tr><td>Gateway API</td><td><code>4000</code></td><td>Agregador local ou endpoint do cluster</td></tr>
            <tr><td>Keycloak</td><td><code>8080</code></td><td>Provedor OIDC e console administrativo</td></tr>
            <tr><td>Gateways no k3s</td><td><code>30081–30086</code></td><td>Services NodePort de cada gateway</td></tr>
          </tbody>
        </table>
      </div>
      <div class="code-title">docker-compose.yml</div>
      <pre><code>cd MicroFrontend
docker compose up --build -d</code></pre>
      <h3>Kubernetes local com k3d</h3>
      <p>
        O cluster é criado com k3d (k3s em container). Cada gateway é um Deployment com duas réplicas e
        um Service NodePort. A API agregadora roda dentro do cluster com ServiceAccount e RBAC de
        leitura, traduzindo o estado real de <code>deployments</code> e <code>pods</code>.
      </p>
      <div class="code-title">apicenter-gateway/k8s</div>
      <pre><code>./k8s/up.sh
kubectl -n apicenter get deploy,pods
curl -s http://localhost:4000/v1/gateways/status</code></pre>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Estado no cluster</th><th>Status exibido</th></tr></thead>
          <tbody>
            <tr><td><code>spec.replicas = 0</code></td><td>INATIVO</td></tr>
            <tr><td><code>readyReplicas = replicas</code></td><td>UP</td></tr>
            <tr><td><code>readyReplicas = 0</code></td><td>DOWN</td></tr>
            <tr><td><code>0 &lt; readyReplicas &lt; replicas</code></td><td>DEGRADED</td></tr>
          </tbody>
        </table>
      </div>
      ${callout(
        'info',
        'Devcontainer',
        'O workspace tem um devcontainer com Node 22, Docker outside-of-docker, k3d, kubectl e jq. O k3s não roda dentro do container: o k3d usa o Docker do host, mantendo portas e memória leves.',
      )}
    `,
  },
  {
    id: 'escala',
    group: 'Operação',
    title: 'Implantação e escala',
    lead: 'Por que o desenho suporta um ambiente grande sem perder governança.',
    html: `
      <p>
        A pergunta central para um ambiente como o da SEFAZ não é “quantos módulos cabem”, mas
        “qual é o raio de impacto de uma mudança”. A topologia híbrida responde a isso em cinco
        dimensões.
      </p>
      <div class="doc-grid cols-2">
        <div class="doc-card emphasis">
          <h3>Raio de impacto controlado</h3>
          <p>Um módulo com defeito cai sozinho. O shell continua servindo os demais e o pipeline de um squad não bloqueia os outros.</p>
        </div>
        <div class="doc-card emphasis">
          <h3>Times em paralelo</h3>
          <p>Seis squads por semestre trabalhando em repositórios distintos. O contrato OpenAPI é a interface de coordenação, não uma reunião semanal.</p>
        </div>
        <div class="doc-card emphasis">
          <h3>Governança por decisão</h3>
          <p>ADR registra contexto, escolha, consequência e conformidade. A regra vale para todos os squads, inclusive os futuros.</p>
        </div>
        <div class="doc-card emphasis">
          <h3>Segurança central</h3>
          <p>SSO, papéis e sessão em um único ponto. O módulo não manipula credenciais e não expõe segredo no bundle.</p>
        </div>
      </div>
      <h3>Escala operacional</h3>
      <ul>
        <li><strong>Front:</strong> arquivos estáticos, cacheáveis e distribuíveis por CDN; baixíssimo custo por acesso.</li>
        <li><strong>Back:</strong> cada BFF escala de forma independente, conforme o domínio exigir.</li>
        <li><strong>Entrega:</strong> Canary Deployment por módulo, preservando a versão estável durante a homologação.</li>
        <li><strong>Observabilidade:</strong> health, réplicas e reinícios já são lidos do cluster; o próximo passo é padronizar métricas e traces por domínio.</li>
      </ul>
      <h3>Trade-offs e mitigações</h3>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Risco</th><th>Mitigação</th></tr></thead>
          <tbody>
            <tr><td>Shell estático como ponto único</td><td>CDN, múltiplas zonas, cache agressivo de assets e monitoração de disponibilidade.</td></tr>
            <tr><td>Deriva de contrato entre squads</td><td>Especificação versionada, testes de contrato no CI e mocks gerados a partir do OpenAPI.</td></tr>
            <tr><td>Muitos módulos sem padrão</td><td>Conformidade de prefixo, DTO, sandbox descartado e revisão arquitetural por ADR.</td></tr>
            <tr><td>Complexidade de operação do cluster</td><td>RBAC mínimo, cache de leitura, manifests versionados e scripts de subida e derrubada.</td></tr>
          </tbody>
        </table>
      </div>
      ${callout(
        'ok',
        'A mensagem para a banca',
        'A arquitetura não foi escolhida por moda: ela reduz o custo de coordenação de seis squads por semestre, preserva transações locais e mantém a identidade sob controle central. O que ainda é PoC está declarado, com plano de convergência.',
      )}
    `,
  },
  {
    id: 'stack',
    group: 'Apêndice',
    title: 'Stack e referências',
    lead: 'Tecnologias em uso e a base bibliográfica das decisões.',
    html: `
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Camada</th><th>Tecnologia</th><th>Papel</th></tr></thead>
          <tbody>
            <tr><td>Shell</td><td>Vite 6 + TypeScript</td><td>App Shell, registry de módulos e roteamento</td></tr>
            <tr><td>Módulos</td><td>Angular Elements</td><td>Custom Elements empacotados por squad</td></tr>
            <tr><td>Identidade</td><td>Keycloak 26.2 · OIDC · PKCE S256</td><td>SSO, JWT e papéis</td></tr>
            <tr><td>APIs locais</td><td>json-server · Node/Express</td><td>BFFs e contratos REST</td></tr>
            <tr><td>Orquestração local</td><td>Docker Compose · Nginx</td><td>Serviços, proxy e arquivos estáticos</td></tr>
            <tr><td>Cluster</td><td>k3d · k3s · kubectl</td><td>Deployments, Services, RBAC e saúde real</td></tr>
            <tr><td>Publicação</td><td>Vercel</td><td>Shell e módulos estáticos em modo demonstração</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Referências</h3>
      <ol>
        <li>EVANS, Eric. <em>Domain-Driven Design</em>. Addison Wesley, 2003.</li>
        <li>FOWLER, Martin. <em>Monolith First</em>. 2015.</li>
        <li>GEERS, Michael. <em>Micro Frontends in Action</em>. Manning, 2020.</li>
        <li>JACKSON, Cam. <em>Micro Frontends</em>. 2019.</li>
        <li>KUNCE, Darius; GOBY, Dominik. <em>Usar ADRs para agilizar decisões técnicas</em>. AWS, 2022.</li>
        <li>MEZZALIRA, Luca. <em>Building Micro-Frontends</em>. O'Reilly, 2021.</li>
        <li>RICHARDS, Mark; FORD, Neal. <em>Fundamentos da arquitetura de software</em>. 2021.</li>
        <li>RICHARDSON, Chris. <em>Microservices Patterns</em>. Manning, 2018.</li>
        <li>SKELTON, Matthew; PAIS, Manuel. <em>Team Topologies</em>. 2019.</li>
        <li>TILKOV, Stefan et al. <em>Self-Contained Systems</em>. INNOQ, 2015.</li>
      </ol>
      <p class="slide-footer-note">Documento de arquitetura · versão 1.0 · emitido em 18/11/2026.</p>
    `,
  },
];

export const HERO_HTML = HERO;

export const SLIDES: Slide[] = [
  {
    tone: 'title',
    kicker: 'API Center · Arquitetura da plataforma',
    title: 'Uma plataforma que cresce por adição, não por acoplamento.',
    lead: 'App Shell centralizado, domínios verticais e contratos explícitos para sustentar seis squads por semestre sem monolito e sem SAGA.',
    html: `
      <div class="docs-badges">
        <span class="docs-pill"><span class="dot"></span>ADR 001–003 aceitos</span>
        <span class="docs-pill">5 módulos em operação</span>
        <span class="docs-pill">Contract-First</span>
        <span class="docs-pill">Kubernetes local</span>
      </div>
      <p class="slide-footer-note">Use as setas para navegar · Esc para voltar à documentação</p>
    `,
  },
  {
    kicker: 'O problema',
    title: 'Seis squads por semestre. Um produto só.',
    lead: 'O crescimento é previsível, mas o modelo tradicional de compartilhar tudo não acompanha esse ritmo.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-stat"><strong>6</strong><span>novos squads a cada semestre</span></div>
        <div class="doc-stat"><strong>3</strong><span>salas: Frontend, Backend e Fullstack</span></div>
        <div class="doc-stat"><strong>6</strong><span>meses para entregar e integrar</span></div>
      </div>
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Monolito compartilhado</h3>
          <p>Um pipeline e um banco para todos. O erro de um squad derruba a entrega dos demais.</p>
        </div>
        <div class="doc-card">
          <h3>Microsserviços puros</h3>
          <p>Autonomia, mas com consistência eventual, SAGA e custo operacional que não se paga aqui.</p>
        </div>
      </div>
      <p><strong>A restrição real:</strong> manter times paralelos, baixa carga cognitiva e integração previsível ao fim do semestre.</p>
    `,
  },
  {
    kicker: 'As opções avaliadas',
    title: 'Três topologias. Uma escolha.',
    html: `
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Critério</th><th>Microsserviços + SAGA</th><th>Mini-monolito camaleão</th><th>Híbrida escolhida</th></tr></thead>
          <tbody>
            <tr><td>DevOps</td><td>Altíssima</td><td>Média no servidor</td><td>Baixa</td></tr>
            <tr><td>Carga cognitiva</td><td>Alta</td><td>Altíssima</td><td>Mínima</td></tr>
            <tr><td>Dados</td><td>Consistência eventual</td><td>Isolado, mas inviável em salas</td><td>Bounded Context</td></tr>
            <tr><td>Salas de Front e Back</td><td>Arriscada</td><td>Inviável</td><td>Contract-First</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout ok">${ICON_OK}<p><strong>Decisão</strong>App Shell estático + Web Components + BFFs isolados. Sem comportamento condicional e sem transação distribuída.</p></div>
    `,
  },
  {
    kicker: 'ADR 001',
    title: 'A plataforma é uma casca. Os domínios são verticais.',
    lead: 'Identidade e navegação no centro; responsabilidade, dados e implantação nas pontas.',
    html: svgTopologia(),
  },
  {
    kicker: 'Fluxo de execução',
    title: 'Do login ao domínio, em seis passos.',
    html: `
      <div class="timeline">
        <div class="timeline-item"><span class="timeline-num">1</span><div><strong>SSO no App Shell</strong><p>O usuário autentica uma única vez; o token carrega papéis e contexto.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">2</span><div><strong>Menu por autorização</strong><p>O shell resolve as seções permitidas e monta a navegação.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">3</span><div><strong>Bundle do módulo</strong><p>O navegador baixa o Custom Element servido como estático.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">4</span><div><strong>Tag + contexto</strong><p>O shell injeta a tag no DOM e passa sessão, projeto e rota.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">5</span><div><strong>HTTP para o BFF</strong><p>O componente chama o backend do seu domínio com o token.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">6</span><div><strong>Storage isolado</strong><p>O BFF grava localmente. Sem escrita cruzada, sem SAGA.</p></div></div>
      </div>
    `,
  },
  {
    kicker: 'Contract-First',
    title: 'A interface entre squads é um contrato, não uma reunião.',
    lead: 'Frontend simula com OpenAPI; Backend implementa o BFF. As duas salas avançam em paralelo.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>1. Especificar</h3><p>O domínio publica rotas, DTOs e códigos de erro em OpenAPI.</p></div>
        <div class="doc-card"><h3>2. Simular</h3><p>O Front consome mocks derivados do contrato e valida a experiência.</p></div>
        <div class="doc-card"><h3>3. Integrar</h3><p>O Back entrega o BFF real sem mudar a forma do contrato acordado.</p></div>
      </div>
      <p>
        O DTO é desenhado para a tela do domínio. O Gateway, por exemplo, não importa a entidade de
        vinte atributos do Backend: ele expõe somente o que o painel precisa.
      </p>
      <div class="callout info">${ICON_INFO}<p><strong>Conformidade</strong>Nenhum módulo importa o modelo interno de outro domínio. Integração é rota pública ou navegação no shell.</p></div>
    `,
  },
  {
    kicker: 'ADR 002',
    title: 'Gateway: evento no lugar de polling, DTO no lugar da entidade.',
    html: `
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Ingestão passiva</h3>
          <p>Um agente no Kubernetes observa mudanças reais e envia <code>POST /api/gateway/ingest</code>. Sem laços de polling.</p>
        </div>
        <div class="doc-card">
          <h3>Quatro atributos</h3>
          <p>nome · host · endpoints · status. O suficiente para diagnosticar gateway e backend subjacente.</p>
        </div>
      </div>
      <div class="timeline">
        <div class="timeline-item"><span class="timeline-num">1</span><div><strong>Cluster observa</strong><p>Mudança real de estado gera o evento.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">2</span><div><strong>BFF recebe e persiste</strong><p>Atualização local no storage do domínio Gateway.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">3</span><div><strong>Painel consulta</strong><p><code>GET /api/gateway/hosts</code> devolve o DTO enxuto.</p></div></div>
      </div>
      <p><strong>Ganho:</strong> zero sobrecarga de polling e mudanças no backend não quebram o contrato do gateway.</p>
    `,
  },
  {
    kicker: 'Estado atual · Gateway',
    title: 'Já provamos o caminho com Kubernetes real.',
    lead: 'A PoC local sobe seis gateways em k3s, lê o estado do cluster e expõe saúde real ao painel.',
    html: `
      <div class="doc-grid cols-4">
        <div class="doc-stat"><strong>6</strong><span>gateways em Deployments</span></div>
        <div class="doc-stat"><strong>2</strong><span>réplicas por gateway</span></div>
        <div class="doc-stat"><strong>3 s</strong><span>cache de leitura do cluster</span></div>
        <div class="doc-stat"><strong>4</strong><span>estados: UP, DEGRADED, DOWN, INATIVO</span></div>
      </div>
      <div class="callout info">${ICON_INFO}<p><strong>O que está em execução</strong>Services NodePort, readiness e liveness probes, RBAC de leitura, auto-cura e botão <em>Testar</em> que prova front → Service → pod.</p></div>
      <div class="callout warn">${ICON_WARN}<p><strong>O que falta para o ADR</strong>Trocar a leitura com cache pelo push do agente para <code>/api/gateway/ingest</code> e separar o DTO público de quatro atributos dos dados operacionais internos.</p></div>
    `,
  },
  {
    kicker: 'ADR 003',
    title: 'Sandbox para desenvolver. Bundle puro para produzir.',
    lead: 'O módulo roda sozinho durante o desenvolvimento, mas não carrega a casca na produção.',
    html: `
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Desenvolvimento</h3>
          <p><code>index.html</code> local simula menu e login, injeta um JWT de teste e permite rodar o componente fora do portal.</p>
        </div>
        <div class="doc-card">
          <h3>Produção</h3>
          <p>O build descarta a sandbox e publica apenas o Custom Element. Sem login, menu ou biblioteca de auth duplicada.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Regra</th><th>Efeito</th></tr></thead>
          <tbody>
            <tr><td>Prefixo <code>apicenter-*</code></td><td>Evita colisão de nomes no DOM</td></tr>
            <tr><td>Contexto via shell</td><td>Credenciais nunca são lidas pelo módulo por conta própria</td></tr>
            <tr><td>Sandbox fora do build</td><td>Pacote menor e sem código morto em produção</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout warn">${ICON_WARN}<p><strong>Lacuna conhecida</strong>Os nomes atuais ainda não seguem <code>apicenter-*</code> em todos os módulos. O plano de convergência está na documentação.</p></div>
    `,
  },
  {
    kicker: 'Dados',
    title: 'Sem tabela compartilhada, sem SAGA.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>Um dono por dado</h3><p>Cada domínio controla escrita e ciclo de vida do seu storage.</p></div>
        <div class="doc-card"><h3>Leitura por contrato</h3><p>Outros módulos recebem apenas o DTO necessário, via API.</p></div>
        <div class="doc-card"><h3>Transação local</h3><p>ACID dentro do domínio elimina compensações distribuídas.</p></div>
      </div>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Domínio</th><th>Storage</th><th>Fronteira</th></tr></thead>
          <tbody>
            <tr><td>Members</td><td>json-server</td><td>API de membros</td></tr>
            <tr><td>Projects</td><td>json-server</td><td>API de projetos</td></tr>
            <tr><td>Tags</td><td>json-server</td><td>API de tags</td></tr>
            <tr><td>Gateway</td><td>estado do cluster</td><td>ingestão e consulta</td></tr>
          </tbody>
        </table>
      </div>
      <p><strong>Integração:</strong> navegação no App Shell ou chamada a uma API pública. Nunca acesso direto ao banco do vizinho.</p>
    `,
  },
  {
    kicker: 'Operação',
    title: 'Docker no dia a dia. k3s para provar o plano de controle.',
    html: `
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Docker Compose</h3>
          <p>Shell, cinco módulos, APIs isoladas e Keycloak. Um comando sobe a plataforma completa.</p>
        </div>
        <div class="doc-card">
          <h3>k3d + k3s</h3>
          <p>Cluster local com Deployments, Services NodePort, RBAC, probes e leitura de saúde real.</p>
        </div>
      </div>
      <div class="code-title">subir e demonstrar</div>
      <pre><code>cd MicroFrontend &amp;&amp; docker compose up --build -d

cd apicenter-gateway
./k8s/up.sh

kubectl -n apicenter scale deployment/gw-cadastro --replicas=0
kubectl -n apicenter get pods</code></pre>
      <p>O painel reflete <strong>INATIVO</strong>, <strong>DOWN</strong> e <strong>DEGRADED</strong> a partir do estado real do cluster, com atualização automática.</p>
    `,
  },
  {
    kicker: 'Escala',
    title: 'Por que isso serve para um ambiente como a SEFAZ.',
    lead: 'O critério não é quantidade de módulos: é previsibilidade de mudança, segurança e custo de coordenação.',
    html: `
      <div class="doc-grid cols-2">
        <div class="doc-card emphasis"><h3>Raio de impacto controlado</h3><p>Um módulo falha sozinho; o portal e os demais seguem disponíveis.</p></div>
        <div class="doc-card emphasis"><h3>Deploy independente</h3><p>Cada squad publica sua versão, com Canary e rollback sem reconstruir o portal.</p></div>
        <div class="doc-card emphasis"><h3>Segurança central</h3><p>SSO, papéis e sessão em um único ponto; nenhum módulo manipula credenciais.</p></div>
        <div class="doc-card emphasis"><h3>Governança explícita</h3><p>ADR registra decisão, consequência e conformidade para todos os squads.</p></div>
      </div>
      <p><strong>Trade-off assumido:</strong> o shell estático é ponto único. Mitigação com CDN, múltiplas zonas, cache de assets e monitoração de disponibilidade.</p>
    `,
  },
  {
    kicker: 'Encerramento',
    title: 'Arquitetura é o que permite o time crescer sem perder o controle.',
    lead: 'App Shell para identidade e navegação. Domínios verticais para responsabilidade, dados e implantação.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>ADR 001</h3><p>Híbrida: casca central e domínios isolados, sem comportamento camaleão.</p></div>
        <div class="doc-card"><h3>ADR 002</h3><p>Push do Kubernetes e DTO de quatro atributos, sem polling.</p></div>
        <div class="doc-card"><h3>ADR 003</h3><p>Sandbox fora do build e Custom Element puro em produção.</p></div>
      </div>
      <p><strong>Transparência:</strong> a PoC já prova k3s, saúde real e isolamento de módulos. As lacunas em relação aos ADRs estão documentadas com plano de convergência.</p>
      <p class="slide-footer-note">API Center · Documento de arquitetura v1.0 · 18/11/2026</p>
    `,
  },
];

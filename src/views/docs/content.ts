import { mermaidFigure } from './diagrams';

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


const INTRO = `
  <header class="docs-intro">
    <p class="docs-breadcrumb">Documentação</p>
    <h1>Arquitetura do API Center</h1>
    <p class="docs-intro-lead">
      Documentação técnica do API Center: APIcenter central, Web Components padronizados e
      backends isolados por domínio. Abaixo estão as decisões registradas, como cada uma foi
      implementada e onde o projeto ainda diverge das ADRs.
    </p>
    <p class="docs-intro-meta">v1.0 · SEFAZ-SE · ADRs 001–003</p>
    <div class="docs-intro-actions">
      <button type="button" data-doc-action="slides">Iniciar apresentação</button>
      <button type="button" data-doc-action="goto" data-target="topologia">Ver topologia</button>
      <button type="button" data-doc-action="goto" data-target="adr-001">Ler ADR 001</button>
    </div>
  </header>`;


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
          <h3>APIcenter único</h3>
          <p>Login, sessão, menu e rotas vivem em um só lugar. O módulo não reimplementa o APIcenter.</p>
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
        APIcenter centralizado para identidade e navegação; domínios verticais isolados para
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
            <tr><th>Critério</th><th>Azul/Verde puro<br>microsserviços + SAGA</th><th>Vermelha pura<br>mini-monolito camaleão</th><th>Híbrida escolhida<br>APIcenter + BFF isolado</th></tr>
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
    lead: 'O APIcenter no centro, módulos verticais nas pontas e um único ponto de identidade.',
    html: `
      <p>
        O APIcenter é servido como aplicação estática pelo Nginx. Ele é o único responsável por
        autenticação, sessão, menu global e roteamento. Cada módulo é entregue como um
        <strong>Custom Element</strong> que o APIcenter instancia no DOM, e cada domínio possui seu próprio
        backend de leitura e escrita.
      </p>
      ${mermaidFigure('topologia', 'Topologia: APIcenter no centro, cinco domínios verticais nas pontas.')}
      <h3>As quatro fronteiras</h3>
      <ul class="rule-list">
        <li><strong>Identidade:</strong> só o APIcenter conversa com o provedor de identidade. O módulo recebe contexto e token prontos.</li>
        <li><strong>Navegação:</strong> só o APIcenter define menu, rotas e layout global. O módulo não desenha o APIcenter.</li>
        <li><strong>Dados:</strong> cada domínio tem seu storage. É proibido compartilhar tabelas entre squads.</li>
        <li><strong>Deploy:</strong> cada módulo tem seu repositório, seu pipeline e sua versão. O portal não é reconstruído a cada entrega.</li>
      </ul>
      <h3>Rede e DOM são camadas diferentes</h3>
      <p>
        O Nginx entrega o arquivo <code>.js</code> do módulo como estático. Depois que o navegador
        registra o Custom Element, o APIcenter não precisa pedir o arquivo novamente: ele apenas injeta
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
        <div class="timeline-item"><span class="timeline-num">1</span><div><strong>Autenticação central</strong><p>O usuário entra pelo APIcenter. O provedor de identidade devolve um token com papéis e dados de sessão.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">2</span><div><strong>Resolução do menu</strong><p>O APIcenter cruza o papel do usuário com as seções permitidas e monta a navegação. O módulo não decide o que o usuário pode acessar.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">3</span><div><strong>Carregamento do bundle</strong><p>Ao abrir um módulo, o navegador baixa o <code>.js</code> do Custom Element servido pelo Nginx ou pelo host estático do módulo.</p></div></div>
        <div class="timeline-item"><span class="timeline-num">4</span><div><strong>Injeção de tag e contexto</strong><p>O APIcenter cria o elemento no DOM e injeta propriedades de sessão, projeto e rota. A partir daqui, o componente é dono da sua tela.</p></div></div>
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
    lead: 'O que já está em operação e como cada domínio se conecta ao APIcenter.',
    html: `
      <p>
        Os cinco módulos abaixo são Custom Elements registrados no APIcenter e carregados por um registry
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
        'O módulo nunca importa o modelo interno de outro domínio. Se precisa de um dado, consome uma rota pública ou navega pelo APIcenter. Banco de outro squad não é contrato.',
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
        rollbacks distribuídos. A integração entre domínios acontece por <strong>rota no APIcenter</strong> ou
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
        A autenticação é centralizada no APIcenter com Keycloak, usando Authorization Code Flow com
        PKCE S256. O token carrega identidade, papéis e metadados de seção. O módulo recebe o contexto
        pronto e apenas apresenta a interface permitida; ele não implementa login, recuperação de
        senha ou menu global.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Camada</th><th>Responsabilidade</th></tr></thead>
          <tbody>
            <tr><td><strong>APIcenter</strong></td><td>Inicia o fluxo OIDC, renova o token, aplica RBAC de navegação e injeta o contexto nos módulos.</td></tr>
            <tr><td><strong>Keycloak</strong></td><td>Autentica, emite JWT e mantém os papéis <code>admin</code> e <code>user</code>.</td></tr>
            <tr><td><strong>Web Component</strong></td><td>Lê o contexto recebido, chama o BFF com o token e renderiza apenas o seu domínio.</td></tr>
            <tr><td><strong>BFF</strong></td><td>Valida o token, aplica autorização do domínio e persiste no storage isolado.</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Regras de conformidade</h3>
      <ul class="rule-list">
        <li>Nenhum módulo publica tela de login, recuperação de senha ou menu lateral global.</li>
        <li>Credenciais e sessão são obtidas exclusivamente do APIcenter, por propriedades, atributos ou eventos.</li>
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
    lead: 'APIcenter centralizado com Web Components e Backends de Domínio Isolado.',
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
        Usar uma Arquitetura Híbrida de Plataforma: APIcenter centralizado, Web Components
        para o Frontend e Backends de Domínio Isolado (BFF) para o Backend. Rejeitar o comportamento
        duplo condicional — aplicação autônoma versus módulo — em tempo de execução.
      </div>
      <div class="adr-meta">
        <div><small>Frontend</small><strong>Web Component por domínio</strong></div>
        <div><small>Backend</small><strong>BFF com storage próprio</strong></div>
        <div><small>Plataforma</small><strong>APIcenter estático</strong></div>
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
        <li>Integração apenas por rota no APIcenter ou contrato de API explícito.</li>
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
      ${mermaidFigure('ingestao', 'Ingestão passiva: o cluster avisa, o BFF persiste, o painel consulta.')}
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
      ${mermaidFigure('pipeline', 'Sandbox fora do build: o artefato publicado é só o Custom Element.')}
      <div class="doc-grid cols-2">
        <div class="doc-card">
          <h3>Desenvolvimento</h3>
          <p>O repositório inclui um <code>index.html</code> local que simula o APIcenter e injeta propriedades falsas, como um JWT de teste. O squad roda e testa o componente fora do API Center.</p>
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
            <tr><td>Credenciais</td><td>O componente lê o contexto apenas por atributos, propriedades ou eventos repassados pelo APIcenter.</td></tr>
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
        'Se o contrato de propriedades do APIcenter mudar, o sandbox local precisa acompanhar. É um custo de manutenção, não de runtime.',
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
              <td>APIcenter + BFFs isolados</td>
              <td>APIcenter, Web Components e APIs separadas por domínio</td>
              <td><span class="tag green">Aderente</span></td>
            </tr>
            <tr>
              <td><strong>Identidade</strong></td>
              <td>SSO central, sem login no módulo</td>
              <td>Keycloak no APIcenter; módulos recebem contexto</td>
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
        <li>Retirar inicialização de autenticação e qualquer parte do APIcenter do bundle de produção dos módulos.</li>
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
        O ambiente local sobe todos os serviços com Docker Compose. O APIcenter é servido por Nginx, que
        também faz proxy dos módulos e das APIs. O Keycloak roda com o realm <code>atividadengx</code>.
      </p>
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Serviço</th><th>Porta</th><th>Papel</th></tr></thead>
          <tbody>
            <tr><td>APIcenter</td><td><code>3000</code></td><td>APIcenter, login e orquestração dos módulos</td></tr>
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
          <p>Um módulo com defeito cai sozinho. O APIcenter continua servindo os demais e o pipeline de um squad não bloqueia os outros.</p>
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
            <tr><td>APIcenter estático como ponto único</td><td>CDN, múltiplas zonas, cache agressivo de assets e monitoração de disponibilidade.</td></tr>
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
            <tr><td>APIcenter</td><td>Vite 6 + TypeScript</td><td>APIcenter, registry de módulos e roteamento</td></tr>
            <tr><td>Módulos</td><td>Angular Elements</td><td>Custom Elements empacotados por squad</td></tr>
            <tr><td>Identidade</td><td>Keycloak 26.2 · OIDC · PKCE S256</td><td>SSO, JWT e papéis</td></tr>
            <tr><td>APIs locais</td><td>json-server · Node/Express</td><td>BFFs e contratos REST</td></tr>
            <tr><td>Orquestração local</td><td>Docker Compose · Nginx</td><td>Serviços, proxy e arquivos estáticos</td></tr>
            <tr><td>Cluster</td><td>k3d · k3s · kubectl</td><td>Deployments, Services, RBAC e saúde real</td></tr>
            <tr><td>Publicação</td><td>Vercel</td><td>APIcenter e módulos estáticos em modo demonstração</td></tr>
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

export const INTRO_HTML = INTRO;

export const SLIDES: Slide[] = [
  {
    tone: 'title',
    kicker: 'Squad 07 · RiseUp 2026.1 · SEFAZ-SE',
    title: 'Arquitetura modular para o novo sistema da SEFAZ-SE',
    lead: 'Cinco micro frontends Angular, um APIcenter de identidade e navegação, e a infraestrutura de containers e cluster que sustenta os setores.',
    html: `
      <div class="docs-badges">
        <span class="docs-pill">ADR 001–003 aceitos</span>
        <span class="docs-pill">5 domínios em operação</span>
        <span class="docs-pill">27 arquivos de teste</span>
        <span class="docs-pill">GitLab CI</span>
        <span class="docs-pill">k3s</span>
      </div>
      <p class="slide-footer-note">Apresentação técnica · 15 minutos · perguntas ao final</p>
    `,
  },
  {
    kicker: 'Quem somos',
    title: 'Um semestre, três frentes, cinco domínios entregues.',
    lead: 'Squad 07 da residência RiseUp, Porto Digital e UNIT com a SEFAZ-SE. Frontend, backend e fullstack trabalhando por contrato.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-stat"><strong>5</strong><span>micro frontends Angular 21</span></div>
        <div class="doc-stat"><strong>27</strong><span>arquivos de teste nos domínios</span></div>
        <div class="doc-stat"><strong>11</strong><span>serviços em containers</span></div>
      </div>
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>Frontend</h3><p>Componentes, formulários, estados de tela e integração com o APIcenter.</p></div>
        <div class="doc-card"><h3>Backend</h3><p>BFFs por domínio, contratos REST e persistência isolada.</p></div>
        <div class="doc-card"><h3>Fullstack</h3><p>Gateway, cluster local, pipeline e observação de saúde.</p></div>
      </div>
    `,
  },
  {
    kicker: 'O problema',
    title: 'Um deploy para todos os setores cobra juros.',
    lead: 'O problema não é tecnológico: é o raio de impacto de cada mudança.',
    html: `
      ${mermaidFigure('acoplamento', 'Artefato único: o CSS de um setor alcança o outro.', true)}
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>Entrega travada</h3><p>Ninguém publica sem o risco de derrubar a entrega dos outros setores.</p></div>
        <div class="doc-card"><h3>Layout compartilhado</h3><p>A tela de um domínio quebra a de outro por estilo global.</p></div>
        <div class="doc-card"><h3>Onboarding caro</h3><p>O novo squad precisa entender o sistema inteiro para mudar um botão.</p></div>
      </div>
    `,
  },
  {
    kicker: 'A solução',
    title: 'O APIcenter orquestra. Os domínios são verticais.',
    lead: 'Identidade e navegação no centro; responsabilidade, dados e implantação nas pontas.',
    html: `
      ${mermaidFigure('topologia', 'Cada setor entrega seu Web Component, seu BFF e seu storage.', true)}
      <div class="doc-grid cols-2">
        <div class="doc-card"><h3>Quatro fronteiras</h3><p>Identidade, navegação, dados e deploy. Nenhuma squad atravessa a fronteira da outra.</p></div>
        <div class="doc-card"><h3>Uma consequência aceita</h3><p>Se o APIcenter cair, os domínios não abrem. Mitigação por CDN, cache e disponibilidade.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Integração',
    title: 'O setor publica. O APIcenter só injeta a tag.',
    lead: 'Nenhuma entrega de domínio reconstrói o portal.',
    html: `
      ${mermaidFigure('integracao', 'Do build Angular ao Custom Element no navegador.', true)}
      <div class="doc-grid cols-2">
        <div class="doc-card"><h3>Contrato, não reunião</h3><p><code>microfrontends.json</code> diz qual script carregar para cada domínio.</p></div>
        <div class="doc-card"><h3>Deploy independente</h3><p>Cada squad versiona e publica o seu artefato; o portal não muda.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Segurança',
    title: 'Um login. Nenhum módulo toca em credencial.',
    lead: 'Keycloak com SSO, OIDC e PKCE. O token chega pronto ao componente.',
    html: `
      ${mermaidFigure('seguranca', 'Authorization Code + PKCE no APIcenter; Bearer token no BFF do domínio.', true)}
      <div class="doc-grid cols-2">
        <div class="doc-card"><h3>Menor privilégio</h3><p>RBAC de navegação no APIcenter; autorização de domínio no BFF.</p></div>
        <div class="doc-card"><h3>Regra de conformidade</h3><p>Proibido publicar login, recuperação de senha ou menu global dentro do módulo.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Prova',
    title: 'Já está rodando — inclusive a falha.',
    lead: 'Cinco módulos no portal e seis gateways em Kubernetes local, com duas réplicas cada.',
    html: `
      <div class="doc-grid cols-4">
        <div class="doc-stat"><strong>5</strong><span>módulos integrados</span></div>
        <div class="doc-stat"><strong>6</strong><span>gateways em cluster</span></div>
        <div class="doc-stat"><strong>2</strong><span>réplicas por gateway</span></div>
        <div class="doc-stat"><strong>4</strong><span>estados de saúde</span></div>
      </div>
      ${mermaidFigure('kubernetes', 'O painel lê o cluster: seis Deployments, duas réplicas cada, com probes.', true)}
      <div class="doc-grid cols-2">
        <div class="doc-card"><h3>Falha contida</h3><p>Derrubar um gateway deixa o painel em INATIVO ou DOWN; o portal e os outros setores seguem no ar.</p></div>
        <div class="doc-card"><h3>Leitura real</h3><p>O painel lê réplicas, pods e reinícios do cluster, não um mock fixo.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Qualidade',
    title: '27 arquivos de teste nos cinco domínios.',
    lead: 'Serviços, componentes e o próprio Web Component têm spec. O pipeline prova build, imagem e contrato.',
    html: `
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Domínio</th><th>Stack</th><th>Specs</th></tr></thead>
          <tbody>
            <tr><td>Members</td><td>Angular 21</td><td>2</td></tr>
            <tr><td>Projetos</td><td>Angular</td><td>4</td></tr>
            <tr><td>Tags</td><td>Angular 21</td><td>4</td></tr>
            <tr><td>Posts + Lab</td><td>Angular 21 + Keycloak</td><td>14</td></tr>
            <tr><td>Gateway</td><td>Angular</td><td>3</td></tr>
          </tbody>
        </table>
      </div>
      <div class="doc-grid cols-4">
        <div class="doc-card"><h3>package</h3><p>Build da imagem. Se o build quebra, o pipeline para aqui.</p></div>
        <div class="doc-card"><h3>publish</h3><p>Registry com tag por commit; <code>latest</code> só no branch principal.</p></div>
        <div class="doc-card"><h3>verify</h3><p>Sobe o container e busca o contrato: o Nginx responde mesmo?</p></div>
        <div class="doc-card"><h3>deploy</h3><p>Compose de produção e serviços no ar, com o log do <code>ps</code>.</p></div>
      </div>
      <div class="callout warn">${ICON_WARN}<p><strong>Transparência</strong>O <code>ng test</code> ainda não roda no pipeline: os 27 specs rodam localmente e nos repositórios dos domínios. O <code>verify</code> é smoke de contrato, não suíte. Colocar teste como gate é a primeira tarefa do piloto.</p></div>
    `,
  },
  {
    kicker: 'Tecnologias',
    title: 'Angular nos domínios. Contrato no centro.',
    lead: 'O contrato entre APIcenter e módulo é a tag do Custom Element, não o framework.',
    html: `
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Camada</th><th>Tecnologia</th><th>Papel</th></tr></thead>
          <tbody>
            <tr><td>Domínios</td><td>Angular 21 · Angular Elements</td><td>Custom Elements empacotados por squad</td></tr>
            <tr><td>APIcenter</td><td>React + Vite · TypeScript</td><td>Login, menu, rotas e registry de módulos</td></tr>
            <tr><td>Identidade</td><td>Keycloak 26 · OIDC · PKCE S256</td><td>SSO, JWT e papéis</td></tr>
            <tr><td>APIs</td><td>json-server · Node/Express</td><td>BFFs e contratos REST por domínio</td></tr>
            <tr><td>Infra</td><td>Docker Compose · Nginx · k3d/k3s</td><td>Serviços, proxy e cluster local</td></tr>
            <tr><td>Entrega</td><td>GitLab CI · Vercel (demo)</td><td>Imagem, smoke test e deploy</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout info">${ICON_INFO}<p><strong>Uma exceção declarada</strong>O APIcenter não é Angular. A migração é isolada: nenhum domínio precisa mudar porque o contrato é a tag.</p></div>
    `,
  },
  {
    kicker: 'Operação',
    title: 'Commit vira container, container vira serviço.',
    lead: 'Pipeline em quatro estágios e deploy por compose de produção.',
    html: `
      ${mermaidFigure('pipeline', 'GitLab CI: package, publish, verify e deploy.', true)}
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>Imagem por commit</h3><p>Tag com o SHA e <code>latest</code> apenas no branch principal.</p></div>
        <div class="doc-card"><h3>Verify de verdade</h3><p>Sobe o container e busca o contrato para provar que o Nginx responde.</p></div>
        <div class="doc-card"><h3>Cluster</h3><p>Deployments com probes, Service NodePort e RBAC de leitura.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Arquitetura',
    title: 'Três decisões registradas, não três opiniões.',
    lead: 'Cada ADR diz o que foi decidido, o que foi rejeitado e por quê.',
    html: `
      ${mermaidFigure('adr', 'ADR 001, 002 e 003 com a alternativa rejeitada em cada uma.', true)}
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>ADR 001</h3><p>APIcenter, Web Components e BFFs isolados. Sem comportamento condicional.</p></div>
        <div class="doc-card"><h3>ADR 002</h3><p>Ingestão por evento e DTO de quatro atributos, no lugar do polling.</p></div>
        <div class="doc-card"><h3>ADR 003</h3><p>Sandbox fora do build: em produção, só o Custom Element.</p></div>
      </div>
    `,
  },
  {
    kicker: 'Transparência',
    title: 'O que ainda é PoC — com plano e dono.',
    lead: 'Declarar o estágio real é mais forte do que vender pronto o que não está.',
    html: `
      <div class="table-wrap">
        <table class="doc-table">
          <thead><tr><th>Ponto</th><th>Hoje</th><th>Convergência</th></tr></thead>
          <tbody>
            <tr><td>Ingestão do Gateway</td><td>Leitura do cluster com cache de 3 s</td><td><code>POST /api/gateway/ingest</code> por agente</td></tr>
            <tr><td>Prefixo dos elementos</td><td><code>member-manager</code>, <code>mfe-*</code></td><td>Padrão <code>apicenter-*</code> com aliases</td></tr>
            <tr><td>Entrada de API</td><td>URLs absolutas por porta</td><td><code>/api/&lt;domínio&gt;</code> no Nginx</td></tr>
            <tr><td>APIcenter</td><td>React + Vite</td><td>Migração para Angular, isolada por contrato</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout info">${ICON_INFO}<p><strong>Regra</strong>Nenhuma lacuna invalida a arquitetura: cada uma tem caminho, custo e ordem de execução.</p></div>
    `,
  },
  {
    kicker: 'Próximos passos',
    title: 'Um piloto de 90 dias prova o padrão.',
    lead: 'Um setor, duas squads e três números que decidem a continuidade.',
    html: `
      <div class="doc-grid cols-4">
        <div class="doc-stat"><strong>90</strong><span>dias de piloto</span></div>
        <div class="doc-stat"><strong>1</strong><span>setor real</span></div>
        <div class="doc-stat"><strong>2</strong><span>squads</span></div>
        <div class="doc-stat"><strong>3</strong><span>métricas de decisão</span></div>
      </div>
      <div class="doc-grid cols-3">
        <div class="doc-card emphasis"><h3>1 · Piloto</h3><p>Um setor real, duas squads, um domínio cada, no APIcenter.</p></div>
        <div class="doc-card emphasis"><h3>2 · Métricas</h3><p>Tempo de deploy por squad, tempo de onboarding e incidentes cruzados.</p></div>
        <div class="doc-card emphasis"><h3>3 · Decisão</h3><p>Se os números vierem, o padrão se replica para os demais setores.</p></div>
      </div>
      <div class="callout ok">${ICON_OK}<p><strong>O pedido</strong>Um setor e um patrocinador para o piloto. A arquitetura, os ADRs e o pipeline já estão prontos para receber o primeiro domínio.</p></div>
    `,
  },
  {
    tone: 'title',
    kicker: 'Obrigado',
    title: 'Arquitetura é o que permite o time crescer sem perder o controle.',
    lead: 'APIcenter para identidade e navegação. Domínios verticais para responsabilidade, dados e implantação.',
    html: `
      <div class="doc-grid cols-3">
        <div class="doc-card"><h3>Documentação</h3><p>ADRs 001–003, fluxo, módulos, operação e plano de convergência.</p></div>
        <div class="doc-card"><h3>Código</h3><p>Cinco micro frontends Angular, APIcenter e infraestrutura no GitLab.</p></div>
        <div class="doc-card"><h3>Contato</h3><p>Squad 07 · RiseUp 2026.1 · SEFAZ-SE</p></div>
      </div>
    `,
  },
];

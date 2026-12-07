import type { PetStep } from './pet-tour';

export const IDLE_LINES: string[] = [
  'Cada domínio entrega seu próprio BFF e storage. Sem tabela compartilhada.',
  'O registry é só um JSON: mudar a lista de domínios não exige rebuild do portal.',
  'Um Custom Element só precisa registrar a tag. O resto é com o APIcenter.',
  'O token chega pronto ao módulo. Nenhum domínio implementa login.',
  'Cinco domínios verticais: Members, Projects, Tags, Gateway e Posts.',
  'Falha em um módulo fica contida ali. Os outros seguem no ar.',
  'O contrato é a tag do Custom Element, não o framework de cada squad.',
  'Identidade fica no centro; dados e deploy ficam nas pontas.',
  'A documentação registra o que é decisão e o que ainda é PoC.',
  'Keycloak com OIDC e PKCE no APIcenter. O módulo só consome o contexto.',
  'O Gateway lê o cluster com cache curto; a ingestão por evento é PoC.',
  'Quer entender melhor? Clique em mim e eu conduzo um tour.',
];

export const INVITE_LINE = 'Oi! Sou o pet do APIcenter. Quer que eu te explique o sistema?';

export const CONFIRM_TITLE = 'Você quer uma explicação didática do sistema?';
export const CONFIRM_YES = 'Sim, quero';
export const CONFIRM_NO = 'Agora não';
export const CONFIRM_PROJECT = 'Explicar este projeto';

export const TOUR_DONE_LINE = 'Tour concluído. Se quiser rever, é só me chamar.';
export const TOUR_REPEAT_LINE = 'Revisão concluída. Pode me chamar quando quiser.';
export const PROJECT_UNAVAILABLE_LINE =
  'Não consegui abrir esse projeto agora. Tente de novo em instantes.';

export const SIDEBAR_PULL_LINE = 'O menu está fechado — deixa eu abrir para você.';
export const SIDEBAR_OPENED_LINE = 'Pronto, menu aberto. Vamos ao primeiro destaque.';

export const SITE_TOUR: PetStep[] = [
  {
    title: 'O que é o APIcenter',
    description:
      'O APIcenter é o centro de identidade e navegação. Login, sessão, menu e rotas vivem aqui; os domínios funcionais são verticais independentes, cada um com seu BFF e storage.',
    petLine: 'Eu sou o mascote do APIcenter, o centro de tudo.',
  },
  {
    element: '#sidebarNav',
    title: 'Os cinco domínios',
    description:
      'A sidebar lista os domínios carregados do registry public/microfrontends.json. Cada um é um Custom Element publicado por um repositório próprio.',
    petLine: 'Cinco domínios entram aqui a partir de um JSON.',
  },
  {
    element: '#headerTitle',
    title: 'O cabeçalho da sessão',
    description:
      'O cabeçalho acompanha o usuário autenticado e concentra as ações globais: busca, perfil e saída. Nenhum módulo redesenha essa barra.',
    petLine: 'O cabeçalho mostra a sessão, não o domínio aberto.',
  },
  {
    element: '#searchBtn',
    title: 'Busca na sidebar',
    description:
      'A busca filtra os domínios e a documentação sem sair da tela. O atalho Ctrl+K abre o mesmo campo quando o layout está ativo.',
    petLine: 'Ctrl+K abre a busca de domínios.',
  },
  {
    element: '#status',
    title: 'O registry em runtime',
    description:
      'A lista de domínios vem de um JSON lido em tempo de execução, não do build. O portal não é reconstruído quando um módulo muda de versão.',
    petLine: 'A lista vem do JSON, não do build.',
  },
  {
    element: '#microfrontends',
    title: 'Onde o domínio é injetado',
    description:
      'Aqui o APIcenter cria a tag do Custom Element, como <member-manager>, e injeta o contexto. Nenhuma entrega de domínio reconstrói o portal.',
    petLine: 'O portal só injeta a tag do domínio.',
  },
  {
    element: '[data-docs="true"]',
    title: 'Documentação técnica',
    description:
      'A documentação reúne as ADRs 001 a 003, a topologia, o fluxo de execução e o plano de convergência entre decisão e implementação.',
    petLine: 'As ADRs e o plano de convergência estão aqui.',
  },
  {
    element: '[data-admin="true"]',
    title: 'Administração de usuários',
    description:
      'A gestão de usuários aparece apenas para administradores. Os papéis do Keycloak definem quais domínios entram na sidebar de cada pessoa.',
    petLine: 'Administração só aparece para quem é admin.',
  },
  {
    element: '#avatarBtn',
    title: 'Perfil e saída',
    description:
      'O perfil concentra a identidade da sessão e a saída do sistema. O logout derruba a sessão central e limpa o contexto dos módulos.',
    petLine: 'O perfil guarda a identidade e a saída.',
  },
];

export const PROJECT_TOURS: Record<string, PetStep[]> = {
  'member-manager': [
    {
      element: '[data-nav-tag="member-manager"]',
      title: 'Members CRUD',
      description:
        'O domínio Members gerencia os membros vinculados aos projetos. Ele é carregado na sidebar pelo registry, como todos os outros.',
      petLine: 'Members cuida dos vínculos de cada projeto.',
    },
    {
      element: '#wrapper-member-manager',
      title: 'O Custom Element member-manager',
      description:
        'O módulo é um Custom Element Angular 21 chamado member-manager. Ele recebe o contexto do APIcenter e desenha apenas a sua tela.',
      petLine: 'Aqui roda o element member-manager.',
    },
    {
      element: '#microfrontends',
      title: 'BFF e storage próprios',
      description:
        'O backend local é um json-server isolado em :3002/members. O domínio tem 2 arquivos de teste e não compartilha tabela com nenhum outro squad.',
      petLine: 'BFF em :3002/members, com 2 arquivos de teste.',
    },
    {
      element: '#status',
      title: 'Carregado pelo registry',
      description:
        'O status confirma a lista vinda do registry. Abrir Members não reconstrói o portal: o APIcenter apenas injeta a tag e passa o contexto.',
      petLine: 'O registry confirma que o módulo carregou.',
    },
  ],
  'mfe-project-list': [
    {
      element: '[data-nav-tag="mfe-project-list"]',
      title: 'Projects CRUD',
      description:
        'O domínio Projects lista e edita os projetos do APIcenter. É um vertical próprio, selecionado na sidebar como os demais.',
      petLine: 'Projects organiza os projetos do sistema.',
    },
    {
      element: '#wrapper-mfe-project-list',
      title: 'O Custom Element mfe-project-list',
      description:
        'O módulo é o Custom Element mfe-project-list, empacotado em Angular. Ele expõe os eventos de seleção que o APIcenter repassa aos outros domínios.',
      petLine: 'O element mfe-project-list desenha os projetos.',
    },
    {
      element: '#microfrontends',
      title: 'BFF e storage próprios',
      description:
        'O backend local é um json-server isolado em :1080/projetos. O domínio mantém 4 arquivos de teste e persiste apenas no seu próprio storage.',
      petLine: 'BFF em :1080/projetos, com 4 arquivos de teste.',
    },
    {
      element: '#status',
      title: 'Carregado pelo registry',
      description:
        'O status lembra que a lista de domínios vem do JSON. Cada projeto vive no seu repositório e é injetado sem rebuild do portal.',
      petLine: 'Projetos entram pelo mesmo registry.',
    },
  ],
  'mfe-crud-tags': [
    {
      element: '[data-nav-tag="mfe-crud-tags"]',
      title: 'Tags CRUD',
      description:
        'O domínio Tags mantém o catálogo de tags usado na classificação. Ele é um vertical independente, carregado pelo registry do APIcenter.',
      petLine: 'Tags mantém o catálogo de classificação.',
    },
    {
      element: '#wrapper-mfe-crud-tags',
      title: 'O Custom Element mfe-crud-tags',
      description:
        'O módulo é o Custom Element mfe-crud-tags, empacotado em Angular 21. Ele recebe a sessão pronta e não implementa login nem menu global.',
      petLine: 'O element mfe-crud-tags cuida das tags.',
    },
    {
      element: '#microfrontends',
      title: 'BFF e storage próprios',
      description:
        'O backend local é um json-server isolado em :1083/tags. O domínio tem 4 arquivos de teste e não escreve no storage de outro squad.',
      petLine: 'BFF em :1083/tags, com 4 arquivos de teste.',
    },
    {
      element: '#status',
      title: 'Carregado pelo registry',
      description:
        'O status mostra a lista carregada do JSON. Publicar uma nova versão de Tags não exige reconstruir o APIcenter.',
      petLine: 'Tags também vem do registry em runtime.',
    },
  ],
  'apicenter-gateway-list': [
    {
      element: '[data-nav-tag="apicenter-gateway-list"]',
      title: 'API Gateway',
      description:
        'O domínio Gateway monitora gateways de API: se estão ativos e quais rotas expõem. Ele é o painel paginado de saúde do cluster.',
      petLine: 'O Gateway vigia a saúde dos serviços.',
    },
    {
      element: '#wrapper-apicenter-gateway-list',
      title: 'O Custom Element apicenter-gateway-list',
      description:
        'O módulo é o Custom Element apicenter-gateway-list, em Angular. Ele consulta o BFF do domínio e renderiza nome, host, endpoints e status.',
      petLine: 'O element apicenter-gateway-list mostra os hosts.',
    },
    {
      element: '#microfrontends',
      title: 'Cluster com cache, não push',
      description:
        'O BFF local em :4000/v1/* lê o cluster k3s com cache de 3 segundos. A ingestão passiva por evento, prevista no ADR 002, ainda é PoC. São 3 arquivos de teste.',
      petLine: 'Lê o cluster com cache de 3s; ingestão é PoC.',
    },
    {
      element: '#status',
      title: 'Carregado pelo registry',
      description:
        'O status confirma o registry. O painel pode marcar um gateway como UP, DOWN, DEGRADED ou INATIVO sem derrubar o portal.',
      petLine: 'O Gateway falha sozinho; o portal continua.',
    },
  ],
  'posts-crud': [
    {
      element: '[data-nav-tag="posts-crud"]',
      title: 'Posts + Laboratório',
      description:
        'O domínio Posts reúne o CRUD de publicações e o laboratório de experimentos. Ele é carregado como os outros verticais.',
      petLine: 'Posts junta publicações e experimentos.',
    },
    {
      element: '#wrapper-posts-crud',
      title: 'O Custom Element posts-crud',
      description:
        'O módulo é o Custom Element posts-crud, em Angular 21 com Keycloak. Ele recebe o token do APIcenter e chama apenas o seu backend.',
      petLine: 'O element posts-crud roda com Angular e Keycloak.',
    },
    {
      element: '#microfrontends',
      title: 'BFF e storage próprios',
      description:
        'O backend local responde em /posts e mantém o estado do próprio módulo. É o domínio com mais testes: 14 arquivos entre Posts e Laboratório.',
      petLine: 'Backend em /posts, com 14 arquivos de teste.',
    },
    {
      element: '#status',
      title: 'Carregado pelo registry',
      description:
        'O status lembra que o portal só injeta o elemento. Posts pode evoluir no seu repositório sem exigir deploy do APIcenter.',
      petLine: 'Posts evolui sem rebuild do portal.',
    },
  ],
};

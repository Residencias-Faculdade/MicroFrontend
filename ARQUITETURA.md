# APIcenter — arquiteturas em Mermaid

Diagramas de arquitetura do sistema, extraídos da fonte única do projeto (`src/views/docs/diagrams.ts`).
A apresentação, a documentação do site e o PDF leem desse mesmo arquivo — não existe SVG desenhado à mão.

---

## 1. O problema que a plataforma resolve

Um único artefato para todos os setores. Quando um setor muda, todo mundo muda junto.

```mermaid
flowchart LR
  D["Um único deploy<br/>para todos os setores"] --> A["Arrecadação"]
  A -.->|"CSS global"| AU["Auditoria"]
  AU -.->|"refatoração cruzada"| T["Tesouro"]
```

---

## 2. Topologia da plataforma (ADR 001)

O APIcenter é o centro de identidade e navegação. Cada domínio é um vertical com BFF e storage próprios.

```mermaid
flowchart TB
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
  D5 --> B5[("BFF + storage")]
```

---

## 3. Anatomia do micro frontend

Do build ao navegador: o domínio compila um artefato estático, é servido pelo Nginx, entra no
`microfrontends.json` e o APIcenter injeta a tag no documento. Nenhuma entrega de domínio reconstrói o portal.

```mermaid
flowchart LR
  B["ng build<br/>artefato estático"] --> N["Nginx<br/>/mfe/members/main.js"]
  N --> R["microfrontends.json<br/>contrato do portal"]
  R --> P["APIcenter<br/>injeta a tag"]
  P --> C["Navegador<br/>Custom Element"]
```

---

## 4. Segurança e identidade

Authorization Code + PKCE no Keycloak, JWT com papéis, token repassado ao BFF do domínio e storage isolado.

```mermaid
flowchart LR
  U["Usuário"] --> P["APIcenter"]
  P -->|"Authorization Code + PKCE"| K["Keycloak"]
  K -->|"JWT com papéis"| P
  P -->|"contexto + token"| M["Módulo Angular"]
  M -->|"Bearer token"| B["BFF do domínio"]
  B --> S[("Storage isolado")]
```

---

## 5. Pipeline de CI/CD no GitLab

Quatro estágios. O `ng test` **não** é gate de CI hoje — o que roda é o smoke do Nginx no `verify`.

```mermaid
flowchart LR
  C["Commit"] --> P1["package<br/>docker build"]
  P1 --> P2["publish<br/>registry"]
  P2 --> P3["verify<br/>smoke Nginx"]
  P3 --> P4["deploy<br/>compose de produção"]
```

---

## 6. Operação no cluster

O painel do Gateway lê o cluster por uma API com RBAC de leitura; 6 deployments com 2 réplicas cada,
`readiness` + `liveness` e `NodePort`.

```mermaid
flowchart LR
  P["Painel Gateway"] -->|"GET /v1/..."| A["gateway-api<br/>RBAC de leitura"]
  A --> K["API do Kubernetes"]
  subgraph C["Cluster k3d / k3s"]
    D["6 Deployments<br/>2 réplicas cada"]
    S["readiness + liveness<br/>NodePort"]
  end
  K --> C
```

---

## 7. Ingestão do Gateway (ADR 002)

O agente faz `watch` dos recursos e empurra um DTO de quatro campos para o BFF. O painel lê do
storage do domínio — evita polling contínuo contra a API do cluster.

```mermaid
flowchart LR
  W["Agente do Kubernetes<br/>watch de recursos"] -->|"POST /api/gateway/ingest"| B["BFF Gateway"]
  B --> S[("Storage do domínio")]
  P["Painel Gateway"] -->|"GET /api/gateway/hosts"| B
```

---

## 8. Decisões rejeitadas (ADRs 001–003)

Toda decisão registra a alternativa descartada, para não ser retomada por engano.

```mermaid
flowchart TB
  A1["ADR 001<br/>APIcenter + Web Components + BFF"] -.-> R1["Rejeitado<br/>monolito compartilhado"]
  A2["ADR 002<br/>push do cluster + DTO de 4 campos"] -.-> R2["Rejeitado<br/>polling contínuo"]
  A3["ADR 003<br/>sandbox fora do build"] -.-> R3["Rejeitado<br/>comportamento condicional"]
```

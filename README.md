# GRFE — Gestão de Chamados e Escalas

Aplicação web para gestão de chamados de sobreaviso, escalas de plantão, estrutura organizacional, usuários e relatórios operacionais da Itaipu Binacional. O frontend é uma aplicação Angular que consome a API REST do GRFE; a API também integra com o ServiceNow.

## Funcionalidades do frontend

- Login JWT, persistência da sessão no navegador, logout e redirecionamento ao expirar a sessão (HTTP 401).
- Controle de acesso por perfil `ADMIN` e `USUARIO`; administração de cadastros e contas restrita a administradores.
- Consulta de chamados com filtros por status, período, divisão, departamento, especialidade e plantonista, e paginação.
- Criação e edição de chamados com seleção do plantonista escalado para a especialidade e horário informados.
- Detalhes do chamado, histórico de comentários, transições de status permitidas e reabertura administrativa.
- Gerenciamento de divisões, departamentos, especialidades, funcionários e escalas.
- Administração de usuários: listagem, criação, redefinição de senha e exclusão.
- Tela de conta para troca da própria senha.
- Relatórios semanal, mensal e por período.
- Integração ServiceNow para criar, consultar e atualizar incidentes; o número do incidente pode ser associado ao chamado.

## Tecnologias

- Angular 19, TypeScript, RxJS e Angular Router.
- SCSS, MDB Angular UI Kit e Chart.js.
- API REST JSON, com autenticação Bearer token.

## Estrutura do repositório

```text
.
├── GRFE/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/     # Telas e componentes standalone
│   │   │   ├── models/         # Tipos e contratos TypeScript
│   │   │   └── service/        # Serviços HTTP, autenticação e guards
│   │   └── environments/       # URLs da API por ambiente
│   ├── angular.json
│   └── package.json
└── GRFE-backend-contexto-agente.md
```

## Requisitos

- Node.js e npm compatíveis com Angular 19.
- Backend GRFE disponível e acessível pelo navegador.

## Executar localmente

No PowerShell:

```powershell
cd GRFE
npm ci
npm start
```

Abra `http://localhost:4200`. O servidor de desenvolvimento usa um proxy local (`GRFE/src/proxy.conf.json`): chamadas para `/api` são encaminhadas para `http://localhost:8080` e o prefixo `/api` é removido. Assim, o navegador conversa com a API pela mesma origem e evita erros CORS durante o desenvolvimento. Inicie o backend nessa porta antes de usar o login.

### URL da API

- Desenvolvimento: `GRFE/src/environments/environment.development.ts` (`/api` via proxy para `http://localhost:8080`).
- Build padrão/produção: `GRFE/src/environments/environment.ts` (atualmente configurado para `http://3.21.227.18:8080`).

Se o backend local estiver em outra porta, atualize `target` em `GRFE/src/proxy.conf.json`. Em produção, ajuste a URL em `environment.ts` e configure o backend para permitir a origem do frontend via CORS; o proxy de desenvolvimento não se aplica ao build de produção.

## Build e testes

Os comandos devem ser executados dentro da pasta `GRFE`:

```powershell
npm run build
npm test
```

O build de produção é gerado em `GRFE/dist/grfe`. Atualmente, o frontend não contém arquivos de teste unitário (`*.spec.ts`); o comando de testes está configurado pelo Angular CLI.

## Permissões e regras importantes da interface

- O backend é a autoridade final de autenticação e autorização. Guards e controles visuais no frontend melhoram a navegação, mas não substituem as verificações da API.
- Usuários comuns podem consultar e registrar chamados, atualizar status e adicionar histórico. Exclusão de registros e gerenciamento de usuários são ações administrativas.
- Chamados fechados são somente leitura; apenas administradores podem reabri-los.
- O responsável do chamado e o autor/data dos comentários são definidos pela API e não devem ser enviados pelo cliente.
- As datas da API usam `LocalDateTime`, sem fuso horário. Não converter para UTC nem enviar timestamps com `Z`.
- A listagem de chamados usa paginação e lê os totais nos headers `X-Total-Count`, `X-Total-Pages`, `X-Page` e `X-Page-Size`.
- A conta do usuário precisa estar vinculada a um funcionário para registrar chamados e comentários.
- A integração ServiceNow depende das credenciais e da disponibilidade configuradas no backend. Uma consulta pode retornar HTTP 200 com `disponivel: false`.

## Backend

Os fontes Java do backend estão em `GRFE/src/main/java`; a configuração principal está em `GRFE/src/main/resources/application.properties`. Este workspace não inclui `pom.xml` ou Maven Wrapper, então a execução e os testes do backend precisam ser feitos pelo projeto/build correspondente. Consulte [GRFE-backend-contexto-agente.md](./GRFE-backend-contexto-agente.md) para detalhes de endpoints, payloads, erros e regras.

O CORS é configurado globalmente em `CorsConfig`. Por padrão, `*` permite origens de qualquer domínio, equivalente ao `@CrossOrigin(origins = "*")` aplicado a cada controller. Para restringir o acesso em produção, configure `CORS_ALLOWED_ORIGINS` no processo do backend com uma ou mais origens exatas separadas por vírgula (por exemplo, `https://grfe.exemplo.com`). Use `*` somente se a API puder ser chamada por qualquer origem. No desenvolvimento Angular, o proxy em `GRFE/src/proxy.conf.json` encaminha `/api` ao backend local e evita CORS no navegador.

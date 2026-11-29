# GRFE — Gestão de Chamados e Escalas

O GRFE é uma aplicação web para registrar e acompanhar chamados de sobreaviso, consultar escalas de plantão, gerenciar a estrutura organizacional e visualizar relatórios. Este repositório contém o **frontend Angular**; a aplicação se comunica com uma API REST independente.

## Funcionalidades

- Autenticação por login e senha, com sessão JWT e logout.
- Dashboard com resumo mensal, indicadores e rankings retornados pela API.
- Consulta de chamados com filtros, paginação, detalhes e histórico de comentários.
- Criação e edição de chamados não fechados por usuários autenticados. O criador é associado à conta autenticada e exibido na lista e nos detalhes.
- Atualização de status conforme as transições permitidas; reabertura e exclusão são ações administrativas.
- Consulta de escalas e gerenciamento de divisões, departamentos, especialidades, funcionários e escalas.
- Consulta de usuários e das especialidades dos funcionários vinculados. Administradores podem criar e excluir usuários.
- Troca da própria senha na página “Minha conta”.
- Integração opcional com ServiceNow para criar, consultar e atualizar incidentes.

## Tecnologias

- Angular 19, TypeScript, RxJS e Angular Router.
- SCSS e MDB Angular UI Kit.
- API REST JSON com autenticação JWT.

## Requisitos

- Node.js compatível com Angular 19 (recomendado Node.js 20 LTS) e npm.
- API backend GRFE em execução e acessível em `http://localhost:8080` para desenvolvimento local.

> **Backend separado:** os fontes e instruções para iniciar a API não estão neste repositório. É necessário obter o projeto backend, configurá-lo conforme a equipe responsável e iniciá-lo separadamente. A API local deve estar disponível na porta `8080` antes de usar login, cadastros, chamados e relatórios.

## Executar localmente

Abra um terminal PowerShell na raiz deste repositório e execute:

```powershell
Set-Location .\GRFE
npm.cmd ci
npm.cmd start
```

Se a política de execução do PowerShell permitir scripts, também pode usar `npm` no lugar de `npm.cmd`.

Abra [http://localhost:4200](http://localhost:4200). O servidor Angular recarrega a aplicação quando os arquivos do frontend são alterados.

### Como a API local é acessada

Em desenvolvimento, o frontend usa `/api` como base de API. O proxy configurado em [GRFE/src/proxy.conf.json](./GRFE/src/proxy.conf.json) encaminha chamadas para `http://localhost:8080` e remove o prefixo `/api`. Assim, o navegador acessa a API pela origem do frontend e o backend não precisa liberar CORS para `localhost:4200` no fluxo de desenvolvimento.

Se o backend estiver em outra porta ou endereço, ajuste o campo `target` em `GRFE/src/proxy.conf.json`. A URL base do frontend por ambiente está em:

- Desenvolvimento: `GRFE/src/environments/environment.development.ts`.
- Build padrão/produção: `GRFE/src/environments/environment.ts`. Confira e configure esse endereço para o ambiente de destino antes de publicar; o proxy de desenvolvimento não é usado no build de produção.

## Perfis e regras de acesso

- **USER/USUARIO:** consulta usuários e especialidades, consulta cadastros e escalas, e pode criar/editar chamados que não estejam fechados.
- **ADMIN:** além das funcionalidades comuns, pode gerenciar cadastros, criar/excluir contas de usuário, excluir chamados sem histórico e reabrir chamados fechados.
- A troca de senha de outra pessoa não é oferecida. Cada usuário troca a própria senha em “Minha conta”.
- Os guards e controles visuais do frontend organizam a interface, mas **não são uma barreira de segurança**. O backend deve validar identidade, perfil e autorização em cada endpoint.
- O backend deve identificar ou validar o criador de um chamado com base na sessão autenticada; não deve confiar em um ID de usuário enviado pelo navegador.
- A API usa datas `LocalDateTime`, sem fuso horário. Não envie timestamps com `Z` nem converta essas datas para UTC.
- A conta precisa estar vinculada a um funcionário para registrar chamados e comentários.
- A mesma escala pode ser exibida com vários funcionários quando existirem registros separados para o mesmo período e especialidade. O contrato atualmente documentado pela API aceita um funcionário por registro; consulte [PENDENCIAS-BACKEND.md](./PENDENCIAS-BACKEND.md) para as limitações.

## Build e testes

Execute os comandos dentro de `GRFE`:

```powershell
npm.cmd run build
npm.cmd test
```

O build de produção é gerado em `GRFE/dist/grfe`. O repositório atualmente não possui testes unitários `*.spec.ts`; `npm test` executa o runner configurado pelo Angular CLI.

## Estrutura do repositório

```text
.
├── GRFE/
│   ├── src/app/components/   # Telas e componentes
│   ├── src/app/models/       # Tipos e contratos da API
│   ├── src/app/service/      # Clientes HTTP, autenticação e guards
│   ├── src/environments/     # Configuração da API por ambiente
│   ├── src/proxy.conf.json   # Proxy para backend local
│   ├── angular.json
│   └── package.json
├── PENDENCIAS-BACKEND.md     # Contratos e funcionalidades dependentes do backend
└── README.md
```

## Configurações externas

A autenticação e os dados de usuários, funcionários, chamados, escalas e relatórios dependem da API. A integração ServiceNow também exige credenciais e configuração no backend; indisponibilidade da integração é informada pela API.

Antes de publicar a aplicação, configure a URL de produção e revise CORS no backend para permitir apenas as origens necessárias. Não use configuração aberta a qualquer origem sem uma necessidade explícita.

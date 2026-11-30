# ADEC FAETERJ API

API REST desenvolvida como parte do projeto acadêmico da disciplina **Abordagem DevOps e Entregas Contínuas**, do curso de Análise e Desenvolvimento de Sistemas da FAETERJ.

O projeto tem como objetivo aplicar conceitos de desenvolvimento, testes automatizados, integração contínua (CI) e entrega contínua (CD).

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| Node.js 22 | Ambiente de execução |
| TypeScript | Linguagem de desenvolvimento |
| Express 5 | Construção da API REST |
| MongoDB | Banco de dados |
| Mongoose | Integração com MongoDB |
| Vitest | Testes automatizados |
| Supertest | Testes HTTP |
| Docker | Containerização |
| GitHub Actions | Automação da pipeline CI/CD |
| Render | Hospedagem e deploy |

## Funcionalidades da API

A aplicação disponibiliza endpoints para monitoramento, gerenciamento de usuários e CRUD de veículos e locações.

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/health` | Verifica a disponibilidade da API |
| POST | `/auth/register` | Cadastra um usuário com role `USER` |
| POST | `/auth/register-admin` | Cadastra um ADMIN autenticado ou inicializa o primeiro ADMIN com segredo de bootstrap |
| POST | `/auth/login` | Autentica usuário ativo e define o cookie JWT |
| GET | `/veiculo` | Lista veículos com paginação |
| POST | `/veiculo` | ADMIN cadastra um veículo |
| GET | `/veiculo/:id` | Consulta um veículo pelo ID |
| PUT | `/veiculo/:id` | ADMIN atualiza os dados de um veículo |
| DELETE | `/veiculo/:id` | ADMIN desativa um veículo (`INATIVO`) |
| GET | `/locacao` | USER lista as próprias locações; ADMIN lista todas |
| POST | `/locacao` | USER solicita uma locação |
| GET | `/locacao/:id` | Consulta uma locação própria ou, como ADMIN, qualquer locação |
| PATCH | `/locacao/:id/status` | ADMIN conduz as transições; USER pode cancelar a própria pendente |
| DELETE | `/locacao/:id` | Cancela a própria pendente (USER) ou pendente/confirmada (ADMIN) |

### Ciclo de vida da locação

| Estado atual | Próximo estado | Quem pode executar | Regra |
|---|---|---|---|
| `PENDENTE` | `CONFIRMADA` | ADMIN | Revalida veículo e conflitos de período |
| `PENDENTE` | `CANCELADA` | Dono (USER) ou ADMIN | Libera o período |
| `CONFIRMADA` | `EM_ANDAMENTO` | ADMIN | Registra a retirada |
| `CONFIRMADA` | `CANCELADA` | ADMIN | Cancela a locação |
| `EM_ANDAMENTO` | `CONCLUIDA` | ADMIN | Exige `dataDevolucaoReal` |

`PENDENTE`, `CONFIRMADA` e `EM_ANDAMENTO` bloqueiam períodos sobrepostos. Transições não listadas são rejeitadas. Clientes só consultam as próprias locações; ADMIN pode consultar todas.

Na criação, `userId`, `status` (`PENDENTE`) e `valorDiaria` (preço atual do veículo) são definidos pela API e não devem ser enviados no corpo. O total é calculado sobre o período previsto: `valorDiaria × max(1, ceil(duração em horas / 24))`. A data real de devolução não recalcula esse total. `valorTotal` também não deve ser enviado pelo cliente.

Veículos possuem status `DISPONIVEL`, `INDISPONIVEL` ou `INATIVO`. O endpoint DELETE desativa o veículo sem removê-lo do banco, preservando referências existentes em locações.

Para listar veículos, informe `pageStart` (índice começando em zero) e `pageSize` (de 5 a 100). A resposta contém os veículos da página e os metadados de paginação. Opcionalmente, use `pageSort` e `pageOrder` para ordenar pelos campos permitidos.

Exemplo: `GET /veiculo?pageStart=0&pageSize=10&pageSort=name&pageOrder=ASC`

Usuários com status `INATIVO` não podem fazer login. As rotas que alteram veículos exigem JWT e role ADMIN. Solicitar locação exige JWT e role USER; operações administrativas de status exigem role ADMIN. `createdBy` registra o usuário que criou o documento; `updatedBy` registra o usuário da última alteração, incluindo desativação ou cancelamento.

Para cadastrar o primeiro administrador, configure `ADMIN_BOOTSTRAP_SECRET` no ambiente do servidor com um valor aleatório de pelo menos 32 caracteres. Envie-o como `bootstrapSecret` no corpo de `POST /auth/register-admin`; o segredo só funciona enquanto não houver nenhum ADMIN cadastrado. Depois disso, apenas um ADMIN autenticado pode usar o endpoint; remova o segredo de bootstrap do ambiente. O cadastro não cria uma sessão; o novo administrador deve fazer login normalmente. Mantenha o segredo fora do código e das requisições registradas.

Gere um segredo localmente com Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

### Exemplo de requisição

`POST /auth/register`

```json
{
  "name": "João",
  "email": "joao@example.com",
  "password": "senha123"
}
```

`POST /auth/register-admin` (primeiro administrador):

```json
{
  "name": "Administradora",
  "email": "admin@example.com",
  "password": "senha-segura",
  "bootstrapSecret": "valor-configurado-em-ADMIN_BOOTSTRAP_SECRET"
}
```

`POST /locacao`

```json
{
  "veiculoId": "507f1f77bcf86cd799439012",
  "dataRetirada": "2026-12-10T10:00:00.000Z",
  "dataPrevisaoDevolucao": "2026-12-12T10:00:00.000Z"
}
```

Para concluir a locação, ADMIN envia em `PATCH /locacao/:id/status`:

```json
{
  "status": "CONCLUIDA",
  "dataDevolucaoReal": "2026-12-12T09:30:00.000Z"
}
```

Os índices de locações atendem às consultas por usuário e data, veículo/status/período e status/data. O modelo de veículo mantém `ano` como número inteiro.

### Limitações atuais

- A recusa administrativa é registrada como `CANCELADA`; não há status `RECUSADA` nem motivo de cancelamento.
- O sistema não mantém histórico separado das transições de status.
- O total usa o período previsto; atraso, multa e ajuste por devolução antecipada não são calculados.
- Não há dashboard administrativa nem listagem ou edição de usuários.
- `ano` é armazenado como número inteiro; não é `Date`.
- Campo de imagem não faz parte do modelo atual.

### Rastreabilidade no código

| Comportamento | Evidência |
|---|---|
| Login bloqueia usuários inativos | [`auth.service.ts`](src/auth/auth.service.ts), [`user.model.ts`](src/auth/models/user.model.ts) |
| Roles `USER` e `ADMIN` e proteção das rotas | [`user-role.enum.ts`](src/enum/user-role.enum.ts), [`role-required.middleware.ts`](src/middleware/role-required.middleware.ts), [`veiculo.route.ts`](src/veiculo/routes/veiculo.route.ts) |
| Status, desativação lógica e campos do veículo | [`veiculo.model.ts`](src/veiculo/models/veiculo.model.ts), [`veiculo.service.ts`](src/veiculo/veiculo.service.ts) |
| Criação, acesso por proprietário e transições da locação | [`create-locacao.dto.ts`](src/locacao/dto/create-locacao.dto.ts), [`update-locacao-status.dto.ts`](src/locacao/dto/update-locacao-status.dto.ts), [`locacao.service.ts`](src/locacao/locacao.service.ts), [`locacao.route.ts`](src/locacao/routes/locacao.route.ts) |
| Índices de consulta | [`locacao.model.ts`](src/locacao/models/locacao.model.ts), [`veiculo.model.ts`](src/veiculo/models/veiculo.model.ts) |
| Contratos OpenAPI | [`locacao.ts`](src/docs/paths/locacao.ts), [`veiculo.ts`](src/docs/paths/veiculo.ts) |

## Documentação da API (Swagger)

Com a API rodando, a documentação interativa fica em:

- `http://localhost:8080/docs`: interface do Swagger
- `http://localhost:8080/docs.json`: especificação OpenAPI em JSON

Para criar uma rota nova e documentá-la, siga o guia [Como criar uma rota e documentar no Swagger](docs/criando-uma-rota.md).

## Configuração do ambiente

### Pré-requisitos

- Node.js 22 ou superior, compatível com a versão utilizada no projeto.
- npm.
- Instância MongoDB acessível pela aplicação.
- Docker (opcional, para execução em containers).

### Instalação

Clone o repositório:

```bash
git clone https://github.com/Samuka100/adec_faeterj_api.git
```

Acesse a pasta:

```bash
cd adec_faeterj_api
```

Instale as dependências:

```bash
npm ci
```

Configure as variáveis de ambiente copiando `.env.example` para `.env`.

No Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

No Linux:

```bash
cp .env.example .env
```

Configure:

```env
CONNECTSTRING=sua_connection_string
DB_NAME=nome_do_banco
PORT=8080
ADMIN_BOOTSTRAP_SECRET=valor_aleatorio_com_pelo_menos_32_caracteres
```

### Executar em desenvolvimento

```bash
npm run dev
```

A API estará disponível em:

`http://localhost:8080`

### Build e testes

Executar os testes:

```bash
npm test
```

Compilar o TypeScript:

```bash
npm run build
```

Executar a aplicação compilada:

```bash
npm start
```

## Docker

O projeto possui um Dockerfile multi-stage, com estágios destinados ao desenvolvimento, compilação e execução em produção.

Construir a imagem:

```bash
docker build -f dockerfile -t adec-faeterj-api .
```

Executar o container:

```bash
docker run --rm --name adec-faeterj-api --env-file .env -p 8080:8080 adec-faeterj-api
```

## Pipeline CI/CD

A automação é realizada pelo GitHub Actions, por meio do arquivo:

`.github/workflows/ci-cd.yml`

O pipeline possui dois gatilhos principais:

**Pull Request para a branch `main`:**

1. Checkout do repositório.
2. Configuração do Node.js.
3. Instalação das dependências.
4. Build da aplicação.
5. Execução dos testes automatizados.

**Push na branch `main`:**

1. Executa novamente o build e os testes.
2. Após a aprovação, executa o job de deploy.
3. Aciona o Deploy Hook do Render.

A URL do Deploy Hook deve ser armazenada nos Secrets do GitHub com o nome:

`RENDER_DEPLOY_HOOK_URL`

## Objetivo acadêmico

Demonstrar, na prática, como automatizar a validação e a entrega de uma aplicação utilizando GitHub Actions, garantindo que alterações passem pelo processo de build e testes antes de serem disponibilizadas.

## Status

Projeto em desenvolvimento.
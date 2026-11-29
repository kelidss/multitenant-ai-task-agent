# Desafio Técnico — Desenvolvedor(a) FullStack Júnior (Foco em Backend · Python / AI)

> 🇺🇸 English version: [README.en-us.md](README.en-us.md)

## Objetivo

Você vai construir um **gerenciador de tarefas com assistente de IA**: cada usuário faz login, gerencia as próprias tarefas por uma interface React, pode pedir a um agente de IA, em linguagem natural, que cadastre tarefas por ele, e pode pedir à IA que **avalie uma tarefa e monte um plano para executá-la**.

O foco do desafio é o **backend**. Queremos avaliar sua capacidade de construir uma API limpa, validada e bem organizada, além de integrar um agente de IA a um fluxo real do produto. O frontend é mais simples e serve para mostrar que você sabe consumir a sua própria API.

Não esperamos um sistema perfeito. Preferimos **código simples, legível e bem explicado** a muitas funcionalidades pela metade. Se não conseguir terminar algo, conte no README o que faltou e como você faria.

## Stack Tecnológica

| Camada | Tecnologias |
|---|---|
| Linguagem | Python 3.11+ (`async`/`await` e type hints) |
| Framework Web | FastAPI (rotas assíncronas, `Depends`, Swagger automático) |
| Validação | Pydantic v2 |
| IA | PydanticAI (agente + tool calling) |
| Banco de Dados | PostgreSQL + SQLAlchemy 2.0 (assíncrono) + Alembic |
| Frontend | React + TypeScript (Vite). **Next.js também é aceito** |
| Infra | Docker e Docker Compose |
| Padrões | PEP8 (ruff), código e logs em inglês, commits padronizados |

## O que já vem pronto

Para você focar no que importa, o repositório já traz:

- ✅ **Docker Compose** com API, PostgreSQL e frontend (`docker compose up --build`)
- ✅ **Configurações** tipadas com `pydantic-settings` ([app/config.py](app/config.py))
- ✅ **Conexão assíncrona com o banco** ([app/core/database.py](app/core/database.py)) e dependência `get_db()` ([app/api/deps.py](app/api/deps.py))
- ✅ **Utilitários de segurança**: hash de senha (bcrypt) e criação/validação de JWT ([app/core/security.py](app/core/security.py))
- ✅ **Model `User`** pronto, para servir de referência ([app/models/user.py](app/models/user.py))
- ✅ **Alembic** configurado e um **router** v1 já registrado
- ✅ **Cliente HTTP de testes** (`async_client`) e um teste de exemplo ([tests/](tests/))
- ✅ **Esqueleto do frontend** em React + TypeScript que já compila, com cliente HTTP, telas e componentes ([frontend/](frontend/))

Cada arquivo que você precisa completar tem um comentário no topo com **"You should implement here"** explicando o que é esperado.

## Escopo do Desafio

### Parte 1: Autenticação e CRUD de Tarefas (obrigatório)

1. **Autenticação JWT**
   - `POST /v1/auth/register`: cria um usuário (senha armazenada com hash).
   - `POST /v1/auth/login`: valida as credenciais e retorna um token JWT.
   - `GET /v1/auth/me`: retorna o usuário autenticado.
   - Implemente a dependência `get_current_user()` em [app/api/deps.py](app/api/deps.py).

2. **CRUD de Tarefas** (`/v1/tasks`)
   - Criar, listar, buscar por ID, atualizar parcialmente (`PATCH`) e excluir.
   - Campos: `title`, `description`, `status` (`pending` / `in_progress` / `completed`), `priority` (`low` / `medium` / `high` / `urgent`), `department`, `created_at` e `updated_at`.
   - Validação com **schemas Pydantic v2** e `response_model` nas rotas.

3. **Isolamento por usuário** 🔒
   - Cada tarefa pertence a um usuário (`user_id`).
   - Um usuário **nunca** pode ver, alterar ou excluir tarefas de outro usuário. Acessar a tarefa de outro usuário deve retornar `404`.

4. **Banco de dados**
   - Model `Task` com SQLAlchemy 2.0 (estilo `Mapped[...]`).
   - Pelo menos **uma migration Alembic** criando as tabelas.

### Parte 2: Agente de IA com PydanticAI (obrigatório)

1. **Endpoint `POST /v1/chat`** (autenticado): recebe a mensagem do usuário e retorna a resposta do agente.
2. **Agente PydanticAI** com um system prompt claro ([app/agent/](app/agent/)).
3. **Tool `create_task`**: o agente extrai as informações da mensagem, valida com o schema Pydantic `TaskCreate` e cria a tarefa no banco **para o usuário logado**.

**Cenário esperado:** ao enviar *"Cadastre uma tarefa urgente chamada 'Revisar relatório financeiro' para o departamento Comercial"*, deve surgir uma tarefa com `priority=urgent` e `department=Comercial` para o usuário autenticado.

4. **Tratamento de erros:** se o provedor da LLM falhar, a API deve responder com um erro controlado (ex.: `503`), e não com um erro 500 genérico.

> 💡 **Você não precisa pagar por uma API de LLM.** Escolha uma opção no `.env`:
> - `LLM_MODEL=test`: modelo falso do PydanticAI, sem chave. Ele chama suas tools com dados fictícios, o que é ótimo para desenvolver.
> - `LLM_MODEL=ollama:llama3.2`: LLM local e gratuito via [Ollama](https://ollama.com).
> - `LLM_MODEL=google:gemini-3.8-flash`: Gemini, que tem plano gratuito.
> - `LLM_MODEL=openai:<modelo>`: OpenAI.
>
> Nos **testes automatizados**, use o `TestModel` do PydanticAI (veja [tests/conftest.py](tests/conftest.py)). Os testes não devem chamar uma LLM real.

### Parte 3: Assistente de Tarefas com IA (obrigatório)

Além de criar tarefas, a IA deve **ajudar o usuário a executá-las**. Nesta parte avaliamos principalmente como você trabalha com **contexto**: que informações a LLM recebe, de onde elas vêm e o que fica de fora.

1. **Endpoint `POST /v1/tasks/{task_id}/assist`** (autenticado): a IA avalia a tarefa e retorna um plano.
2. **Um segundo agente PydanticAI** ([app/agent/task_assistant.py](app/agent/task_assistant.py)), separado do agente do chat, com **saída estruturada** (`output_type`) usando o schema `TaskAssistance` ([app/schemas/assistance.py](app/schemas/assistance.py)):
   - resumo da tarefa e complexidade (`low` / `medium` / `high`);
   - estimativa de esforço em horas;
   - prioridade sugerida, com justificativa (a prioridade atual faz sentido?);
   - passos concretos e ordenados para executar a tarefa;
   - riscos e pontos de atenção;
   - perguntas de esclarecimento, quando faltar informação.
3. **Montagem do contexto** ([app/services/task_assistant_service.py](app/services/task_assistant_service.py)):
   - a tarefa é buscada no banco **filtrando pelo usuário logado** (tarefa de outro usuário retorna `404`);
   - inclua um contexto complementar **pequeno e relevante**, por exemplo até 5 outras tarefas abertas do mesmo usuário e do mesmo departamento;
   - injete esse contexto via **instruções dinâmicas** (`@agent.instructions` + `RunContext`), separado do prompt fixo;
   - não envie dados desnecessários ou sensíveis à LLM (hash de senha, e-mail, dados de outros usuários, a tabela inteira).
4. Se a tarefa tiver pouca informação (ex.: sem descrição), a IA deve **dizer isso e fazer perguntas**, em vez de inventar detalhes.
5. **Explique no README** quais informações você enviou à LLM e por quê.

### Parte 4: Frontend React (obrigatório)

O esqueleto já está em [frontend/](frontend/). Complete os pontos marcados com `TODO`:

1. **Tela de login** que salva o token e mostra os erros.
2. **Lista de tarefas** do usuário, com estados de carregando, vazio e erro.
3. **Formulário** para criar tarefas.
4. **Ações** para alterar o status e excluir tarefas.
5. **Painel de chat** com o agente de IA. Quando o agente criar uma tarefa, a lista deve ser atualizada.
6. Botão **"Pedir ajuda à IA"** em cada tarefa, abrindo o painel [TaskAssistantPanel](frontend/src/components/TaskAssistantPanel.tsx) com a avaliação e o plano de execução.

No backend, configure o **CORSMiddleware** para que o frontend consiga chamar a API (veja o `TODO` em [app/main.py](app/main.py)).

Não avaliamos design. Avaliamos **consumo da API, gerenciamento de estado e organização dos componentes**. Pode usar qualquer biblioteca (Tailwind, MUI, React Query etc.). Se preferir **Next.js**, pode substituir a pasta `frontend/`, desde que o projeto continue rodando pelo Docker Compose.

### Parte 5: Qualidade e padrões (obrigatório)

- **Testes automatizados** (pytest): pelo menos login, CRUD, isolamento entre usuários, chat e assistente de tarefas (com `TestModel`). Os arquivos em [tests/](tests/) listam os cenários sugeridos.
- **Logs estruturados** (JSON ou chave=valor) em [app/core/logging.py](app/core/logging.py). Registre pelo menos a criação de tarefas e as chamadas ao agente.
- **Documentação da API**: docstrings nas rotas e `summary`/`description` quando fizer sentido. Lembre que o Swagger é gerado a partir delas.
- **Seed** com pelo menos 2 usuários e algumas tarefas ([seed/seed_data.py](seed/seed_data.py)). Informe as credenciais no README.
- **Commits** pequenos e com mensagens claras, seguindo o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (ex.: `feat: add task CRUD endpoints`), em branches no estilo git flow (`feature/...`).
- Código passando no `ruff check .`.

### Diferenciais (opcionais)

Só faça estes itens depois de concluir o obrigatório. Eles **não são necessários** para ser aprovado.

- Tool extra no agente, por exemplo `list_tasks` (*"quais são minhas tarefas urgentes?"*).
- Cache da avaliação do assistente, para não chamar a LLM de novo enquanto a tarefa não mudar.
- Perguntas de acompanhamento sobre a mesma tarefa, mantendo o histórico da conversa (`message_history`).
- Filtros e paginação na listagem de tarefas.
- **BackgroundTasks** do FastAPI para registrar um log de auditoria quando uma tarefa for criada.
- **Redis** como cache da listagem de tarefas, com invalidação ao criar, editar ou excluir.
- Testes no frontend (Vitest + Testing Library).
- Uso de React Query ou de um gerenciador de estado.
- Pipeline de CI (GitHub Actions) rodando lint e testes.

## Critérios de Avaliação

| Critério | Peso | O que observamos |
|---|---|---|
| Backend: API e dados | 30% | Rotas assíncronas, uso de `Depends`, schemas Pydantic, models, migration, separação em camadas (rota → service → repository) |
| Agentes de IA e contexto | 25% | Organização dos agentes, clareza dos prompts, tool validada com Pydantic, saída estruturada, escolha e montagem do contexto, tratamento de erros da LLM |
| Segurança | 15% | JWT, senhas com hash, isolamento entre usuários |
| Frontend | 15% | Consumo da API, estados de carregando/erro, organização dos componentes |
| Qualidade | 15% | Testes, legibilidade, logs, README, histórico de commits |

## Questionário Técnico

Responda com suas palavras, de forma curta e direta. Não existe resposta única certa: queremos entender o seu raciocínio.

### 1. Async no FastAPI

Qual a diferença entre declarar uma rota com `async def` e com `def` no FastAPI? Em que situação usar `async def` pode **piorar** a performance?

**Resposta:** Com `async def`, a rota é executada diretamente no event loop. A cada `await` (uma query no Postgres pelo `asyncpg` ou a chamada à LLM), o loop fica livre para atender outras requisições enquanto essa espera uma operação de I/O terminar. I/O é a entrada e saída de dados, quando o programa depende de algo externo como banco, rede ou disco e passa a maior parte do tempo esperando a resposta, sem usar CPU. Com `def`, o FastAPI executa a função em uma threadpool. Código bloqueante não trava o servidor nesse caso, mas cada requisição ocupa uma thread e o pool é limitado (40 por padrão).

O `async def` piora a performance quando existe código bloqueante dentro da função sem `await`, por exemplo `time.sleep`, a biblioteca `requests`, um driver de banco síncrono ou processamento pesado de CPU. Como o event loop é um só, ele fica parado até esse código terminar e todas as outras requisições esperam junto. No projeto, o hash do bcrypt no login é um caso desse tipo, já que é processamento de CPU dentro de uma rota async. Com pouco acesso o impacto é pequeno, mas com muitas requisições o ideal seria executá-lo com `run_in_threadpool`.

### 2. Fluxo do agente

Descreva, passo a passo, o que acontece desde o momento em que o usuário envia a mensagem no chat até a tarefa ser salva no banco. Onde entra a validação do Pydantic nesse fluxo?

**Resposta:**

1. O frontend envia `POST /v1/chat` com o JWT no header e `{ "message": "..." }` no corpo.

2. O FastAPI valida o corpo com o `ChatRequest` (de 1 a 2000 caracteres, senão 422). Em paralelo, o `get_current_user` decodifica o token e carrega o usuário (401 se o token for inválido).

3. O `chat_service` monta o `AgentDeps` com a sessão do banco e o `user_id` vindo do token e chama `agent.run`, com `UsageLimits` limitando requisições e chamadas de tool para evitar loops.

4. O PydanticAI envia à LLM o prompt de sistema, a mensagem e o JSON schema das tools. Esse schema é gerado a partir dos type hints da função, que usam os mesmos tipos `Annotated` e enums da API, então a LLM já recebe os limites corretos.

5. A LLM responde pedindo a chamada de `create_task` com os campos extraídos. Antes de executar a função, o PydanticAI valida esses argumentos contra a assinatura. Se algo vier errado, como uma prioridade inexistente, o erro volta para a LLM e ela tenta de novo.

6. Dentro da tool, os dados passam pelo `TaskCreate`, uma validação explícita que também normaliza os campos (remove espaços, transforma descrição vazia em `None`). Um `ValidationError` aqui vira `ModelRetry` com a mensagem do erro, e a LLM corrige os argumentos.

7. A tool chama o mesmo `task_service.create_task` usado pela rota REST, passando o `user_id` de `ctx.deps`, e o repository grava a tarefa no banco.

8. O retorno da tool volta para a LLM, que escreve a resposta final. A API devolve um `ChatResponse` com `reply` e `created_task`, validado pelo `response_model`.

### 3. Contexto do assistente

Quais informações você enviou à LLM no assistente de tarefas e o que decidiu deixar de fora? Como essa escolha afeta a qualidade da resposta, o custo (tokens) e a privacidade do usuário?

**Resposta:** Enviei o título, a descrição, o status, a prioridade e o departamento da tarefa, há quantos dias ela está aberta e a data de hoje com o dia da semana (a data ajuda a IA a interpretar prazos citados na descrição). Junto vão até 5 outras tarefas não concluídas do mesmo usuário e departamento, ordenadas por prioridade, apenas com título, prioridade e status. Deixei de fora ids, nome e e-mail do usuário, tarefas de outros usuários, tarefas concluídas ou de outros departamentos e as descrições das tarefas relacionadas.

Para a ``qualidade``, o objetivo foi mandar o necessário para avaliar a tarefa e a carga de trabalho do setor, que é o que permite dizer se a prioridade atual faz sentido. Com menos ruído o modelo se mantém no que importa. Quando a tarefa não tem descrição, o prompt pede perguntas de esclarecimento em vez de suposições, e um `output_validator` força um retry se a resposta vier sem elas. A limitação é que, sem as descrições das relacionadas, a IA não consegue identificar dependências entre tarefas.

O ``custo`` fica previsível porque o contexto não cresce com o número de tarefas do usuário: são no máximo 5 relacionadas e sem descrição, então o volume de tokens é praticamente o mesmo para quem tem 10 ou 1000 tarefas.

Quanto à privacidade, nenhum dado de identificação pessoal é enviado ao provedor da LLM, apenas o conteúdo das tarefas do próprio usuário, buscadas sempre com o filtro do usuário logado. Os logs também não registram o texto das tarefas nem das mensagens.

### 4. Segurança com IA

Por que o `user_id` usado pela tool deve vir do contexto da requisição (`ctx.deps`) e não de um parâmetro preenchido pela LLM? O que poderia dar errado no segundo caso?

**Resposta:** O `user_id` em `ctx.deps` vem do JWT, que foi validado pelo servidor, então ele é a única fonte confiável de quem está fazendo a requisição. A LLM não é uma fonte confiável para isso, porque ela segue o texto que recebe. Se o `user_id` fosse um parâmetro da tool, o usuário poderia simplesmente pedir "crie essa tarefa para o usuário 2" ou "liste as tarefas do usuário 5". Um prompt injection escondido na descrição de uma tarefa teria o mesmo efeito, e o modelo também pode alucinar um id sem ninguém pedir. O resultado seria ler ou criar tarefas em nome de outra pessoa, ou seja, uma falha de IDOR explorada através da IA. A regra de 404 da API não protegeria nada nesse cenário, já que a própria tool estaria informando ao service que o dono é outro usuário. Usando `ctx.deps`, o parâmetro nem existe no schema da tool, então a LLM não tem como alterá-lo e o isolamento não depende de o modelo seguir o prompt.

### 5. Próximos passos

Se você tivesse mais uma semana, o que melhoraria ou adicionaria no projeto? Por quê?

**Resposta:** A primeira coisa seria o histórico da conversa, salvando o `message_history` por usuário. Hoje cada mensagem do chat é tratada de forma isolada, então um pedido como "muda essa para urgente" logo depois de criar uma tarefa não funciona, e isso é algo que o usuário espera de um chat.

Em seguida eu melhoraria a resiliência na integração com a LLM, com retry com backoff e um modelo reserva (`FallbackModel`) para quando o provedor responde 503. Isso aconteceu com frequência com o Gemini durante o desenvolvimento. Junto disso, trataria o caso em que a tarefa é criada e a LLM falha logo depois, que hoje retorna erro mesmo com a tarefa já salva.

Também adicionaria cache da avaliação no backend, usando id e `updated_at` da tarefa como chave, para evitar gasto de tokens e espera quando a tarefa não mudou, e streaming na resposta do chat, já que alguns segundos sem retorno nenhum passam a impressão de que travou.

Com o tempo que sobrasse: testes no frontend, rate limit por usuário nas rotas de IA (que são as que geram custo) e mover o bcrypt para a threadpool.

## Como Executar

### Pré-requisitos

- Docker e Docker Compose
- (Opcional) Python 3.11+ e Node.js 20+ para rodar fora do Docker

### Com Docker Compose (recomendado)

```bash
cp .env.example .env
docker compose up --build
```

| Serviço | URL |
|---|---|
| API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |
| Frontend | http://localhost:5173 |
| PostgreSQL | `localhost:5433` (mude com `POSTGRES_HOST_PORT` se a porta estiver ocupada) |

Comandos úteis com os containers rodando:

```bash
docker compose exec api alembic revision --autogenerate -m "create users and tasks tables"
docker compose exec api alembic upgrade head
docker compose exec api python -m seed.seed_data
docker compose exec api pytest -v
docker compose exec api ruff check .
```

### Localmente (sem Docker para a API)

```bash
# Suba apenas o banco
docker compose up db -d

# No .env, aponte para a porta exposta:
# DATABASE_URL=postgresql+asyncpg://app:app@localhost:5433/desafio

python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt

alembic upgrade head
python -m seed.seed_data
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Estrutura do Projeto

```
app/
├── main.py                  # Entrypoint FastAPI (TODO: CORS e logging)
├── config.py                # ✅ Configurações (pydantic-settings)
├── api/
│   ├── deps.py              # ✅ get_db · TODO: get_current_user
│   └── v1/
│       ├── router.py        # ✅ Agregador de rotas
│       └── endpoints/       # TODO: auth, tasks, chat
├── core/
│   ├── database.py          # ✅ AsyncEngine e session factory
│   ├── security.py          # ✅ JWT e hash de senha
│   └── logging.py           # TODO: logs estruturados
├── models/                  # ✅ User · TODO: Task
├── schemas/                 # TODO: schemas Pydantic
├── repositories/            # TODO: acesso a dados
├── services/                # TODO: regras de negócio
└── agent/                   # TODO: agente do chat, assistente de tarefas, tools e prompts
frontend/
└── src/
    ├── api/                 # ✅ client.ts · TODO: auth, tasks, chat
    ├── pages/               # Login e Tarefas
    ├── components/          # TaskForm, TaskList, ChatPanel, TaskAssistantPanel
    └── types.ts             # Tipos espelhando os schemas da API
tests/                       # ✅ conftest + exemplo · TODO: demais testes
seed/                        # TODO: dados iniciais
```

## Entrega

1. Crie um repositório **público** no GitHub a partir deste projeto.
2. Atualize este README com:
   - as **credenciais do seed**;
   - as **respostas do questionário**;
   - as decisões que você tomou e o que ficou de fora (se for o caso).
3. Envie o link do repositório.

## Solução

Gerenciador de tarefas multiusuário com dois agentes de IA (PydanticAI): um **chat** que cadastra e lista tarefas a partir de linguagem natural, e um **assistente** que avalia uma tarefa e devolve um plano de execução estruturado.

### Como rodar

```bash
cp .env.example .env
docker compose up --build # as migrations rodam sozinhas ao subir a API
docker compose exec api python -m seed.seed_data # usuários e tarefas de exemplo
```

Frontend em http://localhost:5173 
Swagger em http://localhost:8000/docs

Com `LLM_MODEL=test` tudo funciona sem chave (o modelo falso chama as tools com dados fictícios). Para respostas reais, usei o Gemini (plano gratuito):

```env
LLM_MODEL=google:gemini-3.5-flash-lite
GOOGLE_API_KEY=chave 
# https://aistudio.google.com/apikey
```

> Escolhi o `gemini-3.5-flash-lite` porque, nos testes, os modelos `flash` estavam recusando chamadas por alta demanda no plano gratuito. Qualquer modelo suportado pelo PydanticAI funciona trocando só o `LLM_MODEL`.

Testes e lint:

```bash
docker compose exec api pytest -v   
docker compose exec api ruff check .
```

### Credenciais do seed

| E-mail | Senha | Tarefas |
|---|---|---|
| `ana@example.com` | `password123` | 6 (Financeiro e Comercial) |
| `bruno@example.com` | `password123` | 5 (Comercial e TI) |

O seed é idempotente (só cria o que falta, nunca apaga) e foi pensado para a demo: todos os status e prioridades aparecem, a Ana tem várias tarefas abertas no Financeiro (o assistente recebe tarefas relacionadas), *"Atualizar planilha de orçamento 2027"* não tem descrição (a IA faz perguntas) e o Bruno tem uma tarefa parecida com a da Ana, para mostrar que nada vaza entre usuários.

### Arquitetura

```mermaid
flowchart LR
    FE["Frontend React<br/>(React Query)"] -->|"HTTP + JWT"| R1 & R2 & R3

    subgraph API["app/api · rotas finas"]
        R1["/v1/auth"]
        R2["/v1/tasks"]
        R3["/v1/chat"]
    end

    subgraph SVC["app/services · regras de negócio"]
        AS["auth_service"]
        TS["task_service"]
        CS["chat_service"]
        TAS["task_assistant_service"]
    end

    subgraph AG["app/agent · PydanticAI"]
        CA["Agente do chat<br/>tools: create_task, list_tasks"]
        TA["Assistente de tarefas<br/>saída: TaskAssistance"]
    end

    subgraph REPO["app/repositories · sempre filtra por user_id"]
        UR["user_repository"]
        TR["task_repository"]
    end

    R1 --> AS --> UR
    R2 -->|CRUD| TS --> TR
    R2 -->|"/assist"| TAS
    R3 --> CS --> CA
    CA -->|"tools usam o mesmo service da API"| TS
    TAS -->|"tarefa + até 5 relacionadas"| TR
    TAS --> TA
    CA -->|"prompt + mensagem"| LLM[("LLM<br/>Gemini ou test")]
    TA -->|"prompt + contexto mínimo"| LLM
    UR --> DB[("PostgreSQL")]
    TR --> DB
```

O `user_id` vem sempre do JWT (`get_current_user`) e desce até o repository; a LLM nunca escolhe de quem são os dados.

- **`app/api`**: rotas finas, `Depends` com aliases `Annotated` (`CurrentUser`, `DbSession`), `response_model`, `summary` e docstrings para o Swagger.
- **`app/services`**: regras de negócio. Lançam erros de domínio (`TaskNotFoundError`, `AIServiceError`...) que *exception handlers* em `main.py` convertem em HTTP; os services não conhecem HTTP.
- **`app/repositories`**: só acesso a dados. Toda query de tarefa filtra por `user_id`.
- **`app/agent`**: os dois agentes, as tools, os prompts e as dependências de runtime.

### Decisões

**Autenticação e segurança**
- Login no formato OAuth2 (`username` = e-mail), para o botão *Authorize* do Swagger funcionar.
- E-mail normalizado no cadastro e no login.
- O login devolve o mesmo erro para e-mail inexistente, senha errada e usuário inativo, para não revelar quais e-mails existem.
- Tarefa de outro usuário responde **404** (e não 403), para não revelar que ela existe. O isolamento fica no repository, então vale para a API e para os agentes.

**Dados**
- `status` e `priority` são `VARCHAR` com `CHECK` no banco (`Enum(native_enum=False)`): os mesmos enums Python dos schemas, sem o problema de `ALTER TYPE` do enum nativo do Postgres ao adicionar valores.
- `department` é texto livre (1–100 caracteres), para aceitar qualquer departamento que a IA extrair.
- `PATCH` altera só os campos enviados (`exclude_unset`); `description: null` limpa a descrição, os outros campos não aceitam `null`.
- Listagem paginada (`{items, total, skip, limit}`) com filtros `status` e `priority`.
- Os limites de título, descrição e departamento são tipos `Annotated` reutilizados pela API **e** pelas tools do agente, então a LLM recebe no JSON schema os mesmos limites da API.

**Agente do chat (`app/agent/agent.py`, `tools.py`)**
- `create_task_tool` recebe os campos extraídos e valida **explicitamente** com `TaskCreate`. Se a validação falhar, devolve `ModelRetry` com o erro, e a LLM corrige os argumentos.
- `list_tasks_tool` (diferencial) envia à LLM só título, status, prioridade e departamento.
- `user_id` e sessão do banco vêm de `ctx.deps` (do JWT), nunca de argumentos preenchidos pela LLM.
- Limites por mensagem (`UsageLimits`: 6 requisições, 5 chamadas de tool) contra loops e custo.
- `defer_model_check=True`: chave faltando não derruba a API na inicialização, vira erro controlado.

**Falhas da LLM** (`app/services/ai_errors.py`, compartilhado pelos dois agentes)

| Situação | HTTP |
|---|---|
| Provedor fora, rate limit, chave inválida ou ausente | 503 |
| Resposta inválida da LLM ou retries esgotados | 502 |
| Timeout (`LLM_TIMEOUT_SECONDS`, padrão 30 s) | 504 |

O detalhe técnico vai só para o log; o cliente recebe uma mensagem genérica.

**Prompts em inglês**: o desafio pede código em inglês e o prompt é código. Além disso, os modelos costumam seguir regras escritas em inglês com mais consistência, principalmente os menores. O idioma da **resposta** é controlado à parte (o idioma do usuário no chat, o da tarefa no assistente), e os exemplos de mapeamento ficaram em português ("urgente" → `urgent`, "para o Comercial" → `Comercial`).

**Logs** em JSON (formatter próprio, sem dependência). Eventos: `user_registered`, `login_succeeded/failed`, `task_created/updated/deleted`, `agent_tool_called`, `agent_call_succeeded/failed` (com duração, tokens e erro mapeado). O texto das mensagens e das tarefas **não** é logado, porque pode conter dados pessoais.

**Testes**: banco separado (`desafio_test`, criado automaticamente), uma transação por teste com rollback no final (`join_transaction_mode="create_savepoint"`). Os agentes são testados com `TestModel` (fluxo genérico) e `FunctionModel` (cenário exato do enunciado, retry após argumentos inválidos, falhas 502/503/504 e inspeção do contexto enviado).

**Frontend**: React Query para o estado do servidor. Criar, editar, excluir ou o chat criar uma tarefa invalida a chave `['tasks']` e a lista recarrega. Mudar o status (arrastando o card ou pelo menu) é uma atualização otimista: o card muda na hora e volta se a API falhar. A avaliação da IA usa como chave o `updated_at` da tarefa, então reabrir o painel de uma tarefa que não mudou não chama a LLM de novo. Qualquer 401 faz logout num ponto só, e o cache é limpo no logout.

A tela principal é um quadro Kanban por status (com alternância para lista), barra lateral com os departamentos como filtro, busca por título (atalho `/`) e um resumo com progresso e urgências. O chat fica num painel lateral que mantém a conversa ao fechar. Clicar numa tarefa abre o detalhe para editar todos os campos, e dali sai a análise da IA, que permite aplicar a prioridade sugerida sem gerar uma nova chamada. CSS puro com variáveis, ícones `lucide-react`.

Dois nomes mudaram em relação ao esqueleto: o botão "Pedir ajuda à IA" virou **"Analisar com IA"** (no menu de cada card, na lista e no detalhe da tarefa) e o `TaskAssistantPanel` virou `TaskAssistancePanel`, um painel lateral em vez de modal. O login tem um botão para entrar com a conta de demonstração do seed.

**Commits e branches**: Conventional Commits em partes pequenas. As duas primeiras features (logs/CORS e autenticação) passaram por `feature/*` com pull request. Depois optei por commitar direto na `main`, porque trabalhei sozinha e em sequência e as branches só adicionavam merges sem revisão de outra pessoa. A CI (`.github/workflows/ci.yml`) roda em todo push e pull request: `ruff`, `pytest` com Postgres, e checagem de tipos, lint e build do frontend.

### 🧠 Contexto enviado à LLM no assistente de tarefas

Montado em `app/services/task_assistant_service.py` e injetado por instruções dinâmicas (`@task_assistant.instructions`), separado do prompt fixo (`TASK_ASSISTANT_PROMPT`).

| Enviado | Por quê |
|---|---|
| Título, descrição, status, prioridade atual e departamento da tarefa | É o que a IA precisa avaliar |
| Há quantos dias a tarefa está aberta e a data de hoje (com dia da semana) | Ajuda a julgar urgência e prazos citados na descrição |
| Até **5** outras tarefas **não concluídas** do **mesmo usuário e departamento**, só com título, prioridade e status (mais urgentes primeiro) | Permite dizer se a prioridade faz sentido diante da carga de trabalho do setor |

| Deixado de fora | Por quê |
|---|---|
| Ids, nome, e-mail e hash de senha do usuário | Não ajudam na análise e são dados sensíveis |
| Tarefas de outros usuários | Isolamento: a tarefa é buscada filtrando pelo usuário logado (outra = 404, e a LLM nem é chamada) |
| Tarefas concluídas e de outros departamentos | Pouco relevantes; só aumentariam tokens e ruído |
| Descrições das tarefas relacionadas | Título e prioridade bastam para comparar; descrição multiplicaria os tokens e exporia mais dados |

Quando a tarefa não tem descrição, o contexto diz `(not provided)`, o prompt manda fazer perguntas em vez de inventar, e um `@output_validator` **garante** isso: se a resposta vier sem `clarifying_questions`, o PydanticAI pede um retry ao modelo. O prompt também manda tratar o conteúdo das tarefas como dado, não como instrução (proteção básica contra *prompt injection*). Os testes verificam o que entra e o que não entra no contexto.

### O que ficou de fora e limitações conhecidas

- **Diferenciais não feitos**: cache persistente da avaliação no backend (existe só no frontend, via React Query), histórico de conversa (`message_history`), `BackgroundTasks` para auditoria, Redis e testes do frontend. Feitos: tool `list_tasks`, filtros e paginação, React Query e CI no GitHub Actions.
- Se a LLM criar a tarefa e falhar logo depois, a tarefa fica salva, mas a resposta é 50x. Uma solução seria registrar a falha e devolver a tarefa criada junto com o erro.
- O frontend carrega até 100 tarefas (sem controles de paginação na tela).
- O `JWT_SECRET_KEY` do `.env.example` é só um exemplo; em produção ele deve ser um segredo aleatório de 32+ bytes (o `.env.example` mostra como gerar). Os testes usam uma chave própria.
- As poucas linhas que o Alembic imprime na subida saem em texto, não em JSON.

### Checklist

- [x] Autenticação JWT (register, login, me)
- [x] CRUD de tarefas com isolamento por usuário
- [x] Migration Alembic
- [x] Agente PydanticAI com a tool `create_task`
- [x] Assistente de tarefas com saída estruturada e contexto explicado no README
- [x] Frontend: login, lista, criação, ações, chat e ajuda da IA
- [x] Testes automatizados (incluindo chat e assistente com `TestModel`)
- [x] Logs estruturados
- [x] Seed com credenciais documentadas
- [x] Questionário respondido

Boa sorte! 🚀

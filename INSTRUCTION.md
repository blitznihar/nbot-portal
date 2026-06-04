# INSTRUCTION.md

# Agent Portal Agentic AI PoC

Version: 1.1  
Status: Approved Baseline Architecture  
Primary implementation target: Coding Agent in VS Code, such as Codex

---

## Project Objective

Build a complete local Dockerized PoC for an insurance Agent Portal and Agentic AI chatbot named **Ask Nbot**.

The PoC must replicate the current Agent Portal in a lightweight way, then add Agentic AI on top.

The system must support:

1. Traditional portal UI flows.
2. Natural-language chatbot interaction.
3. Direct REST invocation of each agent.
4. A2A invocation between Master Agent and Specialized Agents.
5. MCP tool invocation for reusable, independently testable domain tools.
6. Local Docker Compose execution with internal service networking and external localhost ports.

---

## Required Behavioral Guidelines For Coding Agents

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" -> "Write tests for invalid inputs, then make them pass"
- "Fix the bug" -> "Write a test that reproduces it, then make it pass"
- "Refactor X" -> "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```text
1. [Step] -> verify: [check]
2. [Step] -> verify: [check]
3. [Step] -> verify: [check]
```

Strong success criteria let you loop independently. Weak criteria like "make it work" require clarification.

These guidelines are working if: fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

---

## Approved Technology Stack

### Frontend

- React
- TypeScript
- Vite
- TanStack Router
- TanStack Query
- Tailwind CSS
- shadcn/ui

### Backend

- Node.js
- TypeScript
- Fastify
- Zod
- Pino

### Agentic AI

- LangGraph.js for Master Agent orchestration
- `@a2a-js/sdk` for Agent-to-Agent communication
- `@modelcontextprotocol/sdk` for MCP servers/tools
- Docker AI / Docker Model Runner compatible local LLM endpoint for grounded response shaping
- OpenAI-style chat completions endpoint at `/chat/completions`
- User-selectable local model per chat request

### Data

- MongoDB 7 for New Business and Inforce mock data
- MySQL 8 for Commission mock data
- Local JSON or mock CMS index for Forms
- Redis optional for cache/session/trace correlation

### Testing

- Vitest
- Fastify inject for API tests
- Playwright for UI/E2E tests

### Runtime

- Docker Compose
- pnpm workspace
- TypeScript-only monorepo

### Docker AI / Local LLM

- Host Docker AI TCP port: `12345`
- Host OpenAI-compatible base URL: `http://localhost:12434/engines/v1`
- Container OpenAI-compatible base URL: `http://host.docker.internal:12434/engines/v1`
- Default model: `ai/gpt-oss:latest`
- Required selectable models:
  - `ai/gpt-oss:latest`
  - `docker.io/ai/ministral3:14B`
  - `docker.io/ai/qwen3-vl:latest`
  - `docker.io/ai/gemma4:latest`

---

## Non-Negotiable Architecture Rules

1. Use TypeScript only.
2. Use Fastify for REST APIs.
3. Master Agent must communicate with Specialized Agents through A2A only.
4. Master Agent must not directly call MongoDB, MySQL, or MCP tools.
5. Specialized Agents own their domain logic and MCP tools.
6. Specialized Agents may call domain APIs/data stores through their own tool/service layer.
7. Every Specialized Agent must expose Direct REST API, A2A endpoint, and MCP interface.
8. All URLs and ports must come from `.env` files.
9. `.env` must not be committed.
10. `.env.example` must be committed.
11. Business APIs and data stores remain the source of truth.
12. LLM output must be grounded in tool/agent responses.
13. Responses involving policy, customer, or commission data must include source information.
14. Docker AI must be used only after grounded A2A/domain responses are available.
15. Docker AI must not replace source-of-truth business APIs or Specialized Agent domain logic.
16. If Docker AI is unavailable or returns no usable final text, Master Agent must fall back to the deterministic grounded response.
17. The selected chat model must be passed from Web UI to API Gateway to Master Agent.

---

## Required Repository Structure

```text
agent-portal-poc/
  README.md
  INSTRUCTION.md
  .gitignore
  .env.example
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
  docker-compose.yml

  apps/
    web/
      .env.example
      package.json
      Dockerfile
      src/
        main.tsx
        routes/
        components/
        features/
        chatbot/
        api-client/

    api-gateway/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        config/
        routes/
          health.routes.ts
          newBusiness.routes.ts
          inforce.routes.ts
          commissions.routes.ts
          forms.routes.ts
          chat.routes.ts
        services/
        clients/
        tests/

  agents/
    master-agent/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        graph/
          state.ts
          planner.node.ts
          router.node.ts
          orchestrator.node.ts
          validator.node.ts
          responder.node.ts
        a2a/
          client.ts
        routes/
          health.routes.ts
          invoke.routes.ts
        tests/

    new-business-agent/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        domain/
        api/
        a2a/
        mcp/
        routes/
        tests/

    inforce-agent/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        domain/
        api/
        a2a/
        mcp/
        routes/
        tests/

    commission-agent/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        domain/
        api/
        a2a/
        mcp/
        routes/
        tests/

    forms-agent/
      package.json
      Dockerfile
      src/
        index.ts
        app.ts
        domain/
        api/
        a2a/
        mcp/
        routes/
        tests/

  packages/
    shared-types/
    shared-schemas/
    shared-a2a/
    shared-mcp/
    shared-utils/

  data/
    mongo-seed/
      customers.json
      submitted-policies.json
      inforce-policies.json
    mysql-seed/
      001_commissions.sql
    forms-seed/
      forms.json

  docs/
    architecture/
      Agent_Portal_Agentic_AI_PoC.drawio
      Agent_Portal_Agentic_AI_PoC.svg
    ARCHITECTURE_DECISIONS.md
    API_CONTRACTS.md
    TESTING.md
```

---

## Required Architecture Diagram Artifacts

Create these files:

```text
docs/architecture/Agent_Portal_Agentic_AI_PoC.drawio
docs/architecture/Agent_Portal_Agentic_AI_PoC.svg
```

The draw.io file is the editable source. The SVG file is the README-rendered export. The diagram must show:

- Browser / Agent User
- TanStack web portal
- Fastify API Gateway
- Master Agent with LangGraph.js
- Docker AI / local LLM response shaping
- New Business Agent
- Inforce Agent
- Commission Agent
- Forms Agent
- A2A communication from Master Agent to Specialized Agents
- MCP interfaces exposed by each Specialized Agent
- MongoDB
- MySQL
- Forms mock CMS/index
- Redis optional
- Docker internal URLs
- External localhost ports
- Host Docker AI URL and container Docker AI URL
- Shared TypeScript packages
- `.env` based configuration

The diagram must clearly distinguish:

- REST calls
- A2A calls
- MCP/tool calls
- database calls
- local LLM response-shaping calls
- shared contract usage

---

## Required README.md

Create a detailed root `README.md` file.

The README must include:

1. Project title.
2. Purpose of the PoC.
3. Architecture overview.
4. Rendered SVG architecture diagram.
5. Technology stack.
6. Repository structure.
7. Service list and ports.
8. Environment setup.
9. Docker AI / local LLM setup.
10. How to run locally.
11. How to seed data.
12. How to test.
13. How to call each service independently.
14. How to test Direct Agent API.
15. How to test A2A endpoint.
16. How to test MCP tools.
17. How Ask Nbot works.
18. Troubleshooting section.
19. Definition of done.

README must explicitly document both:

- External URLs using `localhost`
- Internal Docker URLs using service names
- Docker AI host URL and container URL
- Local LLM model selector values

---

## Required Service Ports

| Service | Internal URL | External URL |
|---|---|---|
| Web Portal | `http://web-portal:3000` | `http://localhost:3000` |
| API Gateway | `http://api-gateway:8080` | `http://localhost:8080` |
| Master Agent | `http://master-agent:8100` | `http://localhost:8100` |
| New Business Agent | `http://new-business-agent:8110` | `http://localhost:8110` |
| Inforce Agent | `http://inforce-agent:8120` | `http://localhost:8120` |
| Commission Agent | `http://commission-agent:8130` | `http://localhost:8130` |
| Forms Agent | `http://forms-agent:8140` | `http://localhost:8140` |
| MongoDB | `mongodb://mongo:27017` | `mongodb://localhost:27017` |
| MySQL | `mysql:3306` | `localhost:3306` |
| Redis | `redis:6379` | `localhost:6379` |

---

## Required Root .env.example

Create a root `.env.example` file and commit it.

```bash
NODE_ENV=development
LOG_LEVEL=info

WEB_PORT=3000
API_GATEWAY_PORT=8080
MASTER_AGENT_PORT=8100
NEW_BUSINESS_AGENT_PORT=8110
INFORCE_AGENT_PORT=8120
COMMISSION_AGENT_PORT=8130
FORMS_AGENT_PORT=8140
MONGO_PORT=27017
MYSQL_PORT=3306
REDIS_PORT=6379

WEB_PORTAL_EXTERNAL_URL=http://localhost:3000
API_GATEWAY_EXTERNAL_URL=http://localhost:8080
MASTER_AGENT_EXTERNAL_URL=http://localhost:8100
NEW_BUSINESS_AGENT_EXTERNAL_URL=http://localhost:8110
INFORCE_AGENT_EXTERNAL_URL=http://localhost:8120
COMMISSION_AGENT_EXTERNAL_URL=http://localhost:8130
FORMS_AGENT_EXTERNAL_URL=http://localhost:8140

API_GATEWAY_INTERNAL_URL=http://api-gateway:8080
MASTER_AGENT_INTERNAL_URL=http://master-agent:8100
NEW_BUSINESS_AGENT_INTERNAL_URL=http://new-business-agent:8110
INFORCE_AGENT_INTERNAL_URL=http://inforce-agent:8120
COMMISSION_AGENT_INTERNAL_URL=http://commission-agent:8130
FORMS_AGENT_INTERNAL_URL=http://forms-agent:8140

NEW_BUSINESS_AGENT_A2A_URL=http://new-business-agent:8110/a2a/tasks
INFORCE_AGENT_A2A_URL=http://inforce-agent:8120/a2a/tasks
COMMISSION_AGENT_A2A_URL=http://commission-agent:8130/a2a/tasks
FORMS_AGENT_A2A_URL=http://forms-agent:8140/a2a/tasks

MONGO_URL=mongodb://mongo:27017/agent_portal
MONGO_EXTERNAL_URL=mongodb://localhost:27017/agent_portal
MONGO_SEED_DIR=/app/data/mongo-seed

MYSQL_HOST=mysql
MYSQL_PORT_INTERNAL=3306
MYSQL_DATABASE=agent_portal
MYSQL_USER=agent
MYSQL_PASSWORD=agentpass
MYSQL_ROOT_PASSWORD=rootpass
MYSQL_EXTERNAL_HOST=localhost
MYSQL_EXTERNAL_PORT=3306
MYSQL_SEED_DIR=/app/data/mysql-seed

REDIS_URL=redis://redis:6379
REDIS_EXTERNAL_URL=redis://localhost:6379

FORMS_SEED_FILE=/app/data/forms-seed/forms.json

OPENAI_API_KEY=
LLM_MODEL=gpt-4.1-mini

DOCKER_AI_TCP_PORT=12345
LOCAL_LLM_BASE_URL=http://localhost:12434/engines/v1
LOCAL_LLM_DOCKER_BASE_URL=http://host.docker.internal:12434/engines/v1
LOCAL_LLM_MODEL=ai/gpt-oss:latest
LOCAL_LLM_MODELS=ai/gpt-oss:latest,docker.io/ai/ministral3:14B,docker.io/ai/qwen3-vl:latest,docker.io/ai/gemma4:latest
LOCAL_LLM_TIMEOUT_MS=15000
```

---

## Required Frontend .env.example

Create:

```text
apps/web/.env.example
```

Content:

```bash
VITE_API_BASE_URL=http://localhost:8080
VITE_APP_NAME=Ask Nbot Agent Portal PoC
VITE_LOCAL_LLM_MODEL=ai/gpt-oss:latest
VITE_LOCAL_LLM_MODELS=ai/gpt-oss:latest,docker.io/ai/ministral3:14B,docker.io/ai/qwen3-vl:latest,docker.io/ai/gemma4:latest
```

---

## Required .gitignore

Create a detailed `.gitignore`.

```gitignore
# dependencies
node_modules/
.pnpm-store/

# build outputs
dist/
build/
.out/
.next/
.turbo/
.nx/
coverage/
coverage-final.json
*.tsbuildinfo

# env files
.env
.env.*
!.env.example
!apps/**/.env.example
!agents/**/.env.example

# logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# testing
playwright-report/
test-results/
.vitest/

# docker local data
mongodb-data/
mysql-data/
redis-data/
.docker/
Dockerfile.local

# OS/editor
.DS_Store
Thumbs.db
.vscode/
!.vscode/extensions.json
!.vscode/settings.json
.idea/

# temporary files
tmp/
temp/
*.tmp
*.swp
*.swo

# generated artifacts
*.bak
*.backup

# secrets and credentials
*.pem
*.key
*.crt
*.p12
*.pfx
secrets/
```

---

## Required Root README.md Outline

Use the following structure for README.md:

```markdown
# Agent Portal Agentic AI PoC

## Overview

## Architecture

## Technology Stack

## Repository Structure

## Services And Ports

## Prerequisites

## Environment Setup

## Running Locally

## Seeding Data

## Health Checks

## Testing Portal APIs

## Testing Ask Nbot

## Testing Specialized Agents Directly

## Testing A2A Calls

## Testing MCP Tools

## Docker Networking Notes

## Troubleshooting

## Definition Of Done
```

---

## Required Docker Compose Behavior

`docker-compose.yml` must:

1. Define one bridge network: `agent-portal-net`.
2. Expose every service externally for independent testing.
3. Use internal Docker service names for service-to-service communication.
4. Load variables from root `.env`.
5. Start MongoDB and MySQL before dependent services.
6. Mount seed folders into database containers.
7. Pass `LOCAL_LLM_DOCKER_BASE_URL` to Master Agent as `LOCAL_LLM_BASE_URL` in Docker Compose.
8. Add `host.docker.internal:host-gateway` or equivalent host mapping so containers can reach Docker AI on the host.

Required services:

- web-portal
- api-gateway
- master-agent
- new-business-agent
- inforce-agent
- commission-agent
- forms-agent
- mongo
- mysql
- redis

---

## Standard Agent Endpoints

Every Specialized Agent must expose:

```text
GET  /health
GET  /metadata
POST /api/invoke
POST /a2a/tasks
GET  /mcp/tools
POST /mcp/tools/:toolName
```

Master Agent must expose:

```text
GET  /health
GET  /metadata
POST /api/invoke
```

Master Agent `/metadata` must include local LLM configuration metadata:

```json
{
  "localLlm": {
    "baseUrl": "http://localhost:12434/engines/v1",
    "tcpPort": "12345",
    "defaultModel": "ai/gpt-oss:latest",
    "availableModels": [
      "ai/gpt-oss:latest",
      "docker.io/ai/ministral3:14B",
      "docker.io/ai/qwen3-vl:latest",
      "docker.io/ai/gemma4:latest"
    ]
  }
}
```

API Gateway must expose:

```text
GET  /health
GET  /api/new-business/policies
GET  /api/new-business/policies/:policyNumber
GET  /api/inforce/policies
GET  /api/inforce/policies/:policyNumber
GET  /api/commissions
GET  /api/commissions/policy/:policyNumber
GET  /api/forms/search?q=
POST /api/chat
```

`POST /api/chat` must accept an optional model:

```json
{
  "message": "What is the status of policy NB1001 and when will I receive commission?",
  "model": "ai/gpt-oss:latest",
  "context": {
    "agentId": "A100"
  }
}
```

---

## Health Endpoint Standard

All services must return:

```json
{
  "service": "new-business-agent",
  "status": "ok",
  "version": "0.1.0",
  "timestamp": "2026-06-03T00:00:00.000Z"
}
```

---

## Sample Test Commands Required In README

### Start all services

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env
pnpm install
docker compose up --build
```

### API Gateway health

```bash
curl http://localhost:8080/health
```

### Master Agent health

```bash
curl http://localhost:8100/health
```

### New Business Agent direct API

```bash
curl -X POST http://localhost:8110/api/invoke \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is the status of NB1001?",
    "context": {
      "agentId": "A100"
    }
  }'
```

### New Business Agent A2A

```bash
curl -X POST http://localhost:8110/a2a/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "taskId": "task-001",
    "intent": "getPolicyStatus",
    "input": {
      "policyNumber": "NB1001"
    },
    "context": {
      "agentId": "A100"
    }
  }'
```

### New Business MCP tool

```bash
curl -X POST http://localhost:8110/mcp/tools/getPolicyStatus \
  -H "Content-Type: application/json" \
  -d '{
    "policyNumber": "NB1001",
    "agentId": "A100"
  }'
```

### Ask Nbot through API Gateway

```bash
curl -X POST http://localhost:8080/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is the status of policy NB1001 and when will I receive commission?",
    "model": "ai/gpt-oss:latest",
    "context": {
      "agentId": "A100"
    }
  }'
```

---

## Required Mock Data

Create realistic sample data for:

- Customers
- Submitted policies
- Inforce policies
- Commissions
- Forms

Minimum records:

- 5 customers
- 5 submitted policies
- 5 inforce policies
- 5 commission records
- 10 forms

---

## Required Demo Scenario

The following query must work end-to-end:

```text
What is the status of policy NB1001 and when will I receive commission?
```

Expected flow:

```text
TanStack UI
-> API Gateway /api/chat
-> Master Agent
-> LangGraph planner
-> A2A New Business Agent
-> A2A Commission Agent
-> MCP/domain tools
-> response validation
-> Docker AI local LLM response shaping
-> final answer
```

Final answer must include:

- Policy status
- Pending requirements if any
- Commission status if found
- Payment date if available
- Source systems used
- Clear limitation if data is missing

---

## Required Additional Ask Nbot Scenarios

The chatbot must also answer aggregate, non-policy-number questions:

```text
how many policies I have been working on from new business perspective ?
```

Expected behavior:

- Route to New Business Agent.
- Use submitted policies source data.
- Return a count of submitted new business policies.
- Include source system metadata.

```text
what would be my total commisions pending
```

Expected behavior:

- Tolerate common misspelling of `commissions`.
- Route to Commission Agent.
- Calculate total pending commission amount.
- Return pending record count and total amount.
- Include source system metadata.

---

## Definition Of Done

A feature is complete only when:

1. TypeScript compiles.
2. Unit tests pass.
3. Integration tests pass where applicable.
4. Docker Compose starts successfully.
5. Health endpoint works.
6. README instructions remain accurate.
7. No hardcoded service URLs exist.
8. No `.env` secrets are committed.
9. `.env.example` is updated when configuration changes.
10. The relevant direct REST, A2A, or MCP endpoint can be tested independently.
11. Docker AI model selector values are documented and configurable.
12. SVG architecture diagram is rendered in README and kept alongside the draw.io source.
13. Aggregate Ask Nbot questions work without requiring a policy number.

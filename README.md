# Agent Portal Agentic AI PoC

## Overview

This repository is a local Dockerized proof of concept for an insurance Agent Portal and an Agentic AI chatbot named **Ask Nbot**.

The PoC keeps traditional portal workflows available through a React web app and Fastify API Gateway, then adds a Master Agent that plans user requests and calls Specialized Agents through A2A endpoints only. Specialized Agents own their domain logic and expose independently testable Direct REST, A2A, and MCP-style tool endpoints.

## Architecture

![Agent Portal Agentic AI PoC architecture](docs/architecture/Agent_Portal_Agentic_AI_PoC.svg)

```text
Browser / Agent User
  -> TanStack Web Portal
  -> Fastify API Gateway
  -> Master Agent with LangGraph.js planner/orchestrator/validator/responder
  -> A2A calls to Specialized Agents
  -> Specialized Agent MCP/domain tools
  -> MongoDB / MySQL / Forms Index mock sources
  -> Docker AI local LLM response shaping after grounded data is returned
```

The Master Agent does not call databases or MCP tools directly. It talks to Specialized Agents through A2A task URLs configured in `.env`.

The editable draw.io diagram and exported SVG live at:

```text
docs/architecture/Agent_Portal_Agentic_AI_PoC.drawio
docs/architecture/Agent_Portal_Agentic_AI_PoC.svg
```

The architecture is intentionally split into clear responsibility layers:

- The web portal is the only browser-facing UI. It calls the API Gateway through REST and passes the selected Docker AI model with each Ask Nbot message.
- The API Gateway is the portal facade. It exposes traditional portal APIs for policies, commissions, forms, and chat.
- The Master Agent owns planning and orchestration. It uses LangGraph.js to plan a request, dispatches work to Specialized Agents through A2A only, validates source metadata, and prepares a grounded answer.
- Specialized Agents own their domains. New Business and Inforce use MongoDB-backed mock policy data, Commission uses MySQL-backed mock commission data, and Forms uses the JSON forms index.
- MCP-style tool endpoints are exposed by each Specialized Agent so domain tools can be tested independently from the Master Agent.
- Docker AI is a host-provided local LLM endpoint. It is used only after A2A/domain responses are returned, so final wording stays grounded in source-backed data.
- Shared TypeScript packages hold contracts, schemas, A2A helpers, MCP helper types, and utilities used across apps and agents.

## Technology Stack

| Area | Technology |
|---|---|
| UI | React, TypeScript, Vite, TanStack Router, TanStack Query, Tailwind CSS, shadcn-style components |
| REST APIs | Node.js, TypeScript, Fastify |
| Validation | Zod |
| Agent Orchestration | LangGraph.js |
| Agent-to-Agent | `@a2a-js/sdk` dependency with typed A2A HTTP task endpoints |
| MCP | `@modelcontextprotocol/sdk` dependency with typed MCP-style HTTP tool endpoints |
| Local LLM | Docker AI / Docker Model Runner compatible OpenAI-style chat completions |
| Data | MongoDB 7, MySQL 8, local forms JSON index |
| Logging | Fastify/Pino |
| Testing | Vitest, Fastify inject |
| Runtime | Docker Compose, pnpm workspace |

## Repository Structure

```text
agent-portal-poc/
  apps/
    web/
    api-gateway/
  agents/
    master-agent/
    new-business-agent/
    inforce-agent/
    commission-agent/
    forms-agent/
  packages/
    shared-types/
    shared-schemas/
    shared-a2a/
    shared-mcp/
    shared-utils/
  data/
    mongo-seed/
    mysql-seed/
    forms-seed/
  docs/
    architecture/
      Agent_Portal_Agentic_AI_PoC.drawio
      Agent_Portal_Agentic_AI_PoC.svg
```

## Services And Ports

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

## Prerequisites

- Node.js 20+
- pnpm
- Docker Desktop
- Git

## Environment Setup

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env
pnpm install
```

Do not commit `.env` files. Commit `.env.example` files when configuration changes.

Docker AI / local LLM defaults:

```bash
DOCKER_AI_TCP_PORT=12345
LOCAL_LLM_BASE_URL=http://localhost:12434/engines/v1
LOCAL_LLM_MODEL=ai/gpt-oss:latest
LOCAL_LLM_MODELS=ai/gpt-oss:latest,docker.io/ai/ministral3:14B,docker.io/ai/qwen3-vl:latest,docker.io/ai/gemma4:latest
```

When running the Master Agent inside Docker Compose, `LOCAL_LLM_DOCKER_BASE_URL` points the container at `host.docker.internal:12434` while local pnpm runs can use `localhost:12434`.

## Running Locally

Start all services:

```bash
docker compose up --build
```

Open the portal:

```text
http://localhost:3000
```

Run services directly with pnpm during development:

```bash
pnpm --filter @agent-portal/api-gateway dev
pnpm --filter @agent-portal/master-agent dev
pnpm --filter @agent-portal/new-business-agent dev
```

## Seeding Data

MongoDB seed files:

```text
data/mongo-seed/customers.json
data/mongo-seed/submitted-policies.json
data/mongo-seed/inforce-policies.json
data/mongo-seed/001_seed.js
```

MySQL seed files:

```text
data/mysql-seed/001_commissions.sql
data/mysql-seed/commissions.json
```

Forms mock CMS index:

```text
data/forms-seed/forms.json
```

Docker Compose mounts seed folders into the database containers. Specialized Agents also use the same seed files as a local fallback for tests and standalone development.

## Health Checks

```bash
curl http://localhost:8080/health
curl http://localhost:8100/health
curl http://localhost:8110/health
curl http://localhost:8120/health
curl http://localhost:8130/health
curl http://localhost:8140/health
```

Each health response returns:

```json
{
  "service": "new-business-agent",
  "status": "ok",
  "version": "0.1.0",
  "timestamp": "2026-06-03T00:00:00.000Z"
}
```

## Testing Portal APIs

```bash
curl http://localhost:8080/api/new-business/policies
curl http://localhost:8080/api/new-business/policies/NB1001
curl http://localhost:8080/api/inforce/policies
curl http://localhost:8080/api/inforce/policies/IF2001
curl http://localhost:8080/api/commissions
curl "http://localhost:8080/api/commissions/policy/NB1001?agentId=A100"
curl "http://localhost:8080/api/forms/search?q=beneficiary"
```

## Testing Ask Nbot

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

Expected flow:

```text
TanStack UI
-> API Gateway /api/chat
-> Master Agent /api/invoke
-> LangGraph planner
-> A2A New Business Agent
-> A2A Commission Agent
-> Specialized domain tools/data
-> response validation
-> final answer with sources
```

The final answer includes policy status, pending requirements, commission status, payment date when available, source systems used, and limitations when data is missing.

The portal chat panel includes a model selector for:

```text
ai/gpt-oss:latest
docker.io/ai/ministral3:14B
docker.io/ai/qwen3-vl:latest
docker.io/ai/gemma4:latest
```

The selected model is sent to the Master Agent on each `/api/chat` call.

## Testing Specialized Agents Directly

New Business:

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

Commission:

```bash
curl -X POST http://localhost:8130/api/invoke \
  -H "Content-Type: application/json" \
  -d '{
    "intent": "getCommissionByPolicy",
    "input": {
      "policyNumber": "NB1001"
    },
    "context": {
      "agentId": "A100"
    }
  }'
```

## Testing A2A Calls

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

## Testing MCP Tools

List tools:

```bash
curl http://localhost:8110/mcp/tools
curl http://localhost:8130/mcp/tools
curl http://localhost:8140/mcp/tools
```

Invoke a New Business MCP tool:

```bash
curl -X POST http://localhost:8110/mcp/tools/getPolicyStatus \
  -H "Content-Type: application/json" \
  -d '{
    "policyNumber": "NB1001",
    "agentId": "A100"
  }'
```

Invoke a Commission MCP tool:

```bash
curl -X POST http://localhost:8130/mcp/tools/getCommissionByPolicy \
  -H "Content-Type: application/json" \
  -d '{
    "policyNumber": "NB1001",
    "agentId": "A100"
  }'
```

## Running Tests

```bash
pnpm test
pnpm typecheck
pnpm build
```

## Docker Networking Notes

Use `localhost` from the host machine:

```text
http://localhost:8080
http://localhost:8110
```

Use Docker service names inside containers:

```text
http://api-gateway:8080
http://new-business-agent:8110
mongodb://mongo:27017
mysql:3306
```

Service URLs are read from `.env`; do not hardcode internal or external URLs in service code.

Docker AI is treated as a host-provided dependency. From the host, use:

```text
LOCAL_LLM_BASE_URL=http://localhost:12434/engines/v1
DOCKER_AI_TCP_PORT=12345
```

From Docker Compose containers, the Master Agent uses:

```text
LOCAL_LLM_DOCKER_BASE_URL=http://host.docker.internal:12434/engines/v1
```

## Troubleshooting

### Port already in use

Stop the conflicting process or change the relevant port in `.env`.

### Containers cannot talk to each other

Verify containers are attached to `agent-portal-net` and use service names instead of `localhost`.

### Frontend cannot call API

Check:

```text
apps/web/.env
VITE_API_BASE_URL=http://localhost:8080
```

### Database data missing

Recreate local volumes:

```bash
docker compose down -v
docker compose up --build
```

### Environment changes not reflected

Restart containers:

```bash
docker compose down
docker compose up --build
```

## Definition Of Done

1. TypeScript compiles.
2. Unit tests pass.
3. Integration tests pass where applicable.
4. Docker Compose starts successfully.
5. Health endpoints work.
6. README instructions remain accurate.
7. Service URLs and ports come from `.env` files.
8. No `.env` secrets are committed.
9. `.env.example` is updated when configuration changes.
10. Direct REST, A2A, and MCP endpoints can be tested independently.

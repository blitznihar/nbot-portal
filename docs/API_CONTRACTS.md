# API Contracts

## API Gateway

- `GET /health`
- `GET /api/new-business/policies`
- `GET /api/new-business/policies/:policyNumber`
- `GET /api/inforce/policies`
- `GET /api/inforce/policies/:policyNumber`
- `GET /api/commissions`
- `GET /api/commissions/policy/:policyNumber`
- `GET /api/forms/search?q=`
- `POST /api/chat`

`POST /api/chat` accepts:

```json
{
  "message": "What is the status of policy NB1001 and when will I receive commission?",
  "model": "ai/gpt-oss:latest",
  "context": {
    "agentId": "A100"
  }
}
```

## Master Agent

- `GET /health`
- `GET /metadata`
- `POST /api/invoke`

`POST /api/invoke` accepts an optional `model` field. When `LOCAL_LLM_BASE_URL` is configured, the Master Agent sends the grounded A2A result to the selected Docker AI model for final response shaping.

## Specialized Agents

- `GET /health`
- `GET /metadata`
- `POST /api/invoke`
- `POST /a2a/tasks`
- `GET /mcp/tools`
- `POST /mcp/tools/:toolName`

# Testing

Run all local checks:

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

Run service tests directly:

```bash
pnpm --filter @agent-portal/api-gateway test
pnpm --filter @agent-portal/master-agent test
pnpm --filter @agent-portal/new-business-agent test
```

The Fastify services use `app.inject` tests so endpoint behavior can be verified without binding ports.

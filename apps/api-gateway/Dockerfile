FROM node:20-alpine

WORKDIR /app
RUN corepack enable

COPY . .
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @agent-portal/api-gateway... build

EXPOSE 8080
CMD ["pnpm", "--filter", "@agent-portal/api-gateway", "start"]

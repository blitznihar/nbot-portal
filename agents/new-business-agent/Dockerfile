FROM node:20-alpine

WORKDIR /app
RUN corepack enable

COPY . .
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @agent-portal/new-business-agent... build

EXPOSE 8110
CMD ["pnpm", "--filter", "@agent-portal/new-business-agent", "start"]

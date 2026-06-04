FROM node:20-alpine

WORKDIR /app
RUN corepack enable

COPY . .
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @agent-portal/commission-agent... build

EXPOSE 8130
CMD ["pnpm", "--filter", "@agent-portal/commission-agent", "start"]

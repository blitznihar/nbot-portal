FROM node:20-alpine

WORKDIR /app
RUN corepack enable

COPY . .
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @agent-portal/inforce-agent... build

EXPOSE 8120
CMD ["pnpm", "--filter", "@agent-portal/inforce-agent", "start"]

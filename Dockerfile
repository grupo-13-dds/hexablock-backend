# The API as Render runs it: Node 26, compiled, migrating the database before it starts.
FROM node:26-slim

# The Prisma migration engine needs OpenSSL, which the slim image leaves out.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependencies first, so a change in src/ reuses this layer. `npm ci` also generates the Prisma client
# (postinstall), so the schema comes before it. HUSKY=0: there are no git hooks to install here.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN HUSKY=0 npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

ENV NODE_ENV=production
# The host sets PORT. Migrate first: a failed migration stops the start, so old code never runs
# against new tables or new code against old ones. `exec` lets the API receive the stop signal.
CMD ["sh", "-c", "npm run db:migrate && exec node dist/infrastructure/main.js"]

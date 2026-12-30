# MIRA OS API - image conteneur (contexte = RACINE du repo)
# Railway : Root Directory = racine (vide), le Dockerfile est detecte ici.
# La structure monorepo est repliquee pour que apps/api/tsconfig.json
# resolve son "extends": "../../tsconfig.base.json".

# ---------- build ----------
FROM node:20-bookworm-slim AS builder
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/

WORKDIR /app/apps/api
RUN npm install

COPY apps/api/prisma ./prisma
RUN npx prisma generate

COPY apps/api/tsconfig.json apps/api/nest-cli.json ./
COPY apps/api/src ./src
RUN npm run build

# ---------- runtime ----------
FROM node:20-bookworm-slim AS runner
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app/apps/api
ENV NODE_ENV=production

COPY --from=builder /app/apps/api/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/prisma ./prisma
COPY --from=builder /app/apps/api/package.json ./

# Railway injecte PORT ; main.ts lit PORT puis API_PORT (defaut 3001)
EXPOSE 3001
CMD ["node", "dist/main"]

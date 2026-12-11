# Obraz produkcyjny aplikacji – budowanie wieloetapowe (multi-stage).
# Wzorowane na oficjalnym przykładzie Next.js:
# https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile
#
# Każdy etap (FROM ... AS ...) to osobny obraz. Do końcowego trafia tylko to, co skopiujemy
# z poprzednich etapów – bez kompilatora, kodu źródłowego i zależności deweloperskich.
#
# Debian slim (glibc), a nie Alpine (musl): better-sqlite3 ma gotowe binarki dla glibc,
# więc nie trzeba go kompilować w obrazie.

# ---------- 1. Zależności ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
# Najpierw tylko package*.json: dopóki się nie zmienią, Docker użyje warstwy z cache
# i nie będzie instalował wszystkiego od nowa przy każdej zmianie kodu.
COPY package.json package-lock.json ./
# npm ci – dokładnie wersje z package-lock.json (powtarzalny build).
RUN npm ci

# ---------- 2. Build ----------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# BUILD_STANDALONE=1 włącza output: "standalone" w next.config.ts.
ENV BUILD_STANDALONE=1
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- 3. Obraz końcowy ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Serwer nasłuchuje na wszystkich interfejsach kontenera (inaczej nie byłby dostępny z zewnątrz).
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Baza na wolumenie (docker-compose.yml montuje go w /app/data).
ENV DATABASE_PATH=/app/data/app.db

# Użytkownik bez uprawnień administratora: gdyby ktoś przejął aplikację,
# nie ma uprawnień roota w kontenerze.
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs \
 && mkdir -p /app/data \
 && chown nextjs:nodejs /app/data

# standalone zawiera server.js i potrzebne pliki z node_modules (m.in. better-sqlite3).
# Pliki statyczne (.next/static, public) trzeba dokopiować ręcznie – tak opisuje dokumentacja output.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

# Zmienne logowania (ADMIN_USER, ADMIN_PASSWORD_HASH, SESSION_SECRET) NIE są w obrazie –
# podaje się je przy uruchomieniu (env_file: .env w docker-compose.yml).
CMD ["node", "server.js"]

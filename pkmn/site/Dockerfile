FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
COPY pkmn/site/package.json pkmn/site/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY pkmn/site/api ./api
COPY pkmn/site/scripts ./scripts
COPY pkmn/site/shared ./shared
RUN npx tsx scripts/build-api.ts

FROM node:24-slim
WORKDIR /app
COPY --from=build /app/dist-api ./dist
COPY --from=build /app/node_modules/better-sqlite3/package.json ./node_modules/better-sqlite3/package.json
COPY --from=build /app/node_modules/better-sqlite3/lib ./node_modules/better-sqlite3/lib
COPY --from=build /app/node_modules/better-sqlite3/prebuilds ./node_modules/better-sqlite3/prebuilds
COPY pkmn/site/drizzle ./drizzle
ENV NODE_ENV=production SQLITE_PATH=/data/pkmn.db MIGRATIONS_PATH=/app/drizzle PORT=8080
USER node
EXPOSE 8080
CMD ["node", "dist/server.mjs"]

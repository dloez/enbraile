FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
COPY home/site/package.json home/site/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY home/site/tsconfig.json ./
COPY home/site/api ./api
COPY home/site/scripts ./scripts
RUN npx tsc --noEmit && npx tsx scripts/build-api.ts

FROM node:24-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/better-sqlite3/package.json ./node_modules/better-sqlite3/package.json
COPY --from=build /app/node_modules/better-sqlite3/lib ./node_modules/better-sqlite3/lib
COPY --from=build /app/node_modules/better-sqlite3/prebuilds ./node_modules/better-sqlite3/prebuilds
COPY home/site/drizzle ./drizzle
COPY home/site/public ./public
ENV NODE_ENV=production SQLITE_PATH=/data/home.db PORT=8080
USER node
EXPOSE 8080
CMD ["node", "dist/server.mjs"]

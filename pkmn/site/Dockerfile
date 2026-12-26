FROM node:24-slim
WORKDIR /app
COPY pkmn/site/dist-api ./dist
COPY pkmn/site/node_modules/better-sqlite3/package.json ./node_modules/better-sqlite3/package.json
COPY pkmn/site/node_modules/better-sqlite3/lib ./node_modules/better-sqlite3/lib
COPY pkmn/site/node_modules/better-sqlite3/prebuilds ./node_modules/better-sqlite3/prebuilds
COPY pkmn/site/drizzle ./drizzle
ENV NODE_ENV=production SQLITE_PATH=/data/pkmn.db MIGRATIONS_PATH=/app/drizzle PORT=8080
USER node
EXPOSE 8080
CMD ["node", "dist/server.mjs"]

FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
COPY dj/panel/package.json dj/panel/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY dj/panel/api ./api
COPY dj/panel/scripts ./scripts
RUN npx tsx scripts/build-api.ts

FROM node:24-slim
WORKDIR /app
COPY --from=build /app/dist-api ./dist
ENV NODE_ENV=production PORT=8080
USER node
EXPOSE 8080
CMD ["node", "dist/server.mjs"]

FROM node:24-slim AS sources
ARG SERVER_COMMIT=51d66c4096cbc62343fd76d075810e5bf269a8d1
ARG CLIENT_COMMIT=815e2eb90fc6b31e3993a6a4018ddcb0763c84a5
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git && rm -rf /var/lib/apt/lists/*
RUN git init -q /src/server \
 && git -C /src/server fetch -q --depth 1 https://github.com/smogon/pokemon-showdown.git "$SERVER_COMMIT" \
 && git -C /src/server checkout -q FETCH_HEAD \
 && rm -rf /src/server/.git
RUN git init -q /src/client \
 && git -C /src/client fetch -q --depth 1 https://github.com/smogon/pokemon-showdown-client.git "$CLIENT_COMMIT" \
 && git -C /src/client checkout -q FETCH_HEAD \
 && rm -rf /src/client/.git

FROM node:24-slim AS server-build
WORKDIR /app
COPY --from=sources /src/server ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY pkmn/site/shared/showdown.ts config/enbraile.ts
COPY pkmn/showdown/server/custom-formats.ts config/custom-formats.ts
COPY pkmn/showdown/server/config.js config/config.js
COPY pkmn/showdown/server/formats.mjs config/enbraile-formats.mjs
RUN node build

FROM node:24-slim AS server
WORKDIR /app
COPY --from=server-build /app ./
RUN mkdir -p logs databases && chown -R node:node logs databases config
ENV NODE_ENV=production PORT=8000
USER node
EXPOSE 8000
CMD ["node", "pokemon-showdown", "start", "--skip-build"]

FROM node:24-slim AS client-build
WORKDIR /client
COPY --from=sources /src/client ./
COPY --from=sources /src/server ./caches/pokemon-showdown
RUN npm ci --ignore-scripts --no-audit --no-fund \
 && npm ci --ignore-scripts --no-audit --no-fund --prefix caches/pokemon-showdown
COPY pkmn/showdown/client/sprite-headers.mjs /configure/
RUN node /configure/sprite-headers.mjs /client
ARG CLIENT_HOST
ARG SERVER_HOST
ARG SERVER_PORT
COPY pkmn/site/shared/showdown.ts /configure/showdown.ts
COPY pkmn/showdown/client/configure.mjs pkmn/showdown/client/remote-teams.mjs pkmn/showdown/client/rehost.mjs pkmn/showdown/client/embed-order.mjs /configure/
RUN CLIENT_HOST="$CLIENT_HOST" SERVER_HOST="$SERVER_HOST" SERVER_PORT="$SERVER_PORT" node /configure/configure.mjs /client \
 && node /configure/remote-teams.mjs /client \
 && node build full --no-update \
 && grep -q 'pikachu:{num:25,front:{w:' play.pokemonshowdown.com/data/pokedex-mini.js \
 && grep -q 'pikachu:{num:25,front:{w:' play.pokemonshowdown.com/data/pokedex-mini-bw.js \
 && rm -rf play.pokemonshowdown.com/sprites/ani play.pokemonshowdown.com/sprites/ani-back play.pokemonshowdown.com/sprites/gen5ani play.pokemonshowdown.com/sprites/gen5ani-back \
 && find play.pokemonshowdown.com -xtype l -delete \
 && cp -rL play.pokemonshowdown.com /out \
 && cp play.pokemonshowdown.com/caches/index-old.html /out/index.html \
 && cp play.pokemonshowdown.com/caches/crossprotocol.html /out/crossprotocol.html \
 && rm -rf /out/caches /out/src \
 && node /configure/embed-order.mjs /out \
 && node /configure/rehost.mjs /out "$CLIENT_HOST"

FROM scratch AS client
COPY --from=client-build /out /

FROM nginx:1.29-alpine AS client-local
RUN apk add --no-cache openssl
COPY pkmn/showdown/client/local-cert.sh /docker-entrypoint.d/05-local-cert.sh
COPY pkmn/showdown/client/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=client-build /out /usr/share/nginx/html

FROM client-build AS client-web-files
ARG CLIENT_HOST
COPY pkmn/showdown/client/versions.mjs /configure/
RUN node /configure/versions.mjs /out "$CLIENT_HOST" /versions.map \
 && find /out -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' -o -name '*.txt' \) -size +1k -exec gzip -9 -k {} +

FROM nginxinc/nginx-unprivileged:1.29.8-alpine AS client-web
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp \
    NGINX_ENVSUBST_FILTER='^(SITE_API_URL|SHOWDOWN_ASSETS_URL|NGINX_LOCAL_RESOLVERS)$'
COPY <<'CONF' /etc/nginx/conf.d/default.conf
include /tmp/web.conf;
CONF
COPY pkmn/showdown/client/web.conf.template /etc/nginx/templates/web.conf.template
COPY --from=client-web-files /versions.map /etc/nginx/versions.map
COPY --from=client-web-files /out /usr/share/nginx/html
EXPOSE 8080

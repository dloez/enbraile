FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app/pkmn/site
COPY pkmn/site/package.json pkmn/site/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY pkmn/site/index.html pkmn/site/vite.config.ts pkmn/site/tsconfig.json pkmn/site/tsconfig.app.json pkmn/site/tsconfig.node.json pkmn/site/tsconfig.api.json ./
COPY pkmn/site/public ./public
COPY pkmn/site/shared ./shared
COPY pkmn/site/src ./src
COPY docs/pkmn/series /app/docs/pkmn/series
ARG VITE_ROOT_URL
RUN npx vite build
RUN find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' -o -name '*.txt' \) -size +1k -exec gzip -9 -k {} +

FROM nginxinc/nginx-unprivileged:1.29.8-alpine
COPY pkmn/site/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/pkmn/site/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]

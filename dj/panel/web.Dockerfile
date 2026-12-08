FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
COPY dj/panel/package.json dj/panel/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY dj/panel/index.html dj/panel/vite.config.ts dj/panel/tsconfig.json ./
COPY dj/panel/src ./src
RUN npx vite build
RUN find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' -o -name '*.txt' \) -size +1k -exec gzip -9 -k {} +

FROM nginxinc/nginx-unprivileged:1.29.8-alpine
COPY dj/panel/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]

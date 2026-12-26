FROM nginxinc/nginx-unprivileged:1.29.8-alpine
COPY pkmn/site/nginx.conf /etc/nginx/conf.d/default.conf
COPY pkmn/site/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]

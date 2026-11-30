#!/bin/sh
set -e
mkdir -p /etc/nginx/certs
[ -f /etc/nginx/certs/local.crt ] || openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj /CN=localhost -addext subjectAltName=DNS:localhost -keyout /etc/nginx/certs/local.key -out /etc/nginx/certs/local.crt

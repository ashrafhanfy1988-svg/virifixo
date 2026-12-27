FROM nginx:stable-alpine

# Render production website container. The YouTube API remains a separate service.
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html privacy.html terms.html /usr/share/nginx/html/
COPY public/ /usr/share/nginx/html/public/

EXPOSE 10000

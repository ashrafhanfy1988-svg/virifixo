FROM nginx:stable-alpine

# Serve the maintained public website at the domain root.
# The Node.js YouTube API remains a separate Render service.
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/

EXPOSE 10000

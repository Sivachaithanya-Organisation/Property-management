# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# ---- serve stage ----
FROM nginx:1.27-alpine
# Address of the backend API; override at runtime with -e BACKEND_URL=...
ENV BACKEND_URL=http://backend:5000
# The official nginx image runs envsubst on /etc/nginx/templates/*.template at start-up
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

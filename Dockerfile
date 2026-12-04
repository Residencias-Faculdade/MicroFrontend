FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

ARG VITE_KEYCLOAK_URL=http://localhost:8080
ARG VITE_KEYCLOAK_REALM=atividadengx
ARG VITE_KEYCLOAK_CLIENT_ID=frontend
ARG VITE_KEYCLOAK_ADMIN=admin
ARG VITE_KEYCLOAK_ADMIN_PASSWORD=admin
ENV VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL \
    VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM \
    VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID \
    VITE_KEYCLOAK_ADMIN=$VITE_KEYCLOAK_ADMIN \
    VITE_KEYCLOAK_ADMIN_PASSWORD=$VITE_KEYCLOAK_ADMIN_PASSWORD

COPY . .
RUN npm run build

FROM nginx:1.29-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

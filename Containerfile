# Etapa 1: compilar la app Angular
FROM node:22-alpine AS build
WORKDIR /app
ENV NODE_OPTIONS="--max-old-space-size=1024"
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: servir los estaticos con nginx (y reenviar /api al backend)
FROM nginx:1.25-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/cafeteria-demo/browser /usr/share/nginx/html
EXPOSE 80

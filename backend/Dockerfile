# ---- Build stage ----
FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime stage ----
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache python3 make g++
COPY package.json ./
RUN npm install --omit=dev && npm rebuild better-sqlite3
COPY --from=build /app/dist ./dist
COPY openapi.yaml ./openapi.yaml
COPY DATA_MODEL.json ./DATA_MODEL.json
EXPOSE 3000
CMD ["node", "dist/index.js"]

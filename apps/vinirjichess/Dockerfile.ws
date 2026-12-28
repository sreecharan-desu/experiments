# WebSocket server (Express + Socket.io). Minimal deps in stage 1 to avoid npm bug in full install.
FROM node:20-alpine AS deps
WORKDIR /deps
COPY server/package.json ./
RUN npm install --omit=dev

FROM node:20-alpine
WORKDIR /app
COPY --from=deps /deps/node_modules /app/node_modules
COPY server ./server
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "server/index.mjs"]

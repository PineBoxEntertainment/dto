FROM node:24-bookworm-slim AS build
WORKDIR /usr/src/townsquare
COPY package.json package-lock.json ./
RUN npm install --global npm@11.6.4 && npm ci
COPY . .
RUN npm run build && node tools/package-runtime.js && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /usr/src/townsquare
COPY --from=build /usr/src/townsquare/.release/ ./
COPY --from=build /usr/src/townsquare/node_modules/ ./node_modules/
ENV NODE_ENV=production PORT=9500
RUN chown -R node:node /usr/src/townsquare/server/logs
USER node
EXPOSE 9500
CMD ["node", "--enable-source-maps", "dist/server/gamenode/index.js"]

ARG NODE_IMAGE=docker.m.daocloud.io/node:26.12.1-alpine
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --registry=https://registry.npmjs.org/
COPY game/src ./game/src
COPY game/assets ./game/assets
COPY game/vendor ./game/vendor
COPY game/index.html game/manifest.webmanifest ./game/
COPY game/qa/web.cjs game/qa/build-pwa.cjs ./game/qa/
COPY scripts/build.cjs ./scripts/
RUN npm run build

FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/game/web ./game/web
COPY --from=build --chown=node:node /app/game/src ./game/src
COPY --chown=node:node package.json *.cjs ./
COPY --chown=node:node domain ./domain
COPY --chown=node:node migrations ./migrations
COPY --chown=node:node panel ./panel
USER node
EXPOSE 8787
CMD ["node", "server.cjs"]

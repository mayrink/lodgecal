FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN npm install -g pnpm@12.23.0

FROM base AS build
# Compilers, in case a native module has no prebuilt binary
RUN apt-get update && apt-get install -y --no-install-recommends build-essential python3
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod --ignore-scripts

FROM base
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/src ./src
EXPOSE 3000
CMD ["node", "build"]

# The builder runs natively on the CI machine (Apple Silicon): the built site is
# plain JS, so its architecture doesn't matter. Only the runtime stages are
# linux/amd64 (set with --platform in CI), to match the x86_64 VPS. Before this,
# the VPS ran an arm64 image under QEMU emulation.
FROM --platform=$BUILDPLATFORM node:26-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .

# Client-side PUBLIC_ vars must be baked into the JS bundle at build time.
# Pass these from CI/CD via --build-arg.
ARG PUBLIC_STORE_API
ARG PUBLIC_PRODUCT_API
ARG PUBLIC_USER_API
ARG PUBLIC_ORDER_API
ARG PUBLIC_PAYMENT_API
ARG PUBLIC_IMAGE_CDN
ENV PUBLIC_STORE_API=$PUBLIC_STORE_API
ENV PUBLIC_PRODUCT_API=$PUBLIC_PRODUCT_API
ENV PUBLIC_USER_API=$PUBLIC_USER_API
ENV PUBLIC_ORDER_API=$PUBLIC_ORDER_API
ENV PUBLIC_PAYMENT_API=$PUBLIC_PAYMENT_API
ENV PUBLIC_IMAGE_CDN=$PUBLIC_IMAGE_CDN

RUN npm run build

# Runtime dependencies (~350 MB). Depends only on package*.json, so CI uploads it
# to the VPS only when those change; normal deploys send just the built site and
# the VPS adds it on top of this image (see .github/workflows/deploy.yml). Keep
# everything the container needs at runtime (ENV, CMD...) in this stage.
FROM node:26-alpine AS deps
ENV NODE_ENV=production
ENV HOST=0.0.0.0
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --legacy-peer-deps
EXPOSE 3000
# The server only reads its files, so it runs as the image's unprivileged user.
USER node
CMD ["node", "dist/server/entry.mjs"]

FROM deps AS runner
COPY --from=builder /app/dist ./dist

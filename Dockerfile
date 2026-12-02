# syntax=docker/dockerfile:1

# ---- Frontend: React + Inertia assets -------------------------------------
FROM node:24-slim AS assets
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Echo reads these at build time: they're where the *browser* finds Reverb.
ARG VITE_REVERB_APP_KEY=shipyard-key
ARG VITE_REVERB_HOST=localhost
ARG VITE_REVERB_PORT=8080
ARG VITE_REVERB_SCHEME=http
ENV VITE_REVERB_APP_KEY=$VITE_REVERB_APP_KEY \
    VITE_REVERB_HOST=$VITE_REVERB_HOST \
    VITE_REVERB_PORT=$VITE_REVERB_PORT \
    VITE_REVERB_SCHEME=$VITE_REVERB_SCHEME

# Builds the browser bundle and the SSR bundle (bootstrap/ssr).
RUN npm run build:ssr

# ---- SSR: renders each page's first HTML so the browser never sees a blank page --
# Runs in the app container's network (see compose.yaml): the app expects it on 127.0.0.1:13714.
FROM node:24-slim AS ssr
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=assets /app/bootstrap/ssr ./bootstrap/ssr
CMD ["node", "bootstrap/ssr/app.js"]

# ---- Backend: the Rust binary ----------------------------------------------
FROM rust:1-trixie AS server
WORKDIR /app

# .cargo/config.toml points build-dir at a shared host cache; keep it in the image instead.
ENV CARGO_BUILD_BUILD_DIR=/app/target

COPY . .
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/app/target \
    cargo build --release --locked \
    && cp target/release/laravel-rust /usr/local/bin/laravel-rust

# ---- Runtime ------------------------------------------------------------------
FROM debian:trixie-slim
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=server /usr/local/bin/laravel-rust /usr/local/bin/laravel-rust
COPY --from=assets /app/public ./public
# The app only sends pages to the SSR server when this bundle exists.
COPY --from=assets /app/bootstrap/ssr ./bootstrap/ssr
COPY resources/views ./resources/views
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint && mkdir -p storage/app storage/logs

ENV SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000

EXPOSE 8000 8080
ENTRYPOINT ["entrypoint"]
CMD ["serve"]

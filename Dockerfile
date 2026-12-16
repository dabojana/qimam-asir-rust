# Stage 1: Build Qimam Asir React + Tailwind v4 Frontend -> /app/dist
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Rust + Axum Release Binary
FROM rust:1-bookworm AS rust-builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
RUN mkdir src \
    && echo "fn main() {}" > src/main.rs \
    && cargo build --release \
    && rm -rf src target/release/deps/qimam_asir_rust* target/release/qimam-asir-rust
COPY src ./src
RUN cargo build --release

# Stage 3: Minimal Production Runtime Image
FROM debian:bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=rust-builder /app/target/release/qimam-asir-rust /app/qimam-asir-rust
COPY --from=frontend-builder /app/dist /app/dist
ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS http://127.0.0.1:${PORT}/api/health || exit 1
CMD ["/app/qimam-asir-rust"]

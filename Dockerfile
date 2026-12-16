# Stage 1: Build Qimam Asir React + Tailwind v4 Frontend -> /app/dist
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Clean Rust + Axum Release Build (no stub caching bugs)
FROM rust:1-bookworm AS rust-builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN cargo build --release \
    && ls -lh /app/target/release/qimam-asir-rust

# Stage 3: Minimal Production Runtime Image
FROM debian:bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=rust-builder /app/target/release/qimam-asir-rust /app/qimam-asir-rust
COPY --from=frontend-builder /app/dist /app/dist
RUN chmod +x /app/qimam-asir-rust
ENV PORT=8080
EXPOSE 8080
CMD ["/app/qimam-asir-rust"]

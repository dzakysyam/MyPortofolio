FROM node:22-bookworm-slim AS web
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM rust:1.93-bookworm AS api
WORKDIR /build/backend
COPY database/migrations/ ../database/migrations/
COPY backend/ ./
RUN cargo build --locked --release

FROM debian:bookworm-slim AS runtime
WORKDIR /app
RUN mkdir -p /app/data/uploads && chown -R 10001:10001 /app/data
COPY --from=api /build/backend/target/release/syam /app/syam
COPY --from=web /build/frontend/dist /app/www
COPY database/seed/seed.sql /app/seed.sql
COPY database/kb/knowledge.json /app/knowledge.json
ENV APP_ADDR=0.0.0.0:8080 DATABASE_URL=sqlite:///app/data/portfolio.db STATIC_DIR=/app/www UPLOAD_DIR=/app/data/uploads SEED_PATH=/app/seed.sql KB_PATH=/app/knowledge.json
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/app/syam"]

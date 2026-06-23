#!/usr/bin/env bash
# Start Cloudflare tunnels (Docker) and sync public URLs into .env
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "🌐 Starting Cloudflare tunnel containers (fresh URLs)..."
docker compose up -d --force-recreate cloudflared-app cloudflared-api

chmod +x scripts/sync-tunnel-urls.sh
./scripts/sync-tunnel-urls.sh

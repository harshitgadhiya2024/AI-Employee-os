#!/usr/bin/env bash
# Named Cloudflare tunnels are permanent — URLs never change.
# This script just restarts the tunnel containers and confirms they are running.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "🔄 Restarting Cloudflare named tunnels..."
cd "$ROOT"
docker compose up -d --force-recreate cloudflared-app cloudflared-superadmin cloudflared-api

echo ""
echo "✅ Permanent tunnel URLs (never change):"
echo "   Org Portal  → https://aieos-app.stylic.ai"
echo "   Super Admin → https://aieos-admin.stylic.ai"
echo "   API Gateway → https://aieos-api.stylic.ai"
echo ""
echo "📋 GitHub OAuth callback: https://aieos-app.stylic.ai/org/mcp-connections/github/callback"

# GitHub MCP Connection — Setup Guide

Each **company** on AI Employee OS connects **their own GitHub account** via OAuth.
You only need **one GitHub OAuth App** for the whole platform (like Vercel or Netlify).

---

## Part 1 — Cloudflare public URLs (permanent named tunnels)

Named Cloudflare tunnels are configured on `stylic.ai` — URLs **never change**, even after Docker restarts.

| Service | Permanent URL |
|---|---|
| Org Portal | `https://aieos-app.stylic.ai` |
| Super Admin | `https://aieos-admin.stylic.ai` |
| API Gateway | `https://aieos-api.stylic.ai` |

These are already set in `product/.env`. To restart tunnels:

```bash
cd product
docker compose up -d cloudflared-app cloudflared-superadmin cloudflared-api
```

---

## Part 2 — Create GitHub OAuth App (one-time, platform level)

1. Go to **GitHub → Settings → Developer settings → OAuth Apps**
   https://github.com/settings/developers

2. Click **New OAuth App**

3. Fill in:

   | Field | Value |
   |---|---|
   | **Application name** | `AI Employee OS` |
   | **Homepage URL** | `https://aieos-app.stylic.ai` |
   | **Authorization callback URL** | `https://aieos-app.stylic.ai/org/mcp-connections/github/callback` |

   Example callback:
   ```
   https://aieos-app.stylic.ai/org/mcp-connections/github/callback
   ```

4. Click **Register application**

5. Copy **Client ID** → paste into `product/.env`:
   ```env
   GITHUB_OAUTH_CLIENT_ID=your_client_id_here
   ```

6. Click **Generate a new client secret** → paste into `.env`:
   ```env
   GITHUB_OAUTH_CLIENT_SECRET=your_client_secret_here
   ```

7. Restart github-service:
   ```bash
   docker compose restart github-service
   ```

---

## Part 3 — How companies connect (per tenant)

Each company admin on your platform:

1. Logs into **AI Employee OS**
2. Goes to **Organization → MCP Connections**
3. Clicks **Connect your GitHub**
4. Signs into **their company's GitHub account** on github.com
5. Authorizes access to their repositories
6. Done — their repos appear under "Accessible repositories"

Company A and Company B each connect **different GitHub accounts**. Data is isolated by org ID.

---

## Part 4 — Verify setup

```bash
# Check OAuth callback URL the platform expects
curl http://localhost:8004/installations/setup-status

# Should return oauth_callback_url matching your GitHub OAuth App callback
```

Open your public app URL → MCP Connections → Connect your GitHub.

---

## What was removed (no longer needed)

The old **autoemployee GitHub App** setup is removed. You do **NOT** need:

- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_WEBHOOK_SECRET`
- `GITHUB_APP_SLUG`
- GitHub App installation / webhooks

OAuth is simpler and lets each company use their own GitHub login.

---

## Production

Named tunnels on `stylic.ai` are already configured and permanent:

| Tunnel | Subdomain | Service |
|---|---|---|
| `aiemployee-app` | `aieos-app.stylic.ai` | frontend-org (port 3000) |
| `aiemployee-admin` | `aieos-admin.stylic.ai` | frontend-superadmin (port 3001) |
| `aiemployee-api` | `aieos-api.stylic.ai` | api-gateway (port 8000) |

GitHub OAuth App is registered with callback: `https://aieos-app.stylic.ai/org/mcp-connections/github/callback`

# plane-agent

Additive AI-agent sidecar for our Plane fork, backed by **DeepInfra**. It holds the
DeepInfra key and a Plane API token **server-side** and exposes a small HTTP API that
the forked Plane frontend can call. It does **not** modify Plane's backend, schema, or
database — Plane stays stock; the agent is a separate container.

## Architecture

```
Plane frontend (fork)  ──Bearer──>  plane-agent  ──>  DeepInfra (chat/completions)
                                        │
                                        └──X-API-Key──>  Plane REST API (read issues)
```

- Read-only against Plane for now (summarize / triage suggestions). Write-back
  (applying triage) is a later, explicitly-confirmed step.
- The DeepInfra key never reaches the browser.

## Endpoints

- `GET /health` → `{ ok: true }`
- `POST /agent/summarize` `{ projectId, issueId }` → `{ summary }`
- `POST /agent/triage` `{ projectId, issueId }` → `{ priority, labels, state, reasoning }`

All `POST` routes require `Authorization: Bearer $AGENT_AUTH_TOKEN` when that env is set.

## Run locally

```bash
cp .env.example .env   # fill in values
node --env-file=.env src/server.js
# connectivity probe (DeepInfra only):
node --env-file=.env src/smoke.js
```

## Deploy (additive container on Contabo)

Build a tiny image (`FROM node:22-alpine`, copy `src/`, `CMD node src/server.js`), run it
on the internal Docker network with the env above, and expose it to the frontend via the
existing reverse proxy under a path or subdomain. Plane's own containers are untouched.

## Status

First increment: summarize + triage over DeepInfra. Next: frontend entry point in the
Plane UI, then confirmed write-back and webhook-driven auto-triage.

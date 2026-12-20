# API

Run `npm ci` at the workspace root, then start the local Cloudflare Worker with `npm exec -- nx run api:dev`. Wrangler serves it at `http://localhost:8787` by default.

`GET /healthz` checks the Worker. To use `POST /api/ai/invoke`, create `apps/api/.dev.vars` with the HTTP(S) origin of an upstream that handles `POST /invoke`.

```dotenv
AI_SERVICE_URL=http://127.0.0.1:8000
```

The proxy forwards the request body and streams the upstream response. Run `npm exec -- nx run api:test` to exercise it with a mock upstream. The Python project does not yet expose an HTTP server.

`npm exec -- nx run api:build` bundles the Worker locally with Wrangler's dry-run mode. Choose authentication and configure an upstream before deploying the API publicly.

# Daily Signal — News Reader

Flipboard-inspired, single-story news reader powered by TheNewsAPI. The React
frontend is built with Vite; the API token is used only by server-side code.

## Run locally

1. Copy `server/.env.example` to `server/.env` and set `THENEWSAPI_TOKEN`.
2. Install dependencies: `npm run server:install`.
3. Start the web app and Express proxy: `npm run dev`.

The Vite app runs at [http://localhost:5176](http://localhost:5176), proxy at
`http://localhost:5177`.

## Deploy to Vercel

1. Import this repository into Vercel and leave **Root Directory** set to the
   repository root. `vercel.json` defines two services: `server` (`server/`,
   Express) and `web` (`web/`, Vite).
2. Add `THENEWSAPI_TOKEN` in Vercel **Project Settings → Environment
   Variables** for the environments you deploy (Production, Preview, and/or
   Development). Keep it server-side; do not prefix it with `VITE_`.
   Do not add the token to a `VITE_*` variable or commit it to the repository.
3. Deploy. The `/api/*` rewrite routes public API requests to Express; all
   other paths are routed to the Vite frontend.

There are no service bindings: the static frontend requests `/api/news/all`
from the browser through the public rewrite, rather than calling the Express
service from a server-side web function. The local `server/.env` file is
excluded from deployment.

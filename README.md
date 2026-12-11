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
   repository root.
2. Add `THENEWSAPI_TOKEN` in **Project Settings → Environment Variables** for
   the environments you deploy (Production, Preview, and/or Development).
   Do not add the token to a `VITE_*` variable or commit it to the repository.
3. Deploy. `vercel.json` installs the project dependencies, builds the Vite
   app from `web/`, and publishes `web/dist`. The root `api/` directory
   provides `/api/health` and `/api/news/all` as Vercel Functions.

The same `server/news.js` proxy logic is shared by the Vercel Functions and the
local Express server. The local `server/.env` file is excluded from deployment.

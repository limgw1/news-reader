# News Reader API proxy

This Express service keeps `THENEWSAPI_TOKEN` on the server and exposes only
the health check and news route used by the local web app. Vercel deployments
use the serverless routes in the repository-root `api/` directory; both use
the shared request implementation in `server/news.js`.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `THENEWSAPI_TOKEN` in `server/.env`.
3. Install root, proxy, and web dependencies from the project root with
   `npm run server:install`.
4. Start both development servers with `npm run dev`.

The proxy listens on port `5177` by default. It calls only
`https://api.thenewsapi.com/v1/news/all`, fixes language to English and limit
to three, and never logs the upstream URL or token.

For Vercel, set `THENEWSAPI_TOKEN` in the Vercel project’s Environment
Variables. See the root `README.md` for deployment steps.

## Routes

- `GET /api/health`
- `GET /api/news/all?page=1&categories=tech`
- `GET /api/news/all?page=1&search=climate`

When `search` is non-empty, the proxy ignores `categories`.

const API_ENDPOINT = "https://api.thenewsapi.com/v1/news/all";
const ALLOWED_CATEGORIES = new Set([
  "tech",
  "general",
  "science",
  "sports",
  "business",
  "health",
  "entertainment",
  "politics",
  "food",
  "travel",
]);

async function getNews({ page = 1, search = "", category = "tech" }) {
  const token = process.env.THENEWSAPI_TOKEN;
  if (!token) {
    return {
      status: 503,
      body: { error: "News service is not configured. Set THENEWSAPI_TOKEN on the server." },
    };
  }

  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const safeSearch = typeof search === "string" ? search.trim() : "";
  const requestedCategory = typeof category === "string" ? category.toLowerCase() : "tech";
  const safeCategory = ALLOWED_CATEGORIES.has(requestedCategory) ? requestedCategory : "tech";

  const upstreamUrl = new URL(API_ENDPOINT);
  upstreamUrl.searchParams.set("api_token", token);
  upstreamUrl.searchParams.set("language", "en");
  upstreamUrl.searchParams.set("limit", "3");
  upstreamUrl.searchParams.set("page", String(safePage));
  if (safeSearch) {
    upstreamUrl.searchParams.set("search", safeSearch);
  } else {
    upstreamUrl.searchParams.set("categories", safeCategory);
  }

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
    const body = await upstreamResponse.json().catch(() => null);

    if (!upstreamResponse.ok) {
      const message =
        upstreamResponse.status === 429
          ? "Daily request limit reached. Please try again later."
          : upstreamResponse.status === 401 || upstreamResponse.status === 403
            ? "TheNewsApi authentication failed. Check the server token."
            : "The news provider could not complete the request.";
      return { status: upstreamResponse.status, body: { error: message } };
    }

    return { status: 200, body };
  } catch (_error) {
    return {
      status: 502,
      body: { error: "Unable to reach the news provider. Please try again." },
    };
  }
}

module.exports = { getNews };

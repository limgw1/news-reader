export interface NewsArticle {
  uuid?: string;
  title: string;
  description?: string | null;
  snippet?: string | null;
  url: string;
  image_url?: string | null;
  published_at?: string | null;
  source?: string | null;
  categories?: string[];
}

export interface NewsPage {
  data: NewsArticle[];
  meta?: {
    found?: number;
    returned?: number;
    limit?: number;
    page?: number;
    total_pages?: number;
  };
}

export interface NewsFilters {
  category: string;
  search: string;
}

const API_PATH = "/api/news/all";
const PAGE_LIMIT = 3;

export async function getNewsPage(
  page: number,
  filters: NewsFilters,
  signal?: AbortSignal,
): Promise<NewsPage> {
  const params = new URLSearchParams({
    language: "en",
    limit: String(PAGE_LIMIT),
    page: String(page),
  });

  const search = filters.search.trim();
  if (search) {
    params.set("search", search);
  } else {
    params.set("categories", filters.category);
  }

  const proxiedUrl = `${API_PATH}?${params.toString()}`;
  console.info(`[news-reader] GET ${proxiedUrl}`);

  const response = await fetch(proxiedUrl, {
    headers: { Accept: "application/json" },
    signal,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: NewsArticle[];
    error?: string;
    meta?: NewsPage["meta"];
  };

  if (!response.ok) {
    let message = payload.error || "Something went wrong while loading the news.";
    if (response.status === 429) {
      message = "Daily request limit reached. Please try again later.";
    } else if (response.status === 401 || response.status === 403) {
      message = "TheNewsApi authentication failed. Check the server token.";
    }
    throw new Error(message);
  }

  return {
    data: Array.isArray(payload.data) ? payload.data : [],
    meta: payload.meta,
  };
}

export function articleKey(article: NewsArticle): string {
  return article.uuid || article.url;
}


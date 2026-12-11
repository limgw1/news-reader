import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HeadlinesList } from "./components/HeadlinesList";
import { articleKey, getNewsPage, type NewsArticle, type NewsFilters } from "./lib/newsapi";
import "./styles.css";

const CATEGORIES = [
  ["tech", "Technology"],
  ["general", "Top stories"],
  ["science", "Science"],
  ["sports", "Sports"],
  ["business", "Business"],
  ["health", "Health"],
  ["entertainment", "Culture"],
  ["politics", "Politics"],
  ["food", "Food"],
  ["travel", "Travel"],
] as const;

const FAVORITES_KEY = "news-reader:favorites";

function readFavorites(): NewsArticle[] {
  try {
    const value = localStorage.getItem(FAVORITES_KEY);
    const parsed: unknown = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? (parsed as NewsArticle[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [category, setCategory] = useState("tech");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<NewsFilters>({ category: "tech", search: "" });
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [page, setPage] = useState(1);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<NewsArticle[]>(readFavorites);
  const [isFavoritesView, setIsFavoritesView] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const cacheRef = useRef(new Map<number, NewsArticle[]>());
  const inFlightRef = useRef(new Map<number, Promise<NewsArticle[]>>());
  const activeKeyRef = useRef("");
  const requestSequenceRef = useRef(0);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const loadPage = useCallback((targetPage: number, requestFilters: NewsFilters) => {
    const requestKey = requestFilters.search.trim()
      ? `search:${requestFilters.search.trim()}`
      : `category:${requestFilters.category}`;
    const cached = cacheRef.current.get(targetPage);
    if (cached) return Promise.resolve(cached);

    const existing = inFlightRef.current.get(targetPage);
    if (existing) return existing;

    const request = getNewsPage(targetPage, requestFilters)
      .then((response) => {
        if (activeKeyRef.current === requestKey) {
          cacheRef.current.set(targetPage, response.data);
        }
        return response.data;
      })
      .finally(() => {
        if (inFlightRef.current.get(targetPage) === request) {
          inFlightRef.current.delete(targetPage);
        }
      });
    inFlightRef.current.set(targetPage, request);
    return request;
  }, []);

  useLayoutEffect(() => {
    const normalizedSearch = searchInput.trim();
    const nextFilters = { category, search: normalizedSearch };
    setLoading(true);
    setError(null);
    setArticles([]);
    setPage(1);
    setIndex(0);
    cacheRef.current = new Map();
    inFlightRef.current.clear();

    const key = normalizedSearch ? `search:${normalizedSearch}` : `category:${category}`;
    activeKeyRef.current = key;
    const sequence = ++requestSequenceRef.current;
    const timer = window.setTimeout(() => {
      loadPage(1, nextFilters)
        .then((items) => {
          if (sequence !== requestSequenceRef.current) return;
          setArticles(items);
          setPage(1);
          setIndex(0);
          setLoading(false);
        })
        .catch((cause: unknown) => {
          if (sequence !== requestSequenceRef.current) return;
          setError(cause instanceof Error ? cause.message : "Unable to load stories.");
          setLoading(false);
        });
    }, 220);

    setFilters(nextFilters);
    return () => window.clearTimeout(timer);
  }, [category, searchInput, loadPage]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Favorites remain usable for this session if storage is unavailable.
    }
  }, [favorites]);

  const shownArticles = isFavoritesView ? favorites : articles;
  const shownIndex = isFavoritesView ? Math.min(index, Math.max(0, favorites.length - 1)) : index;
  const hasPrevious = isFavoritesView
    ? shownIndex > 0
    : page > 1 || shownIndex > 0;
  const hasNext = isFavoritesView
    ? shownIndex < favorites.length - 1
    : shownIndex < articles.length - 1 || articles.length === 3;

  const changeLivePage = useCallback(
    async (targetPage: number, targetIndex: number, filtersAtRequest: NewsFilters) => {
      const sequence = requestSequenceRef.current;
      const cached = cacheRef.current.get(targetPage);
      if (cached) {
        setArticles(cached);
        setPage(targetPage);
        setIndex(Math.min(targetIndex, Math.max(cached.length - 1, 0)));
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const result = await loadPage(targetPage, filtersAtRequest);
        if (sequence !== requestSequenceRef.current) return;
        setArticles(result);
        setPage(targetPage);
        setIndex(Math.min(targetIndex, Math.max(result.length - 1, 0)));
        setLoading(false);
      } catch (cause) {
        if (sequence !== requestSequenceRef.current) return;
        setError(cause instanceof Error ? cause.message : "Unable to load stories.");
        setLoading(false);
      }
    },
    [loadPage],
  );

  useEffect(() => {
    if (isFavoritesView || loading || error || !articles.length) return;
    if (index === 1 && articles.length === 3) {
      void loadPage(page + 1, filtersRef.current).catch(() => undefined);
    }
    if (index === 0 && page > 1) {
      void loadPage(page - 1, filtersRef.current).catch(() => undefined);
    }
  }, [articles, error, index, isFavoritesView, loading, loadPage, page]);

  const navigateFirst = () => {
    if (isFavoritesView) {
      setIndex(0);
      return;
    }
    void changeLivePage(1, 0, filtersRef.current);
  };

  const navigatePrevious = () => {
    if (isFavoritesView) {
      setIndex((current) => Math.max(0, current - 1));
    } else if (index > 0) {
      setIndex((current) => current - 1);
    } else if (page > 1) {
      void changeLivePage(page - 1, 2, filtersRef.current);
    }
  };

  const navigateNext = () => {
    if (isFavoritesView) {
      setIndex((current) => Math.min(favorites.length - 1, current + 1));
    } else if (index < articles.length - 1) {
      setIndex((current) => current + 1);
    } else if (articles.length === 3) {
      void changeLivePage(page + 1, 0, filtersRef.current);
    }
  };

  const toggleFavorite = (article: NewsArticle) => {
    const key = articleKey(article);
    setFavorites((current) =>
      current.some((saved) => articleKey(saved) === key)
        ? current.filter((saved) => articleKey(saved) !== key)
        : [article, ...current],
    );
  };

  const selectCategory = (nextCategory: string) => {
    setIsFavoritesView(false);
    setCategory(nextCategory);
    setSearchInput("");
  };

  const pageTitle = useMemo(() => {
    if (isFavoritesView) return "Your favourites";
    const selected = CATEGORIES.find(([value]) => value === category)?.[1] ?? "Top stories";
    return filters.search ? `Search: ${filters.search}` : selected;
  }, [category, filters.search, isFavoritesView]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Daily Signal home">
          <span className="brand-mark" aria-hidden="true">d.</span>
          <span className="brand-copy">
            <strong>DAILY SIGNAL</strong>
            <small>NEWS, IN FOCUS</small>
          </span>
        </a>
        <div className="edition-mark">
          <span className="edition-dot" />
          YOUR DAILY EDITION
        </div>
        <button
          className="mobile-filter-toggle"
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="filter-sidebar"
        >
          <span aria-hidden="true">{filtersOpen ? "×" : "☷"}</span>
          {filtersOpen ? "Hide filters" : "Show filters"}
        </button>
      </header>

      <div className="workspace">
        <aside
          className={`sidebar${filtersOpen ? " is-open" : ""}`}
          id="filter-sidebar"
          aria-label="News filters"
        >
          <div className="sidebar-heading">
            <span className="eyebrow">MAKE IT YOURS</span>
            <h2>Find your<br />point of view.</h2>
          </div>

          <form className="search-form" onSubmit={(event) => event.preventDefault()} role="search">
            <label className="sr-only" htmlFor="news-search">Search stories</label>
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              id="news-search"
              type="search"
              placeholder="Search stories"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {searchInput && (
              <button
                className="clear-search"
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
              >
                ×
              </button>
            )}
          </form>

          <div className="section-label">EXPLORE SECTIONS</div>
          <nav className="category-nav" aria-label="News categories">
            {CATEGORIES.map(([value, label], sectionIndex) => (
              <button
                className={`category-link${category === value && !searchInput && !isFavoritesView ? " is-active" : ""}`}
                key={value}
                type="button"
                onClick={() => selectCategory(value)}
                aria-current={category === value && !searchInput && !isFavoritesView ? "page" : undefined}
              >
                <span className="category-number">{String(sectionIndex + 1).padStart(2, "0")}</span>
                <span>{label}</span>
                {category === value && !searchInput && !isFavoritesView && (
                  <span className="active-arrow" aria-hidden="true">↗</span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <button
              className={`favorites-link${isFavoritesView ? " is-active" : ""}`}
              type="button"
              onClick={() => {
                setIsFavoritesView((current) => !current);
                setIndex(0);
              }}
              aria-pressed={isFavoritesView}
            >
              <span className="favorites-heart" aria-hidden="true">♡</span>
              <span>Favourites</span>
              <span className="favorite-count">{favorites.length}</span>
            </button>
            <p className="sidebar-note">A little less noise.<br />A little more signal.</p>
          </div>
        </aside>

        <section className="content-area">
          <div className="content-heading">
            <div>
              <span className="eyebrow">THE STORY, RIGHT NOW</span>
              <h2>{pageTitle}</h2>
            </div>
            <span className="language-chip"><span aria-hidden="true">◎</span> ENGLISH EDITION</span>
          </div>
          <HeadlinesList
            articles={shownArticles}
            index={shownIndex}
            page={page}
            loading={!isFavoritesView && loading}
            error={!isFavoritesView ? error : null}
            favorites={favorites}
            isFavoritesView={isFavoritesView}
            onToggleFavorite={toggleFavorite}
            onFirst={navigateFirst}
            onPrevious={navigatePrevious}
            onNext={navigateNext}
            onSelectIndex={setIndex}
            hasPrevious={hasPrevious}
            hasNext={hasNext}
          />
          <footer className="content-footer">
            <span>INDEPENDENTLY CURATED FOR THE CURIOUS</span>
            <span>TAKE A MOMENT. STAY INFORMED.</span>
          </footer>
        </section>
      </div>
    </main>
  );
}

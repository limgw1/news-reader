import { useEffect, useState } from "react";
import { articleKey, type NewsArticle } from "../lib/newsapi";

interface HeadlinesListProps {
  articles: NewsArticle[];
  index: number;
  page: number;
  loading: boolean;
  error: string | null;
  favorites: NewsArticle[];
  isFavoritesView: boolean;
  onToggleFavorite: (article: NewsArticle) => void;
  onFirst: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSelectIndex: (index: number) => void;
  hasPrevious: boolean;
  hasNext: boolean;
}

function formatDate(value?: string | null): string {
  if (!value) return "Latest";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Latest"
    : new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(
        date,
      );
}

function LoadingCard() {
  return (
    <div className="loading-card" role="status" aria-label="Loading articles">
      <span className="loading-orbit" aria-hidden="true" />
      <span className="sr-only">Loading stories…</span>
    </div>
  );
}

export function HeadlinesList({
  articles,
  index,
  page,
  loading,
  error,
  favorites,
  isFavoritesView,
  onToggleFavorite,
  onFirst,
  onPrevious,
  onNext,
  onSelectIndex,
  hasPrevious,
  hasNext,
}: HeadlinesListProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const article = articles[index];
  const savedKeys = new Set(favorites.map(articleKey));

  useEffect(() => {
    setImageFailed(false);
  }, [article && articleKey(article)]);

  if (loading) {
    return (
      <section className="story-stage" aria-live="polite">
        <LoadingCard />
      </section>
    );
  }

  if (error) {
    return (
      <section className="story-stage">
        <div className="empty-state error-state" role="alert">
          <span className="eyebrow">A brief interruption</span>
          <h2>We couldn’t load the stories.</h2>
          <p>{error}</p>
        </div>
      </section>
    );
  }

  if (!article) {
    return (
      <section className="story-stage">
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">✳</span>
          <span className="eyebrow">{isFavoritesView ? "Your reading list" : "Fresh perspective"}</span>
          <h2>{isFavoritesView ? "No saved stories yet." : "No stories found."}</h2>
          <p>
            {isFavoritesView
              ? "Save an article and it will be waiting here for you."
              : "Try another search or choose a different section."}
          </p>
        </div>
      </section>
    );
  }

  const isSaved = savedKeys.has(articleKey(article));
  const image = imageFailed || !article.image_url ? "/placeholder.png" : article.image_url;

  return (
    <section className="story-stage" aria-label="Featured story">
      <article className="featured-card">
        <img
          className="featured-image"
          src={image}
          alt={article.title ? `Illustration for ${article.title}` : "News story"}
          onError={() => setImageFailed(true)}
        />
        <div className="image-wash" aria-hidden="true" />
        <div className="story-panel">
          <div className="story-meta">
            <span className="eyebrow">{article.source || "The daily brief"}</span>
            <span className="meta-divider" aria-hidden="true" />
            <time dateTime={article.published_at || undefined}>{formatDate(article.published_at)}</time>
          </div>
          <h1>{article.title}</h1>
          <p className="story-description">
            {article.description || article.snippet || "A closer look at the story making headlines today."}
          </p>
          <div className="story-actions">
            <a className="read-button" href={article.url} target="_blank" rel="noreferrer">
              View full article <span aria-hidden="true">↗</span>
            </a>
            <button
              className={`save-button${isSaved ? " is-saved" : ""}`}
              type="button"
              onClick={() => onToggleFavorite(article)}
              aria-pressed={isSaved}
            >
              <span aria-hidden="true">{isSaved ? "♥" : "♡"}</span>
              {isSaved ? "Saved to favourites" : "Save to favourites"}
            </button>
          </div>
        </div>
        <div className="card-index" aria-hidden="true">
          <span>{String((page - 1) * 3 + index + 1).padStart(2, "0")}</span>
          <i />
          <span>STORY</span>
        </div>
      </article>

      <nav className="pager" aria-label="Story navigation">
        <button
          className="pager-button pager-edge"
          type="button"
          onClick={onFirst}
          disabled={!hasPrevious}
          aria-label="First story"
          title="First story"
        >
          «
        </button>
        <button
          className="pager-button pager-edge"
          type="button"
          onClick={onPrevious}
          disabled={!hasPrevious}
          aria-label="Previous story"
          title="Previous story"
        >
          ‹
        </button>
        <div className="pager-dots" role="group" aria-label="Stories on this page">
          {articles.map((item, dotIndex) => {
            const absoluteNumber = isFavoritesView ? dotIndex + 1 : (page - 1) * 3 + dotIndex + 1;
            return (
              <button
                className={`pager-dot${dotIndex === index ? " is-active" : ""}`}
                key={articleKey(item)}
                type="button"
                onClick={() => onSelectIndex(dotIndex)}
                aria-label={`Go to story ${absoluteNumber}`}
                aria-current={dotIndex === index ? "step" : undefined}
              >
                {absoluteNumber}
              </button>
            );
          })}
        </div>
        <button
          className="pager-button pager-edge"
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          aria-label="Next story"
          title="Next story"
        >
          ›
        </button>
        <span className="pager-caption">
          {isFavoritesView ? "SAVED STORIES" : `PAGE ${String(page).padStart(2, "0")}`}
        </span>
      </nav>
    </section>
  );
}

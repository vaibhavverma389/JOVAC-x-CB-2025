import { SAMPLE_USERS } from "../utils/storage.js";

export default function SearchBar({
  inputValue,
  onInputChange,
  onSubmit,
  onClear,
  loading,
  history,
  onSelectUser,
  onClearHistory,
  inputRef,
}) {
  const isShowingSamples = history.length === 0;
  const items = isShowingSamples ? SAMPLE_USERS : history;

  return (
    <section className="card search-card">
      <form id="searchdata" onSubmit={onSubmit}>
        <label htmlFor="takeusername" className="sr-only">
          GitHub Username
        </label>
        <div className="search-row">
          <div className="search-input-wrap">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              id="takeusername"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Search GitHub username (e.g. octocat, torvalds, gaearon)..."
              autoComplete="off"
              required
            />
          </div>

          <div className="search-buttons">
            <button type="submit" id="searchBtn" className="btn btn-primary" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </button>
            <button
              type="button"
              id="clearBtn"
              className="btn btn-secondary"
              onClick={onClear}
            >
              Clear
            </button>
          </div>
        </div>

        <div id="historySection" className="history-bar">
          <span id="historyLabel" className="pill-section-label">
            {isShowingSamples ? "Popular:" : "Recent:"}
          </span>
          <div id="historyList" className="chip-list">
            {items.map((username) => (
              <button
                key={username}
                type="button"
                className="chip"
                onClick={() => onSelectUser(username)}
              >
                @{username}
              </button>
            ))}
          </div>
          {!isShowingSamples && (
            <button
              type="button"
              id="clearHistoryBtn"
              className="text-btn"
              onClick={onClearHistory}
            >
              Clear history
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default function Header({ theme, onToggleTheme, apiMeta }) {
  const remaining = apiMeta?.rateLimit?.remaining;
  const limit = apiMeta?.rateLimit?.limit;

  return (
    <header className="header-bar">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
          </svg>
        </div>
        <div>
          <h1>GitHub Profile Viewer</h1>
          <p className="brand-subtitle">Explore developer profiles, repos & activity</p>
        </div>
      </div>

      <div className="header-actions">
        {apiMeta && (
          <span
            className={`api-badge ${apiMeta.cached ? "cached" : "live"}`}
            title="Response source and GitHub API quota"
          >
            <span className="status-dot" />
            {apiMeta.cached ? "Cached" : "Live"}
            {typeof remaining === "number" && typeof limit === "number"
              ? ` • ${remaining}/${limit} left`
              : ""}
          </span>
        )}
        <button
          type="button"
          id="themeToggle"
          className="btn btn-secondary icon-btn"
          aria-label="Toggle dark mode"
          aria-pressed={theme === "dark"}
          onClick={onToggleTheme}
        >
          {theme === "dark" ? (
            <>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
              <span>Light</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
              <span>Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}

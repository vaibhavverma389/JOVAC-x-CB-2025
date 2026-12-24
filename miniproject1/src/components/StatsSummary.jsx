import { computeLanguageStats, formatNumber } from "../utils/formatters.js";

export default function StatsSummary({ repos }) {
  if (!repos) {
    return null;
  }

  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);
  const languages = computeLanguageStats(repos);

  return (
    <section id="statsSummary" className="card stats-summary">
      <div className="stats-grid">
        <div className="stat-box">
          <span className="stat-label">Loaded Repos</span>
          <strong id="loadedReposCount" className="stat-value">
            {formatNumber(repos.length)}
          </strong>
        </div>
        <div className="stat-box">
          <span className="stat-label">Total Stars</span>
          <strong id="totalStarsCount" className="stat-value star-accent">
            ★ {formatNumber(totalStars)}
          </strong>
        </div>
        <div className="stat-box">
          <span className="stat-label">Total Forks</span>
          <strong id="totalForksCount" className="stat-value fork-accent">
            ⑂ {formatNumber(totalForks)}
          </strong>
        </div>
      </div>

      {languages.length > 0 && (
        <div id="languageSection" className="language-section">
          <div className="language-header">
            <h4>Top Languages</h4>
            <span className="language-caption">Based on {repos.length} repositories</span>
          </div>
          <div
            id="languageBar"
            className="language-bar"
            aria-label="Repository language distribution"
          >
            {languages.map((item) => (
              <div
                key={item.language}
                className="language-segment"
                style={{
                  width: `${item.percentage.toFixed(2)}%`,
                  backgroundColor: item.color,
                }}
                title={`${item.language}: ${item.count} (${item.percentage.toFixed(1)}%)`}
              />
            ))}
          </div>
          <div id="languageLegend" className="language-legend">
            {languages.map((item) => (
              <span key={item.language} className="language-pill">
                <span
                  className="language-dot"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.language}</span>
                <span className="language-pct">{item.percentage.toFixed(0)}%</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

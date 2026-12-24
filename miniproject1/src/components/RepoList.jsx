import {
  formatDate,
  formatNumber,
  getLanguageColor,
  toSafeHttpUrl,
} from "../utils/formatters.js";

export default function RepoList({ repos, totalLoadedRepos }) {
  if (totalLoadedRepos === 0) {
    return (
      <div id="repos" className="card panel-empty">
        <p>No public repositories found.</p>
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div id="repos" className="card panel-empty">
        <p>No repositories match your current filter.</p>
      </div>
    );
  }

  return (
    <div id="repos" className="repo-grid">
      {repos.map((repo) => {
        const safeRepoUrl = toSafeHttpUrl(repo.html_url);
        const safeHomepage = toSafeHttpUrl(repo.homepage, true);
        const spdx = repo.license?.spdx_id;
        const langColor = repo.language ? getLanguageColor(repo.language) : null;

        return (
          <article key={repo.id || repo.name} className="repo-card">
            <div className="repo-header">
              <h4 className="repo-title">
                {safeRepoUrl ? (
                  <a href={safeRepoUrl} target="_blank" rel="noopener noreferrer">
                    {repo.name || "Unnamed repository"}
                  </a>
                ) : (
                  repo.name || "Unnamed repository"
                )}
              </h4>
              <div className="repo-badges">
                {repo.fork && <span className="repo-badge">Fork</span>}
                {repo.archived && <span className="repo-badge warn">Archived</span>}
              </div>
            </div>

            <p className="repo-desc">{repo.description || "No description provided."}</p>

            <div className="repo-meta">
              <span className="meta-item">
                {langColor && (
                  <span
                    className="language-dot"
                    style={{ backgroundColor: langColor }}
                  />
                )}
                {repo.language || "Unspecified"}
              </span>
              <span className="meta-item" title="Stars">
                ★ {formatNumber(repo.stargazers_count ?? 0)}
              </span>
              <span className="meta-item" title="Forks">
                ⑂ {formatNumber(repo.forks_count ?? 0)}
              </span>
              {spdx && spdx !== "NOASSERTION" && (
                <span className="meta-item">{spdx}</span>
              )}
              {repo.updated_at && (
                <span className="meta-item">Updated {formatDate(repo.updated_at)}</span>
              )}
              {safeHomepage && (
                <a
                  className="meta-link"
                  href={safeHomepage}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live ↗
                </a>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

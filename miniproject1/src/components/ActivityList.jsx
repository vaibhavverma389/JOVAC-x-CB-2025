import { describeEvent, formatDate, toSafeHttpUrl } from "../utils/formatters.js";

export default function ActivityList({ events, loading, error }) {
  if (loading) {
    return (
      <div id="activity" className="card panel-empty">
        <p>Loading recent activity...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div id="activity" className="status-banner error">
        {error}
      </div>
    );
  }

  if (!events) {
    return null;
  }

  if (events.length === 0) {
    return (
      <div id="activity" className="card panel-empty">
        <p>No recent public activity found.</p>
      </div>
    );
  }

  return (
    <div id="activity" className="activity-list">
      {events.map((event) => {
        const repoName = event.repo?.name || "";
        const encodedRepoPath = repoName
          ? repoName
              .split("/")
              .map((part) => encodeURIComponent(part))
              .join("/")
          : "";
        const safeRepoUrl = encodedRepoPath
          ? toSafeHttpUrl(`https://github.com/${encodedRepoPath}`)
          : null;

        return (
          <article
            key={event.id || `${event.type}-${event.created_at}`}
            className="activity-card"
          >
            <span className="activity-dot" aria-hidden="true" />
            <div className="activity-body">
              <div className="activity-summary">{describeEvent(event)}</div>
              <div className="activity-meta">
                <span>{formatDate(event.created_at)}</span>
                {safeRepoUrl && (
                  <>
                    <span>•</span>
                    <a href={safeRepoUrl} target="_blank" rel="noopener noreferrer">
                      {repoName}
                    </a>
                  </>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

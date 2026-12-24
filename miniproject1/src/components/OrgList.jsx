import { toSafeHttpUrl } from "../utils/formatters.js";

export default function OrgList({ orgs, loading, error }) {
  if (loading) {
    return (
      <div id="orgs" className="card panel-empty">
        <p>Loading organizations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div id="orgs" className="status-banner error">
        {error}
      </div>
    );
  }

  if (!orgs) {
    return null;
  }

  if (orgs.length === 0) {
    return (
      <div id="orgs" className="card panel-empty">
        <p>No public organizations found.</p>
      </div>
    );
  }

  return (
    <div id="orgs" className="org-grid">
      {orgs.map((org) => {
        const safeAvatar = toSafeHttpUrl(org.avatar_url);
        const login = org.login || "";
        return (
          <article key={org.id || login} className="org-card">
            {safeAvatar && (
              <img
                className="org-avatar"
                src={safeAvatar}
                alt={`${login || "Organization"} avatar`}
              />
            )}
            <div className="org-info">
              <a
                className="org-name"
                href={`https://github.com/${encodeURIComponent(login)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {login || "Organization"}
              </a>
              {org.description && <p className="repo-desc">{org.description}</p>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

import { formatDate, formatNumber, toSafeHttpUrl } from "../utils/formatters.js";

export default function ProfileCard({
  userData,
  loading,
  errorState,
  copied,
  onCopyUsername,
  isBookmarked,
  onToggleBookmark,
}) {
  if (loading) {
    return (
      <section id="profile" className="card profile-empty-card">
        <div className="skeleton-row">
          <div className="skeleton-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton-line lg" />
            <div className="skeleton-line md" />
            <div className="skeleton-line sm" />
          </div>
        </div>
      </section>
    );
  }

  if (!userData) {
    return (
      <section id="profile" className="card profile-empty-card">
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </div>
          <h3>{errorState || "Ready to explore GitHub"}</h3>
          <p>
            {errorState
              ? "Try checking the spelling or picking another username above."
              : "Enter any GitHub username above to inspect their profile stats, language breakdown, repositories, organizations, and recent activity."}
          </p>
        </div>
      </section>
    );
  }

  const safeAvatarUrl = toSafeHttpUrl(userData.avatar_url);
  const safeProfileUrl = toSafeHttpUrl(userData.html_url);
  const safeBlogUrl = toSafeHttpUrl(userData.blog, true);
  const twitterHandle = userData.twitter_username?.trim() || "";

  const hireableLabel =
    userData.hireable === true
      ? "Available for hire"
      : userData.hireable === false
        ? "Not hireable"
        : null;

  return (
    <section id="profile" className="card profile-card">
      <div className="profile-hero">
        <div className="profile-identity">
          {safeAvatarUrl ? (
            <img
              id="avatar"
              className="profile-avatar"
              src={safeAvatarUrl}
              alt={`${userData.login || "User"} avatar`}
            />
          ) : (
            <div className="profile-avatar-fallback">
              {(userData.login || "?").slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="profile-headline">
            <div className="profile-name-row">
              <h2 id="name">{userData.name || userData.login || "N/A"}</h2>
              <span className="pill-badge" id="type">
                {userData.type || userData.user_view_type || "User"}
              </span>
              {hireableLabel && (
                <span
                  id="hireable"
                  className={`pill-badge ${userData.hireable ? "success" : "muted"}`}
                >
                  {hireableLabel}
                </span>
              )}
            </div>

            <div className="profile-handle" id="uname">
              @{userData.login}
            </div>

            <p id="bio" className="profile-bio">
              {userData.bio || "No bio provided."}
            </p>
          </div>
        </div>

        <div id="profileActions" className="profile-actions">
          {safeProfileUrl && (
            <a
              id="profileLink"
              className="btn btn-primary"
              href={safeProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open on GitHub
            </a>
          )}
          <button
            type="button"
            id="copyUsernameBtn"
            className="btn btn-secondary"
            onClick={onCopyUsername}
          >
            {copied ? "Copied!" : "Copy Username"}
          </button>
          <button
            type="button"
            id="bookmarkBtn"
            className={`btn btn-secondary ${isBookmarked ? "bookmarked" : ""}`}
            onClick={onToggleBookmark}
          >
            {isBookmarked ? "★ Saved" : "☆ Save"}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-tile">
          <span className="kpi-label">Followers</span>
          <strong id="followers" className="kpi-value">
            {formatNumber(userData.followers ?? 0)}
          </strong>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Following</span>
          <strong id="following" className="kpi-value">
            {formatNumber(userData.following ?? 0)}
          </strong>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Public Repos</span>
          <strong id="public_repos" className="kpi-value">
            {formatNumber(userData.public_repos ?? 0)}
          </strong>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Public Gists</span>
          <strong id="public_gists" className="kpi-value">
            {formatNumber(userData.public_gists ?? 0)}
          </strong>
        </div>
      </div>

      <div className="profile-details-grid">
        <div className="detail-item">
          <span className="detail-label">Company</span>
          <span id="company" className="detail-value">
            {userData.company || "Not specified"}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Location</span>
          <span id="location" className="detail-value">
            {userData.location || "Not specified"}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Email</span>
          <span id="email" className="detail-value">
            {userData.email || "Not public"}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Website / Blog</span>
          <span id="blog" className="detail-value">
            {safeBlogUrl ? (
              <a href={safeBlogUrl} target="_blank" rel="noopener noreferrer">
                {userData.blog.trim()}
              </a>
            ) : userData.blog ? (
              userData.blog.trim()
            ) : (
              "Not provided"
            )}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Twitter / X</span>
          <span id="so" className="detail-value">
            {twitterHandle ? (
              <a
                href={`https://x.com/${encodeURIComponent(twitterHandle)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                @{twitterHandle}
              </a>
            ) : (
              "Not linked"
            )}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Member Since</span>
          <span id="jdate" className="detail-value">
            {formatDate(userData.created_at)} (Active {formatDate(userData.updated_at)})
          </span>
        </div>
      </div>
    </section>
  );
}

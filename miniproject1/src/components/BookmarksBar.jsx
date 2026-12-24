import { toSafeHttpUrl } from "../utils/formatters.js";

export default function BookmarksBar({
  bookmarks,
  onSelectUser,
  onRemoveBookmark,
}) {
  if (bookmarks.length === 0) {
    return null;
  }

  return (
    <section className="bookmarks-bar" aria-label="Saved profile bookmarks">
      <span className="pill-section-label">Saved:</span>
      <div className="chip-list">
        {bookmarks.map((bookmark) => {
          const safeAvatar = toSafeHttpUrl(bookmark.avatar_url);
          return (
            <div key={bookmark.login} className="bookmark-pill">
              <button
                type="button"
                className="bookmark-select-btn"
                onClick={() => onSelectUser(bookmark.login)}
                title={
                  bookmark.name
                    ? `${bookmark.name} (@${bookmark.login})`
                    : bookmark.login
                }
              >
                {safeAvatar && (
                  <img
                    src={safeAvatar}
                    alt=""
                    className="bookmark-avatar"
                  />
                )}
                <span>@{bookmark.login}</span>
              </button>
              <button
                type="button"
                className="bookmark-remove-btn"
                aria-label={`Remove ${bookmark.login} bookmark`}
                onClick={() => onRemoveBookmark(bookmark.login)}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export const STORAGE_KEYS = {
  history: "gh_viewer_history",
  bookmarks: "gh_viewer_bookmarks",
  theme: "gh_viewer_theme",
};

export const SAMPLE_USERS = ["octocat", "torvalds", "gaearon"];
export const MAX_HISTORY_ITEMS = 6;

export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

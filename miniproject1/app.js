const STORAGE_KEYS = {
  history: "gh_viewer_history",
  theme: "gh_viewer_theme",
};
const SAMPLE_USERS = ["octocat", "torvalds", "gaearon"];
const MAX_HISTORY_ITEMS = 6;

const LANGUAGE_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572a5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Go: "#00add8",
  Rust: "#dea584",
  PHP: "#4f5d95",
  Ruby: "#701516",
  Swift: "#f05138",
  Kotlin: "#a97bff",
  Shell: "#89e051",
  Other: "#8b949e",
};
const FALLBACK_PALETTE = [
  "#2f81f7",
  "#2ea043",
  "#d29922",
  "#a371f7",
  "#db61a2",
  "#39c5cf",
];

const form = document.getElementById("searchdata");
const usernameInput = document.getElementById("takeusername");
const searchBtn = document.getElementById("searchBtn");
const clearBtn = document.getElementById("clearBtn");
const themeToggleBtn = document.getElementById("themeToggle");
const historyLabel = document.getElementById("historyLabel");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const statusBanner = document.getElementById("statusBanner");

const avatarEl = document.getElementById("avatar");
const avatarPlaceholder = document.getElementById("avatarPlaceholder");
const profileActions = document.getElementById("profileActions");
const profileLink = document.getElementById("profileLink");
const copyUsernameBtn = document.getElementById("copyUsernameBtn");

const statsSummary = document.getElementById("statsSummary");
const loadedReposCount = document.getElementById("loadedReposCount");
const totalStarsCount = document.getElementById("totalStarsCount");
const totalForksCount = document.getElementById("totalForksCount");
const languageSection = document.getElementById("languageSection");
const languageBar = document.getElementById("languageBar");
const languageLegend = document.getElementById("languageLegend");

const profileTabs = document.getElementById("profileTabs");
const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
const panels = {
  repos: document.getElementById("reposPanel"),
  orgs: document.getElementById("orgsPanel"),
  activity: document.getElementById("activityPanel"),
};

const repoControls = document.getElementById("repoControls");
const repoFilterInput = document.getElementById("repoFilterInput");
const languageFilter = document.getElementById("languageFilter");
const repoSort = document.getElementById("repoSort");
const repoCountBadge = document.getElementById("repoCountBadge");

const reposDiv = document.getElementById("repos");
const orgsDiv = document.getElementById("orgs");
const activityDiv = document.getElementById("activity");

const state = {
  currentUsername: "",
  totalPublicRepos: 0,
  repos: [],
  orgsCache: null,
  activityCache: null,
  activeRequestId: 0,
  abortController: null,
  copyResetTimer: null,
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function toSafeHttpUrl(rawUrl, allowBareDomain = false) {
  if (typeof rawUrl !== "string") {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  let candidate = trimmed;
  if (
    allowBareDomain &&
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) &&
    /^[^\s]+\.[^\s]+$/.test(trimmed)
  ) {
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function syncQueryParam(username) {
  try {
    const url = new URL(window.location.href);
    if (username) {
      url.searchParams.set("user", username);
    } else {
      url.searchParams.delete("user");
    }
    window.history.replaceState({}, "", url.toString());
  } catch {
    // Ignore URL update failures (e.g. restricted file:// origins)
  }
}

function formatNumber(num) {
  return typeof num === "number" ? num.toLocaleString() : "0";
}

function formatDate(dateString, fallback = "N/A") {
  if (!dateString) {
    return fallback;
  }
  const parsed = new Date(dateString);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toLocaleDateString();
}

function getLanguageColor(language, index = 0) {
  if (LANGUAGE_COLORS[language]) {
    return LANGUAGE_COLORS[language];
  }
  return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

function showStatus(message, type = "info") {
  if (!message) {
    statusBanner.textContent = "";
    statusBanner.className = "status-banner";
    statusBanner.hidden = true;
    return;
  }
  statusBanner.textContent = message;
  statusBanner.className = `status-banner ${type}`;
  statusBanner.hidden = false;
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  if (isDark) {
    document.documentElement.dataset.theme = "dark";
    themeToggleBtn.textContent = "Light Mode";
    themeToggleBtn.setAttribute("aria-pressed", "true");
  } else {
    delete document.documentElement.dataset.theme;
    themeToggleBtn.textContent = "Dark Mode";
    themeToggleBtn.setAttribute("aria-pressed", "false");
  }
}

function initTheme() {
  const saved = readStorage(STORAGE_KEYS.theme, "light");
  applyTheme(saved === "dark" ? "dark" : "light");
}

function getHistory() {
  const items = readStorage(STORAGE_KEYS.history, []);
  return Array.isArray(items)
    ? items.filter((item) => typeof item === "string" && item.trim() !== "")
    : [];
}

function saveToHistory(username) {
  const normalized = username.trim();
  if (!normalized) {
    return;
  }
  const filtered = getHistory().filter(
    (entry) => entry.toLowerCase() !== normalized.toLowerCase()
  );
  const next = [normalized, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  writeStorage(STORAGE_KEYS.history, next);
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  historyList.textContent = "";

  const isShowingSamples = history.length === 0;
  const items = isShowingSamples ? SAMPLE_USERS : history;
  historyLabel.textContent = isShowingSamples ? "Try:" : "Recent:";
  clearHistoryBtn.hidden = isShowingSamples;

  items.forEach((username) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "history-chip";
    chip.textContent = username;
    chip.addEventListener("click", () => {
      usernameInput.value = username;
      fetchData(username);
    });
    historyList.appendChild(chip);
  });
}

function switchTab(tabName) {
  tabButtons.forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  Object.entries(panels).forEach(([name, panel]) => {
    panel.hidden = name !== tabName;
  });

  if (tabName === "orgs" && state.currentUsername && state.orgsCache === null) {
    loadOrganizations(state.currentUsername);
  }
  if (tabName === "activity" && state.currentUsername && state.activityCache === null) {
    loadRecentActivity(state.currentUsername);
  }
}

function resetProfileFields(fallbackText, placeholderText = "No user loaded") {
  avatarEl.style.display = "none";
  avatarEl.src = "";
  avatarPlaceholder.textContent = placeholderText;
  avatarPlaceholder.hidden = false;

  profileActions.hidden = true;
  profileLink.hidden = true;
  profileLink.href = "#";
  copyUsernameBtn.hidden = true;
  copyUsernameBtn.textContent = "Copy Username";

  document.getElementById("name").textContent = fallbackText;
  document.getElementById("uname").textContent = fallbackText;
  document.getElementById("bio").textContent = fallbackText;
  document.getElementById("email").textContent = fallbackText;
  document.getElementById("location").textContent = fallbackText;
  document.getElementById("blog").textContent = fallbackText;
  document.getElementById("company").textContent = fallbackText;
  document.getElementById("followers").textContent = fallbackText ? "##" : "";
  document.getElementById("following").textContent = fallbackText ? "##" : "";
  document.getElementById("public_repos").textContent = fallbackText ? "##" : "";
  document.getElementById("public_gists").textContent = fallbackText ? "##" : "";
  document.getElementById("hireable").textContent = fallbackText;
  document.getElementById("jdate").textContent = fallbackText ? "##/##/####" : "";
  document.getElementById("lastdate").textContent = fallbackText ? "##/##/####" : "";
  document.getElementById("type").textContent = fallbackText;
  document.getElementById("so").textContent = fallbackText;

  statsSummary.hidden = true;
  languageSection.hidden = true;
  languageBar.textContent = "";
  languageLegend.textContent = "";

  profileTabs.hidden = true;
  repoControls.hidden = true;
  repoFilterInput.value = "";
  languageFilter.textContent = "";
  const defaultLangOption = document.createElement("option");
  defaultLangOption.value = "all";
  defaultLangOption.textContent = "All Languages";
  languageFilter.appendChild(defaultLangOption);
  repoSort.value = "updated";
  repoCountBadge.textContent = "";

  orgsDiv.textContent = "";
  activityDiv.textContent = "";
  switchTab("repos");
}

function clearAll() {
  if (state.abortController) {
    state.abortController.abort();
    state.abortController = null;
  }
  state.activeRequestId += 1;
  state.currentUsername = "";
  state.totalPublicRepos = 0;
  state.repos = [];
  state.orgsCache = null;
  state.activityCache = null;

  usernameInput.value = "";
  reposDiv.textContent = "";
  showStatus("");
  resetProfileFields("", "Search a GitHub profile");
  syncQueryParam("");
  usernameInput.focus();
}

async function fetchGitHubJson(url, signal) {
  const res = await fetch(url, {
    signal,
    headers: { Accept: "application/vnd.github+json" },
  });

  if (!res.ok) {
    if (res.status === 404) {
      const err = new Error("User not found......");
      err.status = 404;
      throw err;
    }
    if (res.status === 403 || res.status === 429) {
      const remaining = res.headers.get("X-RateLimit-Remaining");
      const resetEpoch = res.headers.get("X-RateLimit-Reset");
      if (remaining === "0" || res.status === 429) {
        const resetTime = resetEpoch
          ? new Date(Number(resetEpoch) * 1000).toLocaleTimeString()
          : "later";
        throw new Error(
          `GitHub API rate limit reached. Please try again after ${resetTime}.`
        );
      }
    }
    throw new Error(`Failed to fetch GitHub data (HTTP ${res.status})`);
  }

  return res.json();
}

function renderProfile(userData) {
  const safeAvatarUrl = toSafeHttpUrl(userData.avatar_url);
  if (safeAvatarUrl) {
    avatarEl.src = safeAvatarUrl;
    avatarEl.alt = `${userData.login || "User"} avatar`;
    avatarEl.style.display = "block";
    avatarPlaceholder.hidden = true;
  } else {
    avatarEl.src = "";
    avatarEl.style.display = "none";
    avatarPlaceholder.textContent = "No avatar available";
    avatarPlaceholder.hidden = false;
  }

  const safeProfileUrl = toSafeHttpUrl(userData.html_url);
  if (safeProfileUrl) {
    profileLink.href = safeProfileUrl;
    profileLink.hidden = false;
  } else {
    profileLink.hidden = true;
  }

  if (userData.login) {
    copyUsernameBtn.hidden = false;
    copyUsernameBtn.textContent = "Copy Username";
  }
  profileActions.hidden = !safeProfileUrl && !userData.login;

  document.getElementById("name").textContent = userData.name || "N/A";
  document.getElementById("uname").textContent = userData.login || "N/A";
  document.getElementById("bio").textContent = userData.bio || "No bio provided";
  document.getElementById("email").textContent = userData.email || "Not Public";
  document.getElementById("location").textContent = userData.location || "N/A";
  document.getElementById("company").textContent = userData.company || "N/A";
  document.getElementById("followers").textContent = formatNumber(userData.followers ?? 0);
  document.getElementById("following").textContent = formatNumber(userData.following ?? 0);
  document.getElementById("public_repos").textContent = formatNumber(userData.public_repos ?? 0);
  document.getElementById("public_gists").textContent = formatNumber(userData.public_gists ?? 0);
  document.getElementById("hireable").textContent =
    userData.hireable === true ? "Yes" : userData.hireable === false ? "No" : "Not specified";
  document.getElementById("jdate").textContent = formatDate(userData.created_at);
  document.getElementById("lastdate").textContent = formatDate(userData.updated_at);
  document.getElementById("type").textContent =
    userData.type || userData.user_view_type || "N/A";

  const blogEl = document.getElementById("blog");
  blogEl.textContent = "";
  const safeBlogUrl = toSafeHttpUrl(userData.blog, true);
  if (safeBlogUrl) {
    const blogLink = document.createElement("a");
    blogLink.href = safeBlogUrl;
    blogLink.target = "_blank";
    blogLink.rel = "noopener noreferrer";
    blogLink.textContent = userData.blog.trim();
    blogEl.appendChild(blogLink);
  } else {
    blogEl.textContent = userData.blog ? userData.blog.trim() : "Not found";
  }

  const twitterEl = document.getElementById("so");
  twitterEl.textContent = "";
  if (userData.twitter_username) {
    const twitterLink = document.createElement("a");
    twitterLink.href = `https://x.com/${encodeURIComponent(userData.twitter_username)}`;
    twitterLink.target = "_blank";
    twitterLink.rel = "noopener noreferrer";
    twitterLink.textContent = `@${userData.twitter_username}`;
    twitterEl.appendChild(twitterLink);
  } else {
    twitterEl.textContent = "Not found";
  }
}

function renderStatsAndLanguages(repos) {
  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);

  loadedReposCount.textContent = formatNumber(repos.length);
  totalStarsCount.textContent = formatNumber(totalStars);
  totalForksCount.textContent = formatNumber(totalForks);
  statsSummary.hidden = false;

  const langCounts = new Map();
  repos.forEach((repo) => {
    if (repo.language) {
      langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1);
    }
  });

  languageBar.textContent = "";
  languageLegend.textContent = "";

  const totalTyped = Array.from(langCounts.values()).reduce((sum, n) => sum + n, 0);
  if (totalTyped === 0) {
    languageSection.hidden = true;
    return;
  }

  const sorted = Array.from(langCounts.entries()).sort((a, b) => b[1] - a[1]);
  const topEntries = sorted.slice(0, 5);
  const otherCount = sorted.slice(5).reduce((sum, [, count]) => sum + count, 0);
  if (otherCount > 0) {
    topEntries.push(["Other", otherCount]);
  }

  topEntries.forEach(([lang, count], index) => {
    const pct = (count / totalTyped) * 100;
    const color = getLanguageColor(lang, index);

    const segment = document.createElement("div");
    segment.className = "language-segment";
    segment.style.width = `${pct.toFixed(2)}%`;
    segment.style.backgroundColor = color;
    segment.title = `${lang}: ${count} (${pct.toFixed(1)}%)`;
    languageBar.appendChild(segment);

    const pill = document.createElement("span");
    pill.className = "language-pill";
    const dot = document.createElement("span");
    dot.className = "language-dot";
    dot.style.backgroundColor = color;
    pill.appendChild(dot);
    pill.appendChild(document.createTextNode(`${lang}: ${count} (${pct.toFixed(0)}%)`));
    languageLegend.appendChild(pill);
  });

  languageSection.hidden = false;
}

function populateLanguageFilter(repos) {
  const counts = new Map();
  let hasUnspecified = false;

  repos.forEach((repo) => {
    if (repo.language) {
      counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    } else {
      hasUnspecified = true;
    }
  });

  languageFilter.textContent = "";
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All Languages";
  languageFilter.appendChild(allOption);

  Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .forEach(([lang, count]) => {
      const option = document.createElement("option");
      option.value = lang;
      option.textContent = `${lang} (${count})`;
      languageFilter.appendChild(option);
    });

  if (hasUnspecified) {
    const noneOption = document.createElement("option");
    noneOption.value = "__none__";
    noneOption.textContent = "Unspecified";
    languageFilter.appendChild(noneOption);
  }
}

function createRepoCard(repo) {
  const card = document.createElement("div");
  card.className = "repo";

  const header = document.createElement("div");
  header.className = "repo-header";

  const title = document.createElement("strong");
  title.className = "repo-title";
  const link = document.createElement("a");
  const safeRepoUrl = toSafeHttpUrl(repo.html_url);
  if (safeRepoUrl) {
    link.href = safeRepoUrl;
  }
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = repo.name || "Unnamed repository";
  title.appendChild(link);
  header.appendChild(title);

  if (repo.fork) {
    const forkBadge = document.createElement("span");
    forkBadge.className = "repo-badge";
    forkBadge.textContent = "Fork";
    header.appendChild(forkBadge);
  }
  if (repo.archived) {
    const archivedBadge = document.createElement("span");
    archivedBadge.className = "repo-badge";
    archivedBadge.textContent = "Archived";
    header.appendChild(archivedBadge);
  }
  card.appendChild(header);

  const desc = document.createElement("p");
  desc.className = "repo-desc";
  desc.textContent = repo.description || "No description";
  card.appendChild(desc);

  const meta = document.createElement("div");
  meta.className = "repo-meta";

  const langSpan = document.createElement("span");
  langSpan.textContent = `Language: ${repo.language || "Unspecified"}`;
  meta.appendChild(langSpan);

  const starsSpan = document.createElement("span");
  starsSpan.textContent = `Stars: ${formatNumber(repo.stargazers_count ?? 0)}`;
  meta.appendChild(starsSpan);

  const forksSpan = document.createElement("span");
  forksSpan.textContent = `Forks: ${formatNumber(repo.forks_count ?? 0)}`;
  meta.appendChild(forksSpan);

  if (repo.license && repo.license.spdx_id && repo.license.spdx_id !== "NOASSERTION") {
    const licenseSpan = document.createElement("span");
    licenseSpan.textContent = `License: ${repo.license.spdx_id}`;
    meta.appendChild(licenseSpan);
  }

  if (repo.updated_at) {
    const updatedSpan = document.createElement("span");
    updatedSpan.textContent = `Updated: ${formatDate(repo.updated_at)}`;
    meta.appendChild(updatedSpan);
  }

  const safeHomepage = toSafeHttpUrl(repo.homepage, true);
  if (safeHomepage) {
    const homeLink = document.createElement("a");
    homeLink.href = safeHomepage;
    homeLink.target = "_blank";
    homeLink.rel = "noopener noreferrer";
    homeLink.textContent = "Homepage";
    meta.appendChild(homeLink);
  }

  card.appendChild(meta);
  return card;
}

function getFilteredAndSortedRepos() {
  const query = repoFilterInput.value.trim().toLowerCase();
  const selectedLang = languageFilter.value;
  const sortBy = repoSort.value;

  const filtered = state.repos.filter((repo) => {
    const matchesLang =
      selectedLang === "all"
        ? true
        : selectedLang === "__none__"
          ? !repo.language
          : repo.language === selectedLang;

    if (!matchesLang) {
      return false;
    }

    if (!query) {
      return true;
    }

    const name = (repo.name || "").toLowerCase();
    const desc = (repo.description || "").toLowerCase();
    const lang = (repo.language || "").toLowerCase();
    return name.includes(query) || desc.includes(query) || lang.includes(query);
  });

  filtered.sort((a, b) => {
    if (sortBy === "stars") {
      return (b.stargazers_count || 0) - (a.stargazers_count || 0);
    }
    if (sortBy === "forks") {
      return (b.forks_count || 0) - (a.forks_count || 0);
    }
    if (sortBy === "name") {
      return (a.name || "").localeCompare(b.name || "");
    }
    return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
  });

  return filtered;
}

function renderFilteredRepos() {
  reposDiv.textContent = "";
  const heading = document.createElement("h3");
  heading.textContent = "Repositories";
  reposDiv.appendChild(heading);

  if (state.repos.length === 0) {
    repoCountBadge.textContent = "0 repositories";
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent = "No public repositories found.";
    reposDiv.appendChild(emptyMsg);
    return;
  }

  const visibleRepos = getFilteredAndSortedRepos();
  const totalSuffix =
    state.totalPublicRepos > state.repos.length
      ? ` (${formatNumber(state.totalPublicRepos)} total on GitHub)`
      : "";
  repoCountBadge.textContent = `Showing ${visibleRepos.length} of ${state.repos.length}${totalSuffix}`;

  if (visibleRepos.length === 0) {
    const noMatchMsg = document.createElement("p");
    noMatchMsg.textContent = "No repositories match your filter.";
    reposDiv.appendChild(noMatchMsg);
    return;
  }

  visibleRepos.forEach((repo) => {
    reposDiv.appendChild(createRepoCard(repo));
  });
}

async function loadOrganizations(username) {
  const requestId = state.activeRequestId;
  orgsDiv.textContent = "Loading organizations...";
  try {
    const orgs = await fetchGitHubJson(
      `https://api.github.com/users/${encodeURIComponent(username)}/orgs`
    );
    if (requestId !== state.activeRequestId || state.currentUsername !== username) {
      return;
    }
    state.orgsCache = Array.isArray(orgs) ? orgs : [];
    renderOrganizations(state.orgsCache);
  } catch (error) {
    if (requestId !== state.activeRequestId || state.currentUsername !== username) {
      return;
    }
    orgsDiv.textContent = "";
    const errEl = document.createElement("p");
    errEl.className = "status-banner error";
    errEl.textContent = error.message || "Failed to load organizations.";
    orgsDiv.appendChild(errEl);
  }
}

function renderOrganizations(orgs) {
  orgsDiv.textContent = "";
  const heading = document.createElement("h3");
  heading.textContent = "Organizations";
  orgsDiv.appendChild(heading);

  if (orgs.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No public organizations found.";
    orgsDiv.appendChild(empty);
    return;
  }

  orgs.forEach((org) => {
    const card = document.createElement("div");
    card.className = "org-card";

    const safeAvatar = toSafeHttpUrl(org.avatar_url);
    if (safeAvatar) {
      const img = document.createElement("img");
      img.className = "org-avatar";
      img.src = safeAvatar;
      img.alt = `${org.login || "Organization"} avatar`;
      card.appendChild(img);
    }

    const details = document.createElement("div");
    const link = document.createElement("a");
    link.href = `https://github.com/${encodeURIComponent(org.login || "")}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = org.login || "Organization";
    const title = document.createElement("strong");
    title.appendChild(link);
    details.appendChild(title);

    if (org.description) {
      const desc = document.createElement("div");
      desc.className = "repo-desc";
      desc.textContent = org.description;
      details.appendChild(desc);
    }
    card.appendChild(details);
    orgsDiv.appendChild(card);
  });
}

function describeEvent(event) {
  const repoName = event.repo?.name || "a repository";
  switch (event.type) {
    case "PushEvent": {
      const count = event.payload?.size || event.payload?.commits?.length || 1;
      return `Pushed ${count} commit${count === 1 ? "" : "s"} to ${repoName}`;
    }
    case "CreateEvent":
      return `Created ${event.payload?.ref_type || "resource"} in ${repoName}`;
    case "WatchEvent":
      return `Starred ${repoName}`;
    case "ForkEvent":
      return `Forked ${repoName}`;
    case "IssuesEvent":
      return `${event.payload?.action || "Updated"} an issue in ${repoName}`;
    case "PullRequestEvent":
      return `${event.payload?.action || "Updated"} a pull request in ${repoName}`;
    case "ReleaseEvent":
      return `${event.payload?.action || "Published"} a release in ${repoName}`;
    case "DeleteEvent":
      return `Deleted ${event.payload?.ref_type || "resource"} in ${repoName}`;
    default:
      return `${(event.type || "Activity").replace(/Event$/, "")} in ${repoName}`;
  }
}

async function loadRecentActivity(username) {
  const requestId = state.activeRequestId;
  activityDiv.textContent = "Loading recent activity...";
  try {
    const events = await fetchGitHubJson(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=15`
    );
    if (requestId !== state.activeRequestId || state.currentUsername !== username) {
      return;
    }
    state.activityCache = Array.isArray(events) ? events : [];
    renderRecentActivity(state.activityCache);
  } catch (error) {
    if (requestId !== state.activeRequestId || state.currentUsername !== username) {
      return;
    }
    activityDiv.textContent = "";
    const errEl = document.createElement("p");
    errEl.className = "status-banner error";
    errEl.textContent = error.message || "Failed to load recent activity.";
    activityDiv.appendChild(errEl);
  }
}

function renderRecentActivity(events) {
  activityDiv.textContent = "";
  const heading = document.createElement("h3");
  heading.textContent = "Recent Public Activity";
  activityDiv.appendChild(heading);

  if (events.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No recent public activity found.";
    activityDiv.appendChild(empty);
    return;
  }

  events.forEach((event) => {
    const card = document.createElement("div");
    card.className = "activity-card";

    const summary = document.createElement("div");
    summary.textContent = describeEvent(event);
    card.appendChild(summary);

    const meta = document.createElement("div");
    meta.className = "activity-meta";
    meta.textContent = formatDate(event.created_at);
    if (event.repo?.name) {
      const encodedRepoPath = event.repo.name
        .split("/")
        .map((part) => encodeURIComponent(part))
        .join("/");
      const safeActivityRepoUrl = toSafeHttpUrl(`https://github.com/${encodedRepoPath}`);
      if (safeActivityRepoUrl) {
        meta.appendChild(document.createTextNode(" • "));
        const repoLink = document.createElement("a");
        repoLink.href = safeActivityRepoUrl;
        repoLink.target = "_blank";
        repoLink.rel = "noopener noreferrer";
        repoLink.textContent = event.repo.name;
        meta.appendChild(repoLink);
      }
    }

    card.appendChild(meta);
    activityDiv.appendChild(card);
  });
}

async function fetchData(username) {
  const trimmed = username.trim();
  if (!trimmed) {
    return;
  }

  if (state.abortController) {
    state.abortController.abort();
  }
  const controller = new AbortController();
  state.abortController = controller;
  const requestId = ++state.activeRequestId;

  state.currentUsername = "";
  state.totalPublicRepos = 0;
  state.repos = [];
  state.orgsCache = null;
  state.activityCache = null;

  searchBtn.disabled = true;
  searchBtn.textContent = "Loading...";
  showStatus(`Fetching profile for "${trimmed}"...`, "info");
  resetProfileFields("Loading...", "Loading profile...");
  reposDiv.textContent = "Loading......";

  try {
    const encodedUsername = encodeURIComponent(trimmed);
    const userData = await fetchGitHubJson(
      `https://api.github.com/users/${encodedUsername}`,
      controller.signal
    );

    const reposData = await fetchGitHubJson(
      `https://api.github.com/users/${encodedUsername}/repos?per_page=100&sort=updated`,
      controller.signal
    );

    if (requestId !== state.activeRequestId) {
      return;
    }
    if (!Array.isArray(reposData)) {
      throw new Error("Unexpected repositories response");
    }

    state.currentUsername = userData.login || trimmed;
    state.totalPublicRepos = userData.public_repos ?? reposData.length;
    state.repos = reposData;

    renderProfile(userData);
    renderStatsAndLanguages(reposData);
    populateLanguageFilter(reposData);

    profileTabs.hidden = false;
    repoControls.hidden = reposData.length === 0;
    switchTab("repos");
    renderFilteredRepos();

    saveToHistory(state.currentUsername);
    syncQueryParam(state.currentUsername);
    showStatus("");
  } catch (error) {
    if (error.name === "AbortError" || requestId !== state.activeRequestId) {
      return;
    }

    const message = error.message || "Something went wrong";
    showStatus(message, "error");
    reposDiv.textContent = "";

    const fallbackText =
      error.status === 404 || message === "User not found......"
        ? "User not found"
        : "Unavailable";
    resetProfileFields(fallbackText, fallbackText);
  } finally {
    if (requestId === state.activeRequestId) {
      searchBtn.disabled = false;
      searchBtn.textContent = "Search";
      state.abortController = null;
    }
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (username) {
    fetchData(username);
  }
});

clearBtn.addEventListener("click", clearAll);

themeToggleBtn.addEventListener("click", () => {
  const isDark = document.documentElement.dataset.theme === "dark";
  const nextTheme = isDark ? "light" : "dark";
  applyTheme(nextTheme);
  writeStorage(STORAGE_KEYS.theme, nextTheme);
});

clearHistoryBtn.addEventListener("click", () => {
  writeStorage(STORAGE_KEYS.history, []);
  renderHistory();
});

copyUsernameBtn.addEventListener("click", async () => {
  if (!state.currentUsername) {
    return;
  }
  try {
    await navigator.clipboard.writeText(state.currentUsername);
    copyUsernameBtn.textContent = "Copied!";
    if (state.copyResetTimer) {
      clearTimeout(state.copyResetTimer);
    }
    state.copyResetTimer = setTimeout(() => {
      copyUsernameBtn.textContent = "Copy Username";
    }, 1500);
  } catch {
    showStatus("Clipboard copy is unavailable in this browser context.", "error");
  }
});

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    switchTab(btn.dataset.tab);
  });
});

repoFilterInput.addEventListener("input", renderFilteredRepos);
languageFilter.addEventListener("change", renderFilteredRepos);
repoSort.addEventListener("change", renderFilteredRepos);

initTheme();
renderHistory();

const initialUser = new URLSearchParams(window.location.search).get("user");
if (initialUser && initialUser.trim()) {
  usernameInput.value = initialUser.trim();
  fetchData(initialUser.trim());
} else {
  resetProfileFields("", "Search a GitHub profile");
}

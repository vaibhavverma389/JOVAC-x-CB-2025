import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import SearchBar from "./components/SearchBar.jsx";
import BookmarksBar from "./components/BookmarksBar.jsx";
import ProfileCard from "./components/ProfileCard.jsx";
import StatsSummary from "./components/StatsSummary.jsx";
import RepoControls from "./components/RepoControls.jsx";
import RepoList from "./components/RepoList.jsx";
import OrgList from "./components/OrgList.jsx";
import ActivityList from "./components/ActivityList.jsx";
import {
  fetchUserAndRepos,
  fetchUserEvents,
  fetchUserOrgs,
} from "./utils/githubApi.js";
import { toSafeHttpUrl } from "./utils/formatters.js";
import {
  MAX_HISTORY_ITEMS,
  STORAGE_KEYS,
  readStorage,
  writeStorage,
} from "./utils/storage.js";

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
    // Ignore URL update errors in restricted contexts
  }
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.theme, "light");
    return saved === "dark" ? "dark" : "light";
  });

  const [history, setHistory] = useState(() => {
    const items = readStorage(STORAGE_KEYS.history, []);
    return Array.isArray(items)
      ? items.filter((item) => typeof item === "string" && item.trim() !== "")
      : [];
  });

  const [bookmarks, setBookmarks] = useState(() => {
    const items = readStorage(STORAGE_KEYS.bookmarks, []);
    return Array.isArray(items)
      ? items.filter((item) => item && typeof item.login === "string")
      : [];
  });

  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ message: "", type: "info" });

  const [userData, setUserData] = useState(null);
  const [repos, setRepos] = useState(null);
  const [apiMeta, setApiMeta] = useState(null);
  const [errorState, setErrorState] = useState("");

  const [activeTab, setActiveTab] = useState("repos");
  const [filterText, setFilterText] = useState("");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updated");

  const [orgsState, setOrgsState] = useState({ data: null, loading: false, error: "" });
  const [activityState, setActivityState] = useState({
    data: null,
    loading: false,
    error: "",
  });

  const [copied, setCopied] = useState(false);

  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const requestIdRef = useRef(0);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const saveToHistory = useCallback((username) => {
    const normalized = username.trim();
    if (!normalized) return;
    setHistory((prev) => {
      const filtered = prev.filter(
        (entry) => entry.toLowerCase() !== normalized.toLowerCase()
      );
      const next = [normalized, ...filtered].slice(0, MAX_HISTORY_ITEMS);
      writeStorage(STORAGE_KEYS.history, next);
      return next;
    });
  }, []);

  const fetchProfile = useCallback(
    async (rawUsername) => {
      const trimmed = rawUsername.trim();
      if (!trimmed) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      const requestId = ++requestIdRef.current;

      setInputValue(trimmed);
      setLoading(true);
      setStatus({ message: "", type: "info" });
      setErrorState("");
      setUserData(null);
      setRepos(null);
      setApiMeta(null);
      setActiveTab("repos");
      setFilterText("");
      setLanguageFilter("all");
      setSortBy("updated");
      setOrgsState({ data: null, loading: false, error: "" });
      setActivityState({ data: null, loading: false, error: "" });
      setCopied(false);

      try {
        const data = await fetchUserAndRepos(trimmed, { signal: controller.signal });

        if (requestId !== requestIdRef.current) {
          return;
        }

        const resolvedLogin = data.user?.login || trimmed;
        setUserData(data.user);
        setRepos(Array.isArray(data.repos) ? data.repos : []);
        setApiMeta(data.meta || null);
        setErrorState("");
        setStatus({ message: "", type: "info" });

        saveToHistory(resolvedLogin);
        syncQueryParam(resolvedLogin);
      } catch (err) {
        if (err.name === "AbortError" || requestId !== requestIdRef.current) {
          return;
        }
        const message = err.message || "Something went wrong";
        const label =
          err.status === 404 || message === "User not found......"
            ? "User not found"
            : "Profile unavailable";
        setUserData(null);
        setRepos(null);
        setApiMeta(null);
        setErrorState(label);
        setStatus({
          message: err.status === 404 ? `No GitHub user found matching "${trimmed}".` : message,
          type: "error",
        });
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    [saveToHistory]
  );

  useEffect(() => {
    const initialUser = new URLSearchParams(window.location.search).get("user");
    if (initialUser && initialUser.trim()) {
      fetchProfile(initialUser.trim());
    }
  }, [fetchProfile]);

  const handleClear = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    requestIdRef.current += 1;
    setLoading(false);
    setInputValue("");
    setStatus({ message: "", type: "info" });
    setErrorState("");
    setUserData(null);
    setRepos(null);
    setApiMeta(null);
    setActiveTab("repos");
    setFilterText("");
    setLanguageFilter("all");
    setSortBy("updated");
    setOrgsState({ data: null, loading: false, error: "" });
    setActivityState({ data: null, loading: false, error: "" });
    syncQueryParam("");
    inputRef.current?.focus();
  };

  const handleTabChange = async (tabName) => {
    setActiveTab(tabName);
    const login = userData?.login;
    if (!login) return;

    const currentRequestId = requestIdRef.current;

    if (tabName === "orgs" && orgsState.data === null && !orgsState.loading) {
      setOrgsState({ data: null, loading: true, error: "" });
      try {
        const res = await fetchUserOrgs(login);
        if (currentRequestId !== requestIdRef.current) return;
        setOrgsState({ data: res.orgs || [], loading: false, error: "" });
        if (res.meta) setApiMeta(res.meta);
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        setOrgsState({
          data: null,
          loading: false,
          error: err.message || "Failed to load organizations.",
        });
      }
    }

    if (tabName === "activity" && activityState.data === null && !activityState.loading) {
      setActivityState({ data: null, loading: true, error: "" });
      try {
        const res = await fetchUserEvents(login);
        if (currentRequestId !== requestIdRef.current) return;
        setActivityState({ data: res.events || [], loading: false, error: "" });
        if (res.meta) setApiMeta(res.meta);
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        setActivityState({
          data: null,
          loading: false,
          error: err.message || "Failed to load recent activity.",
        });
      }
    }
  };

  const handleCopyUsername = async () => {
    if (!userData?.login) return;
    try {
      await navigator.clipboard.writeText(userData.login);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      setStatus({
        message: "Clipboard copy is unavailable in this browser context.",
        type: "error",
      });
    }
  };

  const isBookmarked = useMemo(() => {
    if (!userData?.login) return false;
    return bookmarks.some(
      (b) => b.login.toLowerCase() === userData.login.toLowerCase()
    );
  }, [bookmarks, userData]);

  const handleToggleBookmark = () => {
    if (!userData?.login) return;
    setBookmarks((prev) => {
      const loginLower = userData.login.toLowerCase();
      const exists = prev.some((b) => b.login.toLowerCase() === loginLower);
      const next = exists
        ? prev.filter((b) => b.login.toLowerCase() !== loginLower)
        : [
            {
              login: userData.login,
              name: userData.name || "",
              avatar_url: toSafeHttpUrl(userData.avatar_url) || "",
            },
            ...prev,
          ];
      writeStorage(STORAGE_KEYS.bookmarks, next);
      return next;
    });
  };

  const handleRemoveBookmark = (login) => {
    setBookmarks((prev) => {
      const next = prev.filter(
        (b) => b.login.toLowerCase() !== login.toLowerCase()
      );
      writeStorage(STORAGE_KEYS.bookmarks, next);
      return next;
    });
  };

  const visibleRepos = useMemo(() => {
    if (!repos) return [];
    const query = filterText.trim().toLowerCase();

    const filtered = repos.filter((repo) => {
      const matchesLang =
        languageFilter === "all"
          ? true
          : languageFilter === "__none__"
            ? !repo.language
            : repo.language === languageFilter;

      if (!matchesLang) return false;
      if (!query) return true;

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
      return (
        new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime()
      );
    });

    return filtered;
  }, [repos, filterText, languageFilter, sortBy]);

  return (
    <div className="page-shell">
      <main className="app-container">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          apiMeta={apiMeta}
        />

        <SearchBar
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={(e) => {
            e.preventDefault();
            if (inputValue.trim()) {
              fetchProfile(inputValue);
            }
          }}
          onClear={handleClear}
          loading={loading}
          history={history}
          onSelectUser={(username) => fetchProfile(username)}
          onClearHistory={() => {
            writeStorage(STORAGE_KEYS.history, []);
            setHistory([]);
          }}
          inputRef={inputRef}
        />

        <BookmarksBar
          bookmarks={bookmarks}
          onSelectUser={(username) => fetchProfile(username)}
          onRemoveBookmark={handleRemoveBookmark}
        />

        {status.message && (
          <div
            id="statusBanner"
            className={`status-banner ${status.type}`}
            role="status"
            aria-live="polite"
          >
            {status.message}
          </div>
        )}

        <ProfileCard
          userData={userData}
          loading={loading}
          errorState={errorState}
          copied={copied}
          onCopyUsername={handleCopyUsername}
          isBookmarked={isBookmarked}
          onToggleBookmark={handleToggleBookmark}
        />

        <StatsSummary repos={repos} />

        {userData && (
          <section className="explorer-section">
            <div id="profileTabs" className="tabs" role="tablist">
              <button
                type="button"
                className={activeTab === "repos" ? "tab-btn active" : "tab-btn"}
                role="tab"
                aria-selected={activeTab === "repos"}
                onClick={() => handleTabChange("repos")}
              >
                Repositories
                {repos ? <span className="tab-count">{repos.length}</span> : null}
              </button>
              <button
                type="button"
                className={activeTab === "orgs" ? "tab-btn active" : "tab-btn"}
                role="tab"
                aria-selected={activeTab === "orgs"}
                onClick={() => handleTabChange("orgs")}
              >
                Organizations
                {orgsState.data ? (
                  <span className="tab-count">{orgsState.data.length}</span>
                ) : null}
              </button>
              <button
                type="button"
                className={activeTab === "activity" ? "tab-btn active" : "tab-btn"}
                role="tab"
                aria-selected={activeTab === "activity"}
                onClick={() => handleTabChange("activity")}
              >
                Recent Activity
              </button>
            </div>

            {activeTab === "repos" && (
              <div id="reposPanel" className="tab-panel">
                <RepoControls
                  repos={repos}
                  visibleCount={visibleRepos.length}
                  totalPublicRepos={userData.public_repos ?? repos?.length ?? 0}
                  filterText={filterText}
                  onFilterTextChange={setFilterText}
                  languageFilter={languageFilter}
                  onLanguageFilterChange={setLanguageFilter}
                  sortBy={sortBy}
                  onSortByChange={setSortBy}
                />
                <RepoList
                  repos={visibleRepos}
                  totalLoadedRepos={repos ? repos.length : 0}
                />
              </div>
            )}

            {activeTab === "orgs" && (
              <div id="orgsPanel" className="tab-panel">
                <OrgList
                  orgs={orgsState.data}
                  loading={orgsState.loading}
                  error={orgsState.error}
                />
              </div>
            )}

            {activeTab === "activity" && (
              <div id="activityPanel" className="tab-panel">
                <ActivityList
                  events={activityState.data}
                  loading={activityState.loading}
                  error={activityState.error}
                />
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="app-footer">
        Thank you for visiting! — Vaibhav Verma
      </footer>
    </div>
  );
}

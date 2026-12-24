const CACHE_TTL_MS = 5 * 60 * 1000;
const sessionCache = new Map();

function getCached(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(cache, key, value) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function parseRateLimit(headers) {
  if (!headers || typeof headers.get !== "function") {
    return null;
  }
  const limit = headers.get("x-ratelimit-limit");
  const remaining = headers.get("x-ratelimit-remaining");
  const reset = headers.get("x-ratelimit-reset");
  if (limit === null && remaining === null && reset === null) {
    return null;
  }
  return {
    limit: limit !== null ? Number(limit) : null,
    remaining: remaining !== null ? Number(remaining) : null,
    resetAt: reset !== null ? Number(reset) * 1000 : null,
  };
}

async function fetchGitHubJson(url, { signal, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, {
    signal,
    headers: { Accept: "application/vnd.github+json" },
  });
  const rateLimit = parseRateLimit(res.headers);

  if (!res.ok) {
    if (res.status === 404) {
      const err = new Error("User not found......");
      err.status = 404;
      throw err;
    }
    if (
      res.status === 429 ||
      (res.status === 403 && rateLimit?.remaining === 0)
    ) {
      const resetTime = rateLimit?.resetAt
        ? new Date(rateLimit.resetAt).toLocaleTimeString()
        : "later";
      const err = new Error(
        `GitHub API rate limit reached. Please try again after ${resetTime}.`
      );
      err.status = 429;
      throw err;
    }
    const err = new Error(`Failed to fetch GitHub data (HTTP ${res.status})`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  return { data, rateLimit };
}

export function clearSessionCache() {
  sessionCache.clear();
}

export async function fetchUserAndRepos(
  username,
  { signal, fetchImpl = fetch, cache = sessionCache } = {}
) {
  const normalized = username.trim();
  const key = `profile:${normalized.toLowerCase()}`;
  const cached = getCached(cache, key);
  if (cached) {
    return { ...cached, meta: { cached: true, rateLimit: cached.rateLimit } };
  }

  const encoded = encodeURIComponent(normalized);
  const userResult = await fetchGitHubJson(
    `https://api.github.com/users/${encoded}`,
    { signal, fetchImpl }
  );
  const reposResult = await fetchGitHubJson(
    `https://api.github.com/users/${encoded}/repos?per_page=100&sort=updated`,
    { signal, fetchImpl }
  );

  if (!Array.isArray(reposResult.data)) {
    throw new Error("Unexpected repositories response");
  }

  const rateLimit = reposResult.rateLimit || userResult.rateLimit;
  const payload = {
    user: userResult.data,
    repos: reposResult.data,
    rateLimit,
  };
  setCached(cache, key, payload);
  return { ...payload, meta: { cached: false, rateLimit } };
}

export async function fetchUserOrgs(
  username,
  { signal, fetchImpl = fetch, cache = sessionCache } = {}
) {
  const normalized = username.trim();
  const key = `orgs:${normalized.toLowerCase()}`;
  const cached = getCached(cache, key);
  if (cached) {
    return { orgs: cached.orgs, meta: { cached: true, rateLimit: cached.rateLimit } };
  }

  const encoded = encodeURIComponent(normalized);
  const result = await fetchGitHubJson(
    `https://api.github.com/users/${encoded}/orgs`,
    { signal, fetchImpl }
  );
  const orgs = Array.isArray(result.data) ? result.data : [];
  setCached(cache, key, { orgs, rateLimit: result.rateLimit });
  return { orgs, meta: { cached: false, rateLimit: result.rateLimit } };
}

export async function fetchUserEvents(
  username,
  { signal, fetchImpl = fetch, cache = sessionCache } = {}
) {
  const normalized = username.trim();
  const key = `events:${normalized.toLowerCase()}`;
  const cached = getCached(cache, key);
  if (cached) {
    return { events: cached.events, meta: { cached: true, rateLimit: cached.rateLimit } };
  }

  const encoded = encodeURIComponent(normalized);
  const result = await fetchGitHubJson(
    `https://api.github.com/users/${encoded}/events/public?per_page=15`,
    { signal, fetchImpl }
  );
  const events = Array.isArray(result.data) ? result.data : [];
  setCached(cache, key, { events, rateLimit: result.rateLimit });
  return { events, meta: { cached: false, rateLimit: result.rateLimit } };
}

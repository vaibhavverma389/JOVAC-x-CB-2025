export const LANGUAGE_COLORS = {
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

export const FALLBACK_PALETTE = [
  "#2f81f7",
  "#2ea043",
  "#d29922",
  "#a371f7",
  "#db61a2",
  "#39c5cf",
];

export function getLanguageColor(language, index = 0) {
  if (LANGUAGE_COLORS[language]) {
    return LANGUAGE_COLORS[language];
  }
  return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

export function toSafeHttpUrl(rawUrl, allowBareDomain = false) {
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

export function formatNumber(num) {
  return typeof num === "number" ? num.toLocaleString() : "0";
}

export function formatDate(dateString, fallback = "N/A") {
  if (!dateString) {
    return fallback;
  }
  const parsed = new Date(dateString);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toLocaleDateString();
}

export function describeEvent(event) {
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

export function computeLanguageStats(repos) {
  const counts = new Map();
  repos.forEach((repo) => {
    if (repo.language) {
      counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    }
  });

  const totalTyped = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  if (totalTyped === 0) {
    return [];
  }

  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const topEntries = sorted.slice(0, 5);
  const otherCount = sorted.slice(5).reduce((sum, [, count]) => sum + count, 0);
  if (otherCount > 0) {
    topEntries.push(["Other", otherCount]);
  }

  return topEntries.map(([language, count], index) => ({
    language,
    count,
    percentage: (count / totalTyped) * 100,
    color: getLanguageColor(language, index),
  }));
}

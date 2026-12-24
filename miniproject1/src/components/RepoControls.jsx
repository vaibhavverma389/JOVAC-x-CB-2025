import { formatNumber } from "../utils/formatters.js";

export default function RepoControls({
  repos,
  visibleCount,
  totalPublicRepos,
  filterText,
  onFilterTextChange,
  languageFilter,
  onLanguageFilterChange,
  sortBy,
  onSortByChange,
}) {
  if (!repos || repos.length === 0) {
    return null;
  }

  const langCounts = new Map();
  let hasUnspecified = false;
  repos.forEach((repo) => {
    if (repo.language) {
      langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1);
    } else {
      hasUnspecified = true;
    }
  });

  const sortedLanguages = Array.from(langCounts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );

  const totalSuffix =
    totalPublicRepos > repos.length
      ? ` (${formatNumber(totalPublicRepos)} total)`
      : "";

  return (
    <div id="repoControls" className="repo-controls">
      <input
        type="search"
        id="repoFilterInput"
        value={filterText}
        onChange={(e) => onFilterTextChange(e.target.value)}
        placeholder="Filter repositories..."
        aria-label="Filter repositories"
      />
      <select
        id="languageFilter"
        value={languageFilter}
        onChange={(e) => onLanguageFilterChange(e.target.value)}
        aria-label="Filter by language"
      >
        <option value="all">All Languages</option>
        {sortedLanguages.map(([lang, count]) => (
          <option key={lang} value={lang}>
            {lang} ({count})
          </option>
        ))}
        {hasUnspecified && <option value="__none__">Unspecified</option>}
      </select>
      <select
        id="repoSort"
        value={sortBy}
        onChange={(e) => onSortByChange(e.target.value)}
        aria-label="Sort repositories"
      >
        <option value="updated">Recently Updated</option>
        <option value="stars">Most Stars</option>
        <option value="forks">Most Forks</option>
        <option value="name">Name (A–Z)</option>
      </select>
      <span id="repoCountBadge" className="repo-count-badge">
        {visibleCount} / {repos.length}
        {totalSuffix}
      </span>
    </div>
  );
}

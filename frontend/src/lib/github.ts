/** The Monize Aus repository: where help, "report an issue" and discussions links point. */
export const GITHUB_REPO_URL = "https://github.com/zBeagles/monize-AUD-PC";

/**
 * The upstream Monize repository. Release notes and changelog entries cite
 * upstream issue and pull-request numbers, which only resolve there.
 */
export const UPSTREAM_REPO_URL = "https://github.com/kenlasko/monize";

/**
 * Canonical URL for an upstream issue or pull-request number. GitHub redirects
 * `/issues/<n>` to the pull request when the number is a PR, so one shape
 * covers both -- release notes reference them interchangeably.
 */
export function githubIssueUrl(number: number | string): string {
  return `${UPSTREAM_REPO_URL}/issues/${number}`;
}

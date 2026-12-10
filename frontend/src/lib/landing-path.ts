/**
 * Where a person lands when they open the app or finish signing in with
 * nowhere else to go: the Home page. Written once so the root redirect, every
 * sign-in path and the first-run steps cannot disagree about it. A stashed
 * `returnTo` still wins, and the dashboard stays one click away in the menu.
 */
export const DEFAULT_LANDING_PATH = '/home';

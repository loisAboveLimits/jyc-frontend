/**
 * Drupal backend connection.
 * Set DRUPAL_BASE_URL in .env.local, e.g. http://localhost/jyc/new/backend
 */
export const DRUPAL_BASE_URL = (
  process.env.DRUPAL_BASE_URL ?? "http://localhost/jyc/new/backend"
).replace(/\/+$/, "");

/**
 * Drupal's own origin (scheme + host), e.g. http://13.62.245.228.
 * Drupal answers with absolute file URLs on this origin. Those can't be loaded
 * by the browser on the HTTPS site (Mixed Content, and an IP can't be upgraded
 * to HTTPS), so drupalFetch strips the origin and the browser asks this site
 * for /sites/... instead; next.config.ts proxies /sites/* to Drupal.
 */
export const DRUPAL_ORIGIN = new URL(DRUPAL_BASE_URL).origin;

/** Every spelling of the Drupal origin that can appear in a JSON body ("/" may be escaped as "\/"). */
const ORIGIN_PATTERN = new RegExp(
  [DRUPAL_ORIGIN, DRUPAL_ORIGIN.replace(/\//g, "\\/")]
    .map((origin) => origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|"),
  "g",
);

/** How long to wait for Drupal before giving up (so a slow or missing backend can't stall the build). */
const TIMEOUT_MS = 5000;

/** GET a JSON endpoint from Drupal. Throws if Drupal can't be reached, is too slow or answers with an error. */
export async function drupalFetch<T>(path: string): Promise<T> {
  const url = `${DRUPAL_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Drupal request failed: ${res.status} ${res.statusText} (${url})`);
  }
  // Turn absolute Drupal URLs into same-origin paths (see DRUPAL_ORIGIN).
  const body = (await res.text()).replace(ORIGIN_PATTERN, "");
  return JSON.parse(body) as T;
}

import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";
import type { Locale } from "./i18n";

/** One "Testimonies" node from Drupal: GET /api/testimonies?lang=xx */
export type DrupalTestimony = {
  nid: number;
  langcode: string;
  /** The reviewer (node title). */
  name: string;
  /** The review's headline (summary of field_content). */
  title: string;
  /** The review (field_content, plain text). */
  text: string;
  /** field_ratings, 1–5 */
  rating: number;
};

/**
 * Published testimonies from Drupal, oldest first ("authored on"), in the
 * requested language; [] if there are none or Drupal can't be reached.
 * `limit` = at most that many (0 = all). Never throws, so a missing Drupal
 * can't fail the build. Cached for an hour; failures only for about a minute.
 */
export async function getTestimonies(lang: Locale, limit = 0): Promise<DrupalTestimony[]> {
  "use cache";
  cacheTag("drupal-testimonies");

  const query = new URLSearchParams({ lang });
  if (limit > 0) query.set("limit", String(limit));

  try {
    const items = await drupalFetch<DrupalTestimony[]>(`/api/testimonies?${query}`);
    cacheLife("hours");
    return Array.isArray(items) ? items : [];
  } catch (error) {
    console.warn(
      `[testimonies] Drupal testimonies (${lang}) unavailable, using the built-in reviews:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return [];
  }
}

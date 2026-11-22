import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";
import type { Locale } from "./i18n";

/** Drupal "faq_taxonomy" term ids of the pages' FAQ lists. */
export const FAQ_TERM_IDS = {
  about: 1,
  marina: 2,
  contact: 3,
} as const;

/** One FAQ from Drupal: GET /api/faq/{tid}?lang=xx */
export type DrupalFaqItem = {
  nid: number;
  langcode: string;
  question: string;
  /** field_content, as HTML (after its text format) */
  answer: string;
  /** field_weigth (lower comes first) */
  weight: number;
};

type DrupalFaqResponse = {
  term: { tid: number; name: string };
  items: DrupalFaqItem[];
};

/**
 * The published FAQs of one FAQ category (taxonomy term), sorted by
 * field_weigth (lowest first), in the requested language. null when the
 * category doesn't exist or Drupal can't be reached. Never throws, so a
 * missing Drupal can't fail the build. Answers are cached for an hour;
 * connection failures only for about a minute.
 */
export async function getFaqs(termId: number, lang: Locale): Promise<DrupalFaqItem[] | null> {
  "use cache";
  cacheTag("drupal-faq", `drupal-faq-${termId}`);

  try {
    const data = await drupalFetch<DrupalFaqResponse>(`/api/faq/${termId}?${new URLSearchParams({ lang })}`);
    cacheLife("hours");
    // The API already sorts by weight; sort again so the order never depends on it.
    return [...(data.items ?? [])].sort((a, b) => a.weight - b.weight);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes(": 404 ")) {
      // Drupal answered: no such FAQ category. A real answer, keep it.
      cacheLife("hours");
      return null;
    }
    console.warn(
      `[faq] Drupal FAQs of term ${termId} (${lang}) unavailable, using the built-in FAQs:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return null;
  }
}

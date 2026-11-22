import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";
import type { Locale } from "./i18n";

export type DrupalGalleryItem =
  | { type: "image"; url: string; alt: string; width: number; height: number }
  | { type: "video"; url: string; mime: string };

/** A "Galleries" node from Drupal: GET /api/gallery/{nid}?lang=xx */
export type DrupalGalleryData = {
  nid: number;
  langcode: string;
  title: string;
  /** field_gallery, in its order */
  items: DrupalGalleryItem[];
};

/**
 * The Drupal "Galleries" node with this id, in the requested language, or
 * null if there is none (or Drupal can't be reached). Never throws, so a
 * missing Drupal can't fail the build. Answers are cached for an hour;
 * connection failures only for about a minute.
 */
export async function getGallery(nodeId: number, lang: Locale): Promise<DrupalGalleryData | null> {
  "use cache";
  cacheTag("drupal-gallery", `drupal-gallery-${nodeId}`);

  try {
    const gallery = await drupalFetch<DrupalGalleryData>(`/api/gallery/${nodeId}?${new URLSearchParams({ lang })}`);
    cacheLife("hours");
    return gallery;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes(": 404 ")) {
      // Drupal answered: no such (published) gallery. A real answer, keep it.
      cacheLife("hours");
      return null;
    }
    console.warn(
      `[gallery] Drupal gallery ${nodeId} (${lang}) unavailable, using the built-in content:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return null;
  }
}

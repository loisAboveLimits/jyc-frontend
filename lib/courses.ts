import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";
import type { Locale } from "./i18n";

/** One "Courses" node from Drupal: GET /api/courses?lang=xx */
export type DrupalCourse = {
  nid: number;
  langcode: string;
  title: string;
  /** field_content, as HTML (after its text format) */
  content: string;
  /** field_content as plain text (for the card) */
  text: string;
  /** field_booking_link */
  bookingLink: string;
  /** field_main_image */
  image: { url: string; alt: string; width: number; height: number } | null;
};

/**
 * Published Academy courses from Drupal, oldest first ("authored on"), in the
 * requested language; [] if there are none or Drupal can't be reached.
 * Never throws, so a missing Drupal can't fail the build. Cached for an hour;
 * failures only for about a minute.
 */
export async function getCourses(lang: Locale): Promise<DrupalCourse[]> {
  "use cache";
  cacheTag("drupal-courses");

  try {
    const courses = await drupalFetch<DrupalCourse[]>(`/api/courses?${new URLSearchParams({ lang })}`);
    cacheLife("hours");
    return Array.isArray(courses) ? courses : [];
  } catch (error) {
    console.warn(
      `[courses] Drupal courses (${lang}) unavailable, using the built-in courses:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return [];
  }
}

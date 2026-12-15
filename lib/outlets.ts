import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";

/**
 * How many published Outlets (Drupal content type "outlets") there are for each
 * term of the Outlets vocabulary, keyed by the term's English name in lower
 * case: { restaurants: 5, cafes: 2, shops: 6 }.
 *
 * Read from Drupal's JSON:API: /jsonapi/node/outlets with the field_type term
 * included. Returns null when Drupal can't be reached, so the page can fall
 * back to its built-in figures. Cached for an hour (tag "drupal-outlets",
 * also cleared by /api/revalidate); failures only for about a minute.
 */
export type OutletCounts = Record<string, number>;

type JsonApiOutlets = {
  data?: { relationships?: { field_type?: { data?: { id?: string } | null } } }[];
  included?: { id: string; attributes?: { name?: string } }[];
};

const PAGE_SIZE = 50;
const MAX_PAGES = 20;

export async function getOutletCounts(): Promise<OutletCounts | null> {
  "use cache";
  cacheTag("drupal-outlets");

  try {
    const counts: OutletCounts = {};
    const termNames = new Map<string, string>();

    for (let page = 0; page < MAX_PAGES; page++) {
      const query = new URLSearchParams({
        "fields[node--outlets]": "field_type",
        "fields[taxonomy_term--outlets]": "name",
        include: "field_type",
        "page[limit]": String(PAGE_SIZE),
        "page[offset]": String(page * PAGE_SIZE),
      });
      const answer = await drupalFetch<JsonApiOutlets>(`/jsonapi/node/outlets?${query}`);

      for (const term of answer.included ?? []) {
        if (term.attributes?.name) termNames.set(term.id, term.attributes.name.trim().toLowerCase());
      }
      const outlets = answer.data ?? [];
      for (const outlet of outlets) {
        const termId = outlet.relationships?.field_type?.data?.id;
        const name = termId ? termNames.get(termId) : undefined;
        if (name) counts[name] = (counts[name] ?? 0) + 1;
      }
      if (outlets.length < PAGE_SIZE) break;
    }

    cacheLife("hours");
    return counts;
  } catch (error) {
    console.warn(
      "[outlets] Drupal outlets unavailable, using the built-in figures:",
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return null;
  }
}

/* ----------------------------------------------------------- outlet lists */

/** One published Outlet, in the requested language. */
export type DrupalOutlet = {
  nid: number;
  title: string;
  location: string;
  weekdays: string;
  weekends: string;
  /** Short text for the card: the Content summary, or the start of the Content. */
  text: string;
  /** field_main_image, as a path on this site (/sites/... is proxied to Drupal). */
  image: { url: string; alt: string } | null;
  /** field_booking_link ("" when not set). */
  booking: string;
  /** Name of its Outlets term in this language, e.g. "The Jeddah EDITION". */
  category: string;
};

type JsonApiText = { value?: string; summary?: string; processed?: string } | string | null | undefined;

type JsonApiOutletList = {
  data?: {
    attributes?: {
      drupal_internal__nid?: number;
      title?: string;
      field_location?: string | null;
      field_weekdays_timing?: JsonApiText;
      field_weekends_timing?: JsonApiText;
      field_content?: JsonApiText;
      field_booking_link?: string | null;
    };
    relationships?: {
      field_main_image?: { data?: { id?: string } | null };
      field_type?: { data?: { id?: string } | null };
    };
  }[];
  included?: {
    type: string;
    id: string;
    attributes?: { uri?: { url?: string }; name?: string };
    relationships?: { field_media_image?: { data?: { id?: string; meta?: { alt?: string } } | null } };
  }[];
};

const plain = (html = "") =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const textOf = (field: JsonApiText) =>
  typeof field === "string" ? field : plain(field?.value ?? field?.processed ?? "");

function shortText(field: JsonApiText, max = 160) {
  if (!field || typeof field === "string") return plain(field ?? "").slice(0, max);
  const summary = plain(field.summary ?? "");
  if (summary) return summary;
  const body = plain(field.processed ?? field.value ?? "");
  return body.length > max ? `${body.slice(0, max).replace(/\s+\S*$/, "")}…` : body;
}

/**
 * Published Outlets of one Outlets term (by its English name, e.g. "Restaurants"),
 * oldest first, in the requested language. null when Drupal can't be reached.
 */
export async function getOutlets(term: string, lang: string): Promise<DrupalOutlet[] | null> {
  "use cache";
  cacheTag("drupal-outlets");

  const prefix = lang === "en" ? "" : `/${lang}`;
  try {
    const outlets: DrupalOutlet[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const query = new URLSearchParams({
        "filter[field_type.name]": term,
        "fields[node--outlets]":
          "drupal_internal__nid,title,field_location,field_weekdays_timing,field_weekends_timing,field_content,field_main_image,field_booking_link,field_type",
        "fields[media--image]": "field_media_image",
        "fields[file--file]": "uri",
        "fields[taxonomy_term--outlets]": "name",
        include: "field_main_image.field_media_image,field_type",
        sort: "drupal_internal__nid",
        "page[limit]": String(PAGE_SIZE),
        "page[offset]": String(page * PAGE_SIZE),
      });
      const answer = await drupalFetch<JsonApiOutletList>(`${prefix}/jsonapi/node/outlets?${query}`);

      const byId = new Map((answer.included ?? []).map((item) => [item.id, item]));
      const imageOf = (mediaId?: string): DrupalOutlet["image"] => {
        const fileRef = mediaId ? byId.get(mediaId)?.relationships?.field_media_image?.data : undefined;
        const url = fileRef?.id ? byId.get(fileRef.id)?.attributes?.uri?.url : undefined;
        return url ? { url, alt: fileRef?.meta?.alt ?? "" } : null;
      };

      const items = answer.data ?? [];
      for (const item of items) {
        const a = item.attributes ?? {};
        outlets.push({
          nid: a.drupal_internal__nid ?? 0,
          title: a.title ?? "",
          location: a.field_location ?? "",
          weekdays: textOf(a.field_weekdays_timing),
          weekends: textOf(a.field_weekends_timing),
          text: shortText(a.field_content),
          image: imageOf(item.relationships?.field_main_image?.data?.id),
          booking: (a.field_booking_link ?? "").trim(),
          category: byId.get(item.relationships?.field_type?.data?.id ?? "")?.attributes?.name?.trim() || term,
        });
      }
      if (items.length < PAGE_SIZE) break;
    }
    cacheLife("hours");
    return outlets;
  } catch (error) {
    console.warn(
      `[outlets] Drupal ${term} (${lang}) unavailable, using the built-in list:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return null;
  }
}

import { cacheLife, cacheTag } from "next/cache";
import { drupalFetch } from "./drupal";

/**
 * The site's contact sections are "Webform" posts in Drupal, one per section,
 * found by their fixed UUID (the same on every server: they are created by
 * claude/contact-sections/contact-sections.php). Editors change the heading,
 * text, photo, email, phone and the form there, in English and Arabic.
 */
export const CONTACT_SECTIONS = {
  home: "9c71c1ee-eb84-40ca-93ad-7be3e572fc92",
  yachtClub: "a8655aaa-6084-49c8-901a-74568a495db2",
  marina: "f83e4384-461b-49ba-aaff-70d8f0d9909c",
  academy: "5588f6ca-7692-4636-94b9-f47528b04c55",
  leasing: "7d035aa4-21f5-42eb-a137-7f96af513db9",
  shop: "f899fdbe-bb06-4efa-8795-0e0f65cb3fee",
  stay: "6f2e4db1-db5d-44d4-adee-625f1d315783",
  contactDetails: "4ac86ef5-759d-447d-b569-cce21611a0ff",
  contactForm: "9ce21842-327d-49fd-aab5-2f31c4ef8f52",
} as const;

export type ContactSectionKey = keyof typeof CONTACT_SECTIONS;

/** One contact section from Drupal. Empty strings mean "not filled in". */
export type DrupalContactSection = {
  title: string;
  /** field_content as plain text; paragraphs separated by a blank line */
  text: string;
  image: { url: string; alt: string } | null;
  email: string;
  phone: string;
  /** Contact Us page only */
  location: string;
  coordinates: string;
  /** Machine name of the webform that saves the messages, e.g. "contact_stay" */
  webform: string | null;
};

type JsonApiAnswer = {
  data?: {
    attributes?: {
      field_main_title?: string | null;
      field_content?: { processed?: string; value?: string } | null;
      field_email?: string | null;
      field_phone?: string | null;
      field_location?: string | null;
      field_coordinates?: string | null;
    };
    relationships?: {
      field_main_image?: { data?: { id?: string } | null };
      webform?: { data?: { meta?: { drupal_internal__target_id?: string } } | null };
    };
  };
  included?: {
    id: string;
    attributes?: { uri?: { url?: string } };
    relationships?: { field_media_image?: { data?: { id?: string; meta?: { alt?: string } } | null } };
  }[];
};

const ENTITIES: Record<string, string> = { "&amp;": "&", "&nbsp;": " ", "&quot;": '"', "&#039;": "'", "&#39;": "'", "&lt;": "<", "&gt;": ">" };

/** HTML to plain text: one paragraph per block, line breaks kept. */
const plain = (html = "") =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h\d|li)>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&[#a-z0-9]+;/gi, (entity) => ENTITIES[entity] ?? entity)
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/**
 * A contact section in the requested language, or null when Drupal can't be
 * reached or the post doesn't exist / isn't published (the page then uses its
 * built-in texts). Cached for an hour (tag "drupal-contact", also cleared by
 * /api/revalidate); failures only for about a minute.
 */
export async function getContactSection(key: ContactSectionKey, lang: string): Promise<DrupalContactSection | null> {
  "use cache";
  cacheTag("drupal-contact");

  const prefix = lang === "en" ? "" : `/${lang}`;
  const query = new URLSearchParams({
    "fields[node--webform]":
      "field_main_title,field_content,field_email,field_phone,field_location,field_coordinates,field_main_image,webform",
    "fields[media--image]": "field_media_image",
    "fields[file--file]": "uri",
    include: "field_main_image.field_media_image",
  });

  try {
    const answer = await drupalFetch<JsonApiAnswer>(`${prefix}/jsonapi/node/webform/${CONTACT_SECTIONS[key]}?${query}`);
    const a = answer.data?.attributes ?? {};
    const rel = answer.data?.relationships ?? {};
    const byId = new Map((answer.included ?? []).map((item) => [item.id, item]));
    const fileRef = byId.get(rel.field_main_image?.data?.id ?? "")?.relationships?.field_media_image?.data;
    const url = fileRef?.id ? byId.get(fileRef.id)?.attributes?.uri?.url : undefined;

    cacheLife("hours");
    return {
      title: (a.field_main_title ?? "").trim(),
      text: plain(a.field_content?.processed ?? a.field_content?.value ?? ""),
      image: url ? { url, alt: fileRef?.meta?.alt ?? "" } : null,
      email: (a.field_email ?? "").trim(),
      phone: (a.field_phone ?? "").trim(),
      location: (a.field_location ?? "").trim(),
      coordinates: (a.field_coordinates ?? "").trim(),
      webform: rel.webform?.data?.meta?.drupal_internal__target_id ?? null,
    };
  } catch (error) {
    console.warn(
      `[contact] Drupal contact section "${key}" (${lang}) unavailable, using the built-in one:`,
      error instanceof Error ? (error.cause ?? error.message) : error,
    );
    cacheLife("minutes");
    return null;
  }
}

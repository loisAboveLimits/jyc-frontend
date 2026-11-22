import type { ReactNode } from "react";
import ActionTicker from "@/components/academy/ActionTicker";
import type { Dictionary } from "@/lib/dictionaries";
import { type DrupalGalleryItem, getGallery } from "@/lib/gallery";
import type { Locale } from "@/lib/i18n";

type Photo = Extract<DrupalGalleryItem, { type: "image" }>;

/** Fewer photos than this make a single row instead of two. */
const MIN_PHOTOS_FOR_TWO_ROWS = 4;

/**
 * "See The Academy In Action" with the photos of a Drupal "Galleries" node
 * (field_gallery, in its order), by node id: the same endless photo rows as
 * <ActionTicker>, whose photos open in the lightbox. The photos are split
 * over two rows (first half on top); videos in the gallery are skipped.
 * Shows `fallback` when the gallery doesn't exist, has no images, or Drupal
 * can't be reached.
 *
 *   <DrupalActionTicker nodeId={113} lang={lang} dict={dict} title={…} fallback={<ActionTicker … />} />
 */
export default async function DrupalActionTicker({
  nodeId,
  lang,
  dict,
  title,
  fallback = null,
}: {
  nodeId: number;
  lang: Locale;
  dict: Dictionary;
  /** Heading of the section (the gallery's own title in Drupal is an editor label). */
  title: string;
  fallback?: ReactNode;
}) {
  const gallery = await getGallery(nodeId, lang);
  const images = (gallery?.items ?? []).filter((item): item is Photo => item.type === "image");
  if (images.length === 0) return <>{fallback}</>;

  const photos = images.map((image) => ({
    src: image.url,
    alt: image.alt || title,
    width: image.width || 800,
    height: image.height || 800,
  }));

  // Photo indexes per row: two rows (top one gets the extra photo), or one row for a few photos.
  const indexes = photos.map((_, index) => index);
  const split = Math.ceil(photos.length / 2);
  const rows = photos.length < MIN_PHOTOS_FOR_TWO_ROWS ? [indexes] : [indexes.slice(0, split), indexes.slice(split)];

  return (
    <ActionTicker
      title={title}
      photos={photos}
      rows={rows}
      unoptimized
      // drp-view marks the section: its photos come from Drupal.
      className="drp-view"
      labels={{
        open: dict.common.openImage,
        close: dict.common.close,
        previous: dict.common.previous,
        next: dict.common.next,
        counter: dict.common.imageCounter,
      }}
    />
  );
}

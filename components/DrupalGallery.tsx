import type { ReactNode } from "react";
import CollageGallery, { type CollageBlock } from "@/components/CollageGallery";
import type { GalleryTile } from "@/components/about/LightboxGallery";
import { container } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionaries";
import { type DrupalGalleryItem, getGallery } from "@/lib/gallery";
import type { Locale } from "@/lib/i18n";

type Photo = Extract<DrupalGalleryItem, { type: "image" }>;

/**
 * The six places of the collage, as in <InsideGallery> (About page):
 * - phones/tablets: two columns, the tall photos span two rows;
 * - large screens: the four-column collage from the design.
 * `aspect` is the shape of the place on large screens (width / height); it
 * is used to put tall photos in tall places and wide photos in wide ones.
 */
const COLLAGE_SLOTS = [
  { className: "row-span-2 lg:col-start-1 lg:row-start-1", aspect: 0.58 },
  { className: "lg:col-start-2 lg:row-start-1", aspect: 0.7 },
  { className: "lg:col-start-2 lg:row-start-2", aspect: 0.7 },
  { className: "col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1", aspect: 1.44 },
  { className: "row-span-2 lg:row-span-1 lg:col-start-3 lg:row-start-2", aspect: 1.44 },
  { className: "row-span-2 lg:col-start-4 lg:row-start-1", aspect: 0.43 },
];

const COLLAGE_GRID =
  "grid auto-rows-[150px] grid-cols-2 gap-1 sm:auto-rows-[210px] lg:aspect-[1315/626] lg:auto-rows-auto lg:grid-cols-[365fr_218fr_451fr_268fr] lg:grid-rows-2";

/** Columns on large screens for a last row of 1–5 photos. */
const ROW_COLUMNS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
};

const aspectOf = (photo: Photo) => (photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1);

/**
 * Lays the photos out like <InsideGallery>: every group of six fills the
 * collage (within a group, the narrowest photos go to the narrowest places
 * and the widest to the widest, so little is cropped); 1–5 photos left over
 * make one more row underneath.
 */
function collageBlocks(photos: Photo[], fallbackAlt: string): CollageBlock[] {
  const tile = (photo: Photo, className: string): GalleryTile => ({
    src: photo.url,
    alt: photo.alt || fallbackAlt,
    width: photo.width || 1200,
    height: photo.height || 800,
    className,
  });

  const blocks: CollageBlock[] = [];
  for (let start = 0; start < photos.length; start += COLLAGE_SLOTS.length) {
    const group = photos.slice(start, start + COLLAGE_SLOTS.length);

    if (group.length === COLLAGE_SLOTS.length) {
      // Match the photos to the places by shape: n-th narrowest photo -> n-th narrowest place.
      const slotsByAspect = COLLAGE_SLOTS.map((slot, index) => ({ ...slot, index })).sort((a, b) => a.aspect - b.aspect);
      const photosByAspect = [...group].sort((a, b) => aspectOf(a) - aspectOf(b));
      const placed: GalleryTile[] = new Array(COLLAGE_SLOTS.length);
      slotsByAspect.forEach((slot, rank) => {
        placed[slot.index] = tile(photosByAspect[rank], slot.className);
      });
      blocks.push({ gridClassName: COLLAGE_GRID, tiles: placed });
    } else {
      // Last row: two columns on phones (the first photo full width when the count is odd).
      const odd = group.length % 2 === 1;
      blocks.push({
        gridClassName: `grid auto-rows-[150px] grid-cols-2 gap-1 sm:auto-rows-[210px] lg:auto-rows-[300px] ${ROW_COLUMNS[group.length]}`,
        tiles: group.map((photo, index) => tile(photo, odd && index === 0 ? "col-span-2 lg:col-span-1" : "")),
      });
    }
  }
  return blocks;
}

/**
 * A Drupal "Galleries" node, by node id: its title as the heading and the
 * images of field_gallery as a photo collage designed like <InsideGallery>,
 * whose photos open in a full-screen lightbox. Videos in the gallery are
 * skipped. Shows `fallback` when the gallery doesn't exist, has no images,
 * or Drupal can't be reached.
 *
 *   <DrupalGallery nodeId={97} lang={lang} dict={dict} fallback={<InsideGallery dict={dict} />} />
 */
export default async function DrupalGallery({
  nodeId,
  lang,
  dict,
  title,
  fallback = null,
}: {
  nodeId: number;
  lang: Locale;
  dict: Dictionary;
  /** Heading; defaults to the gallery's title in Drupal. */
  title?: string;
  fallback?: ReactNode;
}) {
  const gallery = await getGallery(nodeId, lang);
  const photos = (gallery?.items ?? []).filter((item): item is Photo => item.type === "image");
  if (!gallery || photos.length === 0) return <>{fallback}</>;

  const heading = title ?? gallery.title;

  return (
    // drp-view marks the section: its title and photos come from Drupal.
    <section className="py-20 lg:py-28 drp-view">
      <div className={container}>
        {heading && <h2 className="text-3xl font-bold text-gold sm:text-[40px]">{heading}</h2>}

        <CollageGallery
          blocks={collageBlocks(photos, heading)}
          unoptimized
          className="mt-10 space-y-1 overflow-hidden rounded-[20px] shadow-2xl shadow-black/30"
          labels={{
            open: dict.common.openImage,
            close: dict.common.close,
            previous: dict.common.previous,
            next: dict.common.next,
            counter: dict.common.imageCounter,
          }}
        />
      </div>
    </section>
  );
}

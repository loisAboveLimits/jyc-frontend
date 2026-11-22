"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { GalleryTile } from "@/components/about/LightboxGallery";
import Lightbox, { type LightboxLabels } from "@/components/Lightbox";

export type CollageBlock = {
  /** Grid of this block (columns, rows…). */
  gridClassName: string;
  /** Its photos, each with its place in the grid (`className`). */
  tiles: GalleryTile[];
};

/**
 * Photo collage made of one or more grid blocks stacked in one rounded box,
 * with a single full-screen lightbox for all the photos (the arrows go
 * through every block). Focus returns to the photo that was opened when the
 * lightbox closes. Like LightboxGallery, but for several blocks.
 */
export default function CollageGallery({
  blocks,
  labels,
  className,
  unoptimized = false,
}: {
  blocks: CollageBlock[];
  labels: LightboxLabels & { open: string };
  /** The box around the blocks (margin, rounding, shadow). */
  className: string;
  /** The photos come from another server (Drupal): load them as they are. */
  unoptimized?: boolean;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const lastOpened = useRef(0);
  const photos = blocks.flatMap((block) => block.tiles);

  let position = 0;
  return (
    <>
      <div className={className}>
        {blocks.map((block, blockIndex) => (
          <div key={blockIndex} className={block.gridClassName}>
            {block.tiles.map((tile) => {
              const i = position++;
              return (
                <button
                  key={`${tile.src}-${i}`}
                  type="button"
                  ref={(el) => {
                    triggers.current[i] = el;
                  }}
                  onClick={() => {
                    lastOpened.current = i;
                    setIndex(i);
                  }}
                  aria-label={`${labels.open}: ${tile.alt}`}
                  className={`group relative cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gold ${tile.className}`}
                >
                  <Image
                    src={tile.src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized={unoptimized}
                    className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <Lightbox
        photos={photos}
        index={index}
        onChange={(next) => {
          setIndex(next);
          if (next === null) triggers.current[lastOpened.current]?.focus();
        }}
        labels={labels}
      />
    </>
  );
}

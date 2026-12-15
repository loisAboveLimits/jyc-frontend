import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, PinIcon } from "@/components/icons";
import { ReserveIcon } from "@/components/marina-walk/icons";
import { arrowButton, button, container } from "@/components/ui";

/**
 * Pieces of "Embark on a culinary journey" that work on the server and in the
 * browser: the slider (Culinary.tsx) and its stand-in (CulinaryFallback) are
 * both built from them, so they look the same.
 */

export type Venue = {
  name: string;
  /** Gold label on the photo: the outlet's Outlets term, e.g. "The Jeddah EDITION". */
  category: string;
  location: string;
  text: string;
  image: string;
  imageAlt?: string;
  /** Photo comes from Drupal (served as is, not resized by Next). */
  remote?: boolean;
  href: string;
};

export type CulinaryProps = {
  title: string;
  text: string;
  venues: Venue[];
  labels: { reserve: string; previous: string; next: string };
};

/** One venue: photo with its category label, then name, place, text and a reservation button. */
export function VenueCard({ venue, reserve }: { venue: Venue; reserve: string }) {
  const external = /^https?:\/\//.test(venue.href);
  return (
    <article className="group flex h-full flex-col gap-2.5">
      <div className="relative aspect-[341/333] overflow-hidden rounded-t-2xl ring-1 ring-transparent transition-[box-shadow] duration-300 group-hover:ring-teal">
        <Image
          src={venue.image}
          alt={venue.imageAlt ?? ""}
          fill
          unoptimized={venue.remote}
          sizes="(min-width: 1280px) 341px, (min-width: 640px) 45vw, 82vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {venue.category && (
          <span className="absolute start-0 top-[16%] rounded-e-full bg-gold/85 py-2 pe-10 ps-3 font-display text-base text-white shadow-lg shadow-black/25 backdrop-blur-sm">
            {venue.category}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col rounded-b-2xl bg-[#18405a]/80 px-4 pb-4 pt-3 shadow-xl shadow-black/20 transition-colors duration-300 group-hover:bg-[#1f5d70]">
        <h3 className="text-2xl font-bold leading-tight">{venue.name}</h3>
        {venue.location && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-gold">
            <PinIcon className="h-3 w-auto shrink-0" />
            {venue.location}
          </p>
        )}
        <p className="mt-4 text-[13px] leading-relaxed text-white/90">{venue.text}</p>

        {/* mt-auto keeps the button at the bottom, so every card's button lines up */}
        <div className="mt-auto flex justify-end pt-4">
          <Link
            href={venue.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${button.teal} gap-5 text-[15px]`}
          >
            {reserve}
            <span className="sr-only">: {venue.name}</span>
            <ReserveIcon className="size-5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Section layout: title, text and arrows on top; the cards run to the edge of the screen. */
export function CulinaryFrame({
  title,
  text,
  labels,
  onPrevious,
  onNext,
  children,
}: Omit<CulinaryProps, "venues"> & { onPrevious?: () => void; onNext?: () => void; children: ReactNode }) {
  return (
    <section className="overflow-hidden bg-navy-soft py-12 lg:pb-20 lg:pt-14">
      <div className={container}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-3xl">
            <h2 className="text-3xl font-bold leading-tight text-teal sm:text-[40px]">{title}</h2>
            <p className="mt-5 leading-relaxed sm:text-[17px]">{text}</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onPrevious}
              aria-label={labels.previous}
              className={`${arrowButton} bg-white/20 hover:bg-white/30`}
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={labels.next}
              className={`${arrowButton} bg-gold/80 hover:bg-gold`}
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>
      {/* Starts at the content edge and runs off the far side of the screen. */}
      <div className="mt-12 ps-[calc(max(0px,(100vw_-_1340px)/2)_+_1.25rem)] sm:ps-[calc(max(0px,(100vw_-_1340px)/2)_+_2rem)] lg:mt-16">
        {children}
      </div>
    </section>
  );
}

/** Stand-in for the slider while it loads: the same cards in a plain row. */
export function CulinaryFallback({ venues, labels, ...frame }: CulinaryProps) {
  return (
    <CulinaryFrame labels={labels} {...frame}>
      <div className="flex gap-6 overflow-hidden">
        {venues.map((venue, index) => (
          <div key={`${venue.name}-${index}`} className="w-[82%] shrink-0 sm:w-[45%] lg:w-[30%] xl:w-[341px]">
            <VenueCard venue={venue} reserve={labels.reserve} />
          </div>
        ))}
      </div>
    </CulinaryFrame>
  );
}

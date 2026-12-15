"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ClockIcon, PinIcon } from "@/components/icons";
import { ReserveIcon } from "@/components/marina-walk/icons";
import { button, container } from "@/components/ui";

export type Cafe = {
  name: string;
  location: string;
  /** Opening hours, e.g. "24 Hours" (the outlet's weekday timing in Drupal). */
  hours: string;
  text: string;
  image: string;
  imageAlt?: string;
  /** Photo comes from Drupal (served as is, not resized by Next). */
  remote?: boolean;
  href: string;
};

export type CafeLabels = {
  title: string;
  text: string;
  hours: string;
  reserve: string;
  empty: string;
};

/** Most cafés shown at once; with more, a random nine are picked on each visit. */
const MAX_CAFES = 9;

/** A shuffled copy of the list (Fisher–Yates). */
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * One café: the photo and the text sit in two separate tiles side by side.
 * The text tile is see-through glass and turns teal when the card is hovered;
 * the photo gets a teal outline at the same time.
 */
function CafeCard({ cafe, labels }: { cafe: Cafe; labels: CafeLabels }) {
  const external = /^https?:\/\//.test(cafe.href);
  return (
    <article className="group grid h-full gap-2.5 sm:grid-cols-[51%_1fr]">
      <div className="relative aspect-[315/327] overflow-hidden rounded-2xl ring-1 ring-transparent transition-[box-shadow] duration-300 group-hover:ring-teal sm:aspect-auto sm:min-h-[327px] sm:rounded-e-none">
        <Image
          src={cafe.image}
          alt={cafe.imageAlt ?? ""}
          fill
          unoptimized={cafe.remote}
          sizes="(min-width: 1024px) 315px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.06] px-4 pb-5 pt-6 shadow-xl shadow-black/20 backdrop-blur-md transition-colors duration-300 group-hover:border-teal/40 group-hover:bg-[#1f5d70] sm:rounded-s-none sm:pt-14 lg:pt-16">
        <h3 className="text-[28px] font-normal leading-tight sm:text-[32px]">{cafe.name}</h3>
        <p className="mt-6 flex items-center gap-1 text-sm font-bold">
          <PinIcon className="h-3.5 w-auto shrink-0 text-gold" />
          {cafe.location}
        </p>
        {cafe.hours && (
          <p className="mt-0.5 flex items-center gap-1 text-sm font-bold">
            <ClockIcon className="size-3 shrink-0 text-gold" />
            <span className="sr-only">{labels.hours}: </span>
            {cafe.hours}
          </p>
        )}
        <p className="mt-4 text-sm leading-relaxed text-white/90">{cafe.text}</p>

        {/* mt-auto keeps the button at the bottom, so buttons in a row line up */}
        <div className="mt-auto flex justify-end pt-6">
          <Link
            href={cafe.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${button.frost} gap-5 text-[15px] group-hover:border-teal group-hover:bg-teal`}
          >
            {labels.reserve}
            <span className="sr-only">: {cafe.name}</span>
            <ReserveIcon className="size-5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * "Our Cafés": the Outlets under the "Cafes" term, two per row on large
 * screens. At most nine show, picked at random (no "View All").
 */
export default function Cafes({ cafes, labels }: { cafes: Cafe[]; labels: CafeLabels }) {
  // The server sends the first nine; the browser then picks a random nine.
  // (Picking in the browser keeps the page cacheable and avoids a hydration mismatch.)
  const [visible, setVisible] = useState(() => cafes.slice(0, MAX_CAFES));
  useEffect(() => {
    setVisible(shuffle(cafes).slice(0, MAX_CAFES));
  }, [cafes]);

  return (
    <section className="py-14 lg:py-20">
      <div className={container}>
        <h2 className="text-3xl font-bold text-gold sm:text-[40px]">{labels.title}</h2>
        <p className="mt-8 max-w-4xl text-lg leading-[1.7]">{labels.text}</p>

        {cafes.length ? (
          <ul id="cafe-list" className="mt-10 grid gap-8 lg:mt-20 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-12">
            {visible.map((cafe, index) => (
              <li key={`${cafe.name}-${index}`}>
                <CafeCard cafe={cafe} labels={labels} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-white/70">{labels.empty}</p>
        )}

      </div>
    </section>
  );
}

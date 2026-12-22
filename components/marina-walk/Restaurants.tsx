"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PinIcon } from "@/components/icons";
import { ReserveIcon } from "@/components/marina-walk/icons";
import { button, container } from "@/components/ui";

export type Restaurant = {
  name: string;
  location: string;
  weekdays: string;
  weekend: string;
  text: string;
  image: string;
  /** Alt text for the photo ("" when the name says it all). */
  imageAlt?: string;
  /** Photo comes from Drupal (served as is, not resized by Next). */
  remote?: boolean;
  href: string;
};

export type RestaurantLabels = {
  title: string;
  weekdays: string;
  weekend: string;
  reserve: string;
  viewAll: string;
};

/** How many restaurants show before "View All" (Marina Walk; the Dine page shows 9). */
const FIRST_ROWS = 6;

/** One restaurant: photo with the name, hours and text over it, and a reservation button. */
function RestaurantCard({ restaurant, labels }: { restaurant: Restaurant; labels: RestaurantLabels }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-navy-deep shadow-xl shadow-black/25 transition-[border-color,box-shadow] duration-300 hover:border-teal hover:shadow-[0_0_0_1px_#319cad,0_20px_40px_rgba(0,0,0,0.35)]">
      <div className="relative aspect-[357/300] overflow-hidden">
        <Image
          src={restaurant.image}
          alt={restaurant.imageAlt ?? ""}
          fill
          unoptimized={restaurant.remote}
          sizes="(min-width: 1024px) 357px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {/* Fades the photo into the card so the text below stays readable */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent from-40% to-navy-deep" />
      </div>

      <div className="relative -mt-24 flex flex-1 flex-col px-4 pb-4">
        <h3 className="border-s-2 border-teal ps-3 text-[26px] font-bold leading-tight">{restaurant.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85">
          <PinIcon className="h-3.5 w-auto shrink-0 text-gold" />
          {restaurant.location}
        </p>
        <p className="mt-1 text-sm text-white/85">
          {/* One line, without labels, when there are no separate weekend hours ("Everyday …", "24 Hours") */}
          {restaurant.weekend ? (
            <>
              <b className="font-bold text-white">{labels.weekdays}</b> {restaurant.weekdays}
              <br />
              <b className="font-bold text-white">{labels.weekend}</b> {restaurant.weekend}
            </>
          ) : (
            restaurant.weekdays
          )}
        </p>
        <p className="mt-1 text-sm text-white/85">{restaurant.text}</p>

        {/* mt-auto keeps the button at the bottom of the card, so every card's button lines up */}
        <div className="mt-auto flex justify-end pt-5">
          <Link
            href={restaurant.href}
            {...(/^https?:\/\//.test(restaurant.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${button.frost} gap-5 text-[15px] group-hover:border-teal group-hover:bg-teal`}
          >
            {labels.reserve}
            <span className="sr-only">: {restaurant.name}</span>
            <ReserveIcon className="size-5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * "Our Restaurants": cards in a grid, the first `initialCount` shown until
 * "View All". The ones "View All" adds fade in one after another, below the
 * first ones; the button then goes away (there is no "Show Less").
 * Used on Marina Walk (6 first, glass button) and Dine (9 first, teal button).
 */
export default function Restaurants({
  restaurants,
  labels,
  initialCount = FIRST_ROWS,
  text,
  viewAllVariant = "glass",
}: {
  restaurants: Restaurant[];
  labels: RestaurantLabels;
  initialCount?: number;
  /** Optional paragraph under the title. */
  text?: string;
  viewAllVariant?: "glass" | "teal";
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? restaurants : restaurants.slice(0, initialCount);
  const hasMore = restaurants.length > initialCount;

  return (
    <section className="py-14 lg:py-20">
      <style href="marina-walk-restaurants" precedence="default">
        {`@keyframes outlet-fade-in{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}`}
      </style>
      <div className={container}>
        <h2 className="text-3xl font-bold text-teal sm:text-[40px]">{labels.title}</h2>
        {text && <p className="mt-8 max-w-4xl text-lg leading-[1.7]">{text}</p>}

        <ul id="restaurant-list" className="mt-10 grid gap-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-16 xl:gap-x-[100px] xl:gap-y-20">
          {visible.map((restaurant, index) => (
            <li
              key={`${restaurant.name}-${index}`}
              className={index >= initialCount ? "motion-safe:animate-[outlet-fade-in_700ms_ease-out_both]" : undefined}
              style={index >= initialCount ? { animationDelay: `${(index - initialCount) * 90}ms` } : undefined}
            >
              <RestaurantCard restaurant={restaurant} labels={labels} />
            </li>
          ))}
        </ul>

        {hasMore && !showAll && (
          <div className="mt-14 text-center lg:mt-20">
            <button
              type="button"
              aria-expanded={false}
              aria-controls="restaurant-list"
              onClick={() => setShowAll(true)}
              className={
                viewAllVariant === "teal"
                  ? `${button.teal} min-w-64 font-display text-lg font-normal`
                  : `${button.glass} min-w-64 bg-white/15 font-display text-lg font-normal`
              }
            >
              {labels.viewAll}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

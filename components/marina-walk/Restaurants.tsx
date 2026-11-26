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
  href: string;
};

export type RestaurantLabels = {
  title: string;
  weekdays: string;
  weekend: string;
  reserve: string;
  viewAll: string;
  showLess: string;
};

/** How many restaurants show before "View All". */
const FIRST_ROWS = 6;

/** One restaurant: photo with the name, hours and text over it, and a reservation button. */
function RestaurantCard({ restaurant, labels }: { restaurant: Restaurant; labels: RestaurantLabels }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-navy-deep shadow-xl shadow-black/25 transition-[border-color,box-shadow] duration-300 hover:border-teal hover:shadow-[0_0_0_1px_#319cad,0_20px_40px_rgba(0,0,0,0.35)]">
      <div className="relative aspect-[357/300] overflow-hidden">
        <Image
          src={restaurant.image}
          alt=""
          fill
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
          <b className="font-bold text-white">{labels.weekdays}</b> {restaurant.weekdays}
          <br />
          <b className="font-bold text-white">{labels.weekend}</b> {restaurant.weekend}
        </p>
        <p className="mt-1 text-sm text-white/85">{restaurant.text}</p>

        <Link
          href={restaurant.href}
          className={`${button.glass} ms-auto mt-5 gap-5 bg-white/15 text-[15px] hover:bg-teal group-hover:bg-teal`}
        >
          {labels.reserve}
          <span className="sr-only">: {restaurant.name}</span>
          <ReserveIcon className="size-5 shrink-0" />
        </Link>
      </div>
    </article>
  );
}

/** "Our Restaurants": cards in a grid, the first six shown until "View All". */
export default function Restaurants({ restaurants, labels }: { restaurants: Restaurant[]; labels: RestaurantLabels }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? restaurants : restaurants.slice(0, FIRST_ROWS);
  const hasMore = restaurants.length > FIRST_ROWS;

  return (
    <section className="py-14 lg:py-20">
      <div className={container}>
        <h2 className="text-3xl font-bold text-teal sm:text-[40px]">{labels.title}</h2>

        <ul id="restaurant-list" className="mt-10 grid gap-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-16 xl:gap-x-[100px] xl:gap-y-20">
          {visible.map((restaurant, index) => (
            <li key={`${restaurant.name}-${index}`}>
              <RestaurantCard restaurant={restaurant} labels={labels} />
            </li>
          ))}
        </ul>

        {hasMore && (
          <div className="mt-14 text-center lg:mt-20">
            <button
              type="button"
              aria-expanded={showAll}
              aria-controls="restaurant-list"
              onClick={() => setShowAll((value) => !value)}
              className={`${button.glass} min-w-64 bg-white/15 font-display text-lg font-normal`}
            >
              {showAll ? labels.showLess : labels.viewAll}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

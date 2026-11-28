import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Trips from "@/components/home/Trips";
import { TripsFallback, type TripsProps } from "@/components/home/TripsParts";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import Overview from "@/components/marina-walk/Overview";
import Restaurants, { type Restaurant } from "@/components/marina-walk/Restaurants";
import PageHero from "@/components/PageHero";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, localizedHref } from "@/lib/i18n";
import { getOutletCounts, getOutlets } from "@/lib/outlets";

import { PAGE_NODE_IDS } from "@/lib/banners";
import DrupalHero from "@/components/DrupalHero";
import DrupalSection from "@/components/DrupalSection";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  mainPageMetadata(params, "marinaWalk");

/** Photo for each restaurant (same order as marinaWalk.restaurants.items). Sample photo for now. */
const RESTAURANT_IMAGE = "/images/marina-walk/restaurant.jpg";

/** Photo and star rating for each shop, in the same order as marinaWalk.shops.items. */
const shopDetails = [
  { image: "/images/marina-walk/shop-1.jpg", rating: 4 },
  { image: "/images/marina-walk/shop-2.jpg", rating: 3 },
  { image: "/images/marina-walk/shop-3.jpg", rating: 5 },
  { image: "/images/marina-walk/shop-1.jpg", rating: 4 },
];

export default async function MarinaWalkPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, outletCounts, drupalRestaurants, drupalShops] = await Promise.all([
    getDictionary(lang),
    getOutletCounts(),
    getOutlets("Restaurants", lang),
    getOutlets("Shops", lang),
  ]);
  const t = dict.marinaWalk;
  const contactHref = localizedHref(lang, "/contact");

  // Restaurants: the Outlets in Drupal under the "Restaurants" term; the built-in
  // sample list only when Drupal can't be reached or has none yet.
  const restaurants: Restaurant[] = drupalRestaurants?.length
    ? drupalRestaurants.map((outlet) => ({
        name: outlet.title,
        location: outlet.location,
        weekdays: outlet.weekdays,
        weekend: outlet.weekends,
        text: outlet.text,
        image: outlet.image?.url ?? RESTAURANT_IMAGE,
        imageAlt: outlet.image?.alt ?? "",
        remote: Boolean(outlet.image),
        // "Make a Reservation": the outlet's Booking link in Drupal, or "#" when empty.
        href: outlet.booking || "#",
      }))
    : t.restaurants.items.map((item) => ({ ...item, image: RESTAURANT_IMAGE, href: contactHref }));

  const shopsProps: TripsProps = {
    title: t.shops.title,
    text: t.shops.text,
    // Shops: the Outlets in Drupal under the "Shops" term ("Learn More" = the
    // outlet's Booking link, or "#"); the built-in samples only without Drupal.
    trips: drupalShops?.length
      ? drupalShops.map((outlet) => ({
          title: outlet.title,
          text: outlet.text,
          image: outlet.image?.url ?? shopDetails[0].image,
          remote: Boolean(outlet.image),
          href: outlet.booking || "#",
        }))
      : t.shops.items.map((item, index) => ({
          ...item,
          ...shopDetails[index % shopDetails.length],
          href: contactHref,
        })),
    labels: {
      previous: dict.common.previous,
      next: dict.common.next,
      learnMore: dict.common.learnMore,
      rating: dict.common.ratingLabel,
    },
  };

  return (
    <main className="flex-1">

      <DrupalHero
        nodeId={PAGE_NODE_IDS.marinaWalk}
        lang={lang}
        dict={dict}
        fallback={
          <div>
            <PageHero
              lang={lang}
              breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
              crumb={dict.nav.marinaWalk}
              title={t.hero.title}
              text={t.hero.text}
              wideText
              image="/images/marina-walk/hero.jpg"
              intro={{ text: t.hero.intro }}
            />          
          </div>
        }
      />


      <Overview dict={dict} counts={outletCounts} />
      <Restaurants
        restaurants={restaurants}
        labels={{
          title: t.restaurants.title,
          weekdays: t.restaurants.weekdays,
          weekend: t.restaurants.weekend,
          reserve: t.restaurants.reserve,
          viewAll: t.restaurants.viewAll,
        }}
      />
      {/* The Swiper slider only runs in the browser, so it must stay inside Suspense. */}
      <Suspense fallback={<TripsFallback {...shopsProps} />}>
        <Trips {...shopsProps} />
      </Suspense>
    </main>
  );
}

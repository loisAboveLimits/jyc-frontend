import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Cafes, { type Cafe } from "@/components/dine/Cafes";
import Destination from "@/components/dine/Destination";
import DrupalHero from "@/components/DrupalHero";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import Restaurants, { type Restaurant } from "@/components/marina-walk/Restaurants";
import PageHero from "@/components/PageHero";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, localizedHref } from "@/lib/i18n";
import { getOutlets } from "@/lib/outlets";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> => mainPageMetadata(params, "dine");

/** Sample photos, used when an outlet has no photo in Drupal. */
const RESTAURANT_IMAGE = "/images/dine/restaurant.jpg";
const CAFE_IMAGE = "/images/dine/cafe.jpg";

/** How many restaurants show before "View All". */
const FIRST_RESTAURANTS = 9;

export default async function DinePage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, drupalRestaurants, drupalCafes] = await Promise.all([
    getDictionary(lang),
    getOutlets("Restaurants", lang),
    getOutlets("Cafes", lang),
  ]);
  const t = dict.dine;
  const reserve = dict.marinaWalk.restaurants.reserve;
  const contactHref = localizedHref(lang, "/contact");

  // Restaurants: the Outlets in Drupal under the "Restaurants" term; the
  // Marina Walk samples only when Drupal can't be reached or has none yet.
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
    : dict.marinaWalk.restaurants.items.map((item) => ({ ...item, image: RESTAURANT_IMAGE, href: contactHref }));

  // Cafés: the Outlets in Drupal under the "Cafes" term. Hours = weekday timing.
  const cafes: Cafe[] = (drupalCafes ?? []).map((outlet) => ({
    name: outlet.title,
    location: outlet.location,
    hours: outlet.weekdays || outlet.weekends,
    text: outlet.text,
    image: outlet.image?.url ?? CAFE_IMAGE,
    imageAlt: outlet.image?.alt ?? "",
    remote: Boolean(outlet.image),
    href: outlet.booking || "#",
  }));

  return (
    <main className="flex-1">
      <DrupalHero
        nodeId={PAGE_NODE_IDS.dine}
        lang={lang}
        dict={dict}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.dine}
            title={t.hero.title}
            text={t.hero.text}
            wideText
            image="/images/dine/hero.jpg"
            intro={{ text: t.hero.intro }}
          />
        }
      />

      <Restaurants
        restaurants={restaurants}
        initialCount={FIRST_RESTAURANTS}
        text={t.restaurants.text}
        viewAllVariant="teal"
        labels={{
          title: t.restaurants.title,
          weekdays: dict.marinaWalk.restaurants.weekdays,
          weekend: dict.marinaWalk.restaurants.weekend,
          reserve,
          viewAll: dict.marinaWalk.restaurants.viewAll,
        }}
      />

      <Cafes
        cafes={cafes}
        labels={{
          title: t.cafes.title,
          text: t.cafes.text,
          hours: t.cafes.hours,
          reserve,
          empty: t.cafes.empty,
        }}
      />

      <Destination quote={t.quote} image="/images/dine/destination.jpg" />
    </main>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DrupalContactPanel from "@/components/DrupalContactPanel";
import DrupalHero from "@/components/DrupalHero";
import Trips from "@/components/home/Trips";
import { TripsFallback, type TripsProps } from "@/components/home/TripsParts";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import PageHero from "@/components/PageHero";
import ShopFeatures, { type FeaturedShop } from "@/components/shop/ShopFeatures";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/i18n";
import { getOutlets, type DrupalOutlet } from "@/lib/outlets";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> => mainPageMetadata(params, "shop");

/** How many shops are shown large at the top; the rest go into the "Our Shops" slider. */
const FEATURED_COUNT = 2;

const FEATURED_IMAGES = ["/images/shop/featured-1.jpg", "/images/shop/featured-2.jpg"];
const SHOP_IMAGES = ["/images/shop/shop-1.jpg", "/images/shop/shop-2.jpg", "/images/shop/shop-3.jpg"];

export default async function ShopPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, drupalShops] = await Promise.all([getDictionary(lang), getOutlets("Shops", lang)]);
  const t = dict.shop;
  const labels = { weekdays: dict.marinaWalk.restaurants.weekdays, weekend: dict.marinaWalk.restaurants.weekend };

  /** Opening hours as lines: one line when weekdays and weekend match, else one each. */
  const hoursOf = (outlet: DrupalOutlet) =>
    !outlet.weekends || outlet.weekends === outlet.weekdays
      ? [outlet.weekdays].filter(Boolean)
      : [`${labels.weekdays} ${outlet.weekdays}`, `${labels.weekend} ${outlet.weekends}`];

  // Shops: the Outlets in Drupal under the "Shops" term. The first two are shown
  // large at the top, the others in the slider (all of them when there are few).
  // The built-in samples only when Drupal can't be reached or has none yet.
  const shops = drupalShops ?? [];
  const featuredOutlets = shops.slice(0, FEATURED_COUNT);
  const sliderOutlets = shops.length > FEATURED_COUNT + 2 ? shops.slice(FEATURED_COUNT) : shops;

  const featured: FeaturedShop[] = shops.length
    ? featuredOutlets.map((outlet, index) => ({
        name: outlet.title,
        location: outlet.location,
        hours: hoursOf(outlet),
        text: outlet.text,
        image: outlet.image?.url ?? FEATURED_IMAGES[index % FEATURED_IMAGES.length],
        imageAlt: outlet.image?.alt ?? "",
        remote: Boolean(outlet.image),
      }))
    : t.featured.map((item, index) => ({ ...item, hours: [item.hours], image: FEATURED_IMAGES[index] }));

  const shopsProps: TripsProps = {
    title: t.shops.title,
    text: t.shops.text,
    trips: shops.length
      ? sliderOutlets.map((outlet, index) => ({
          title: outlet.title,
          location: outlet.location,
          hours: hoursOf(outlet).join("\n"),
          text: outlet.text,
          image: outlet.image?.url ?? SHOP_IMAGES[index % SHOP_IMAGES.length],
          remote: Boolean(outlet.image),
          // "Learn More": the outlet's Booking link in Drupal, or "#" when empty.
          href: outlet.booking || "#",
        }))
      : t.shops.items.map((item, index) => ({
          ...item,
          image: SHOP_IMAGES[index % SHOP_IMAGES.length],
          href: "#shop-contact",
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
        nodeId={PAGE_NODE_IDS.shop}
        lang={lang}
        dict={dict}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.shop}
            title={t.hero.title}
            text={t.hero.text}
            wideText
            image="/images/shop/hero.jpg"
          />
        }
      />

      <ShopFeatures shops={featured} />

      {/* The Swiper slider only runs in the browser, so it must stay inside Suspense. */}
      <Suspense fallback={<TripsFallback {...shopsProps} />}>
        <Trips {...shopsProps} />
      </Suspense>

      <DrupalContactPanel
        section="shop"
        id="shop-contact"
        title={t.contact.title}
        text={t.contact.text}
        labels={{ ...dict.common.contactForm, subject: t.contact.subject }}
        image="/images/stay/contact.jpg"
        imageAlt={t.contact.imageAlt}
        webform={{ id: "contact_shop", lang, messages: dict.common.formStatus }}
        mailtoWithoutDrupal
      />
    </main>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DrupalContactPanel from "@/components/DrupalContactPanel";
import DrupalHero from "@/components/DrupalHero";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import PageHero from "@/components/PageHero";
import Culinary from "@/components/stay/Culinary";
import { CulinaryFallback, type CulinaryProps } from "@/components/stay/CulinaryParts";
import { ExploreJeddah, HostEvent } from "@/components/stay/StayBands";
import StayIntro, { type StayBlock } from "@/components/stay/StayIntro";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, type Locale } from "@/lib/i18n";
import { getOutlets } from "@/lib/outlets";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> => mainPageMetadata(params, "stay");

/** Outlets term in Drupal whose outlets fill "Embark on a culinary journey". */
const VENUE_TERM = "Jeddah EDITION";
/** The term's name before the Dec 2026 rename, still tried while a server has the old name. */
const OLD_VENUE_TERM = "The Jeddah EDITION";

/** "Contact Us" (Host an event) goes to the contact form at the bottom of the page. */
const CONTACT_ID = "stay-contact";

/** "Book a room": the hotel's booking page on Marriott (as on the live site). */
const BOOK_ROOM_URL =
  "https://www.marriott.com/en-us/hotels/jedeb-the-jeddah-edition/overview/?scid=f2ae0541-1279-4f24-b197-a979c79310b0%20vhf";

/** Phone shown in the "Contact Jeddah EDITION" card (the hotel's own number). */
const HOTEL_PHONE = "0125140000";

const INTRO_IMAGES = ["/images/stay/edition-1.jpg", "/images/stay/edition-2.jpg", "/images/stay/edition-3.jpg"];

/** Sample photos for the built-in venues (used only without Drupal). */
const VENUE_IMAGES = [
  "/images/stay/the-roof.jpg",
  "/images/stay/the-den.jpg",
  "/images/stay/the-lobby-bar.jpg",
  "/images/stay/maritime.jpg",
];

/** The hotel's venues (Outlets under the "Jeddah EDITION" term, or its old name). */
async function getVenues(lang: Locale) {
  const venues = await getOutlets(VENUE_TERM, lang);
  return venues?.length ? venues : getOutlets(OLD_VENUE_TERM, lang);
}

export default async function StayPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, drupalVenues] = await Promise.all([getDictionary(lang), getVenues(lang)]);
  const t = dict.stay;

  const blocks = t.intro.blocks.map((block, index) => ({ ...block, image: INTRO_IMAGES[index] })) as [
    StayBlock,
    StayBlock,
    StayBlock,
  ];

  const culinary: CulinaryProps = {
    title: t.culinary.title,
    text: t.culinary.text,
    labels: { reserve: dict.marinaWalk.restaurants.reserve, previous: dict.common.previous, next: dict.common.next },
    // The hotel's venues: Outlets in Drupal under "The Jeddah EDITION"; the pill
    // shows that term's name. The built-in samples only without Drupal.
    venues: drupalVenues?.length
      ? drupalVenues.map((outlet) => ({
          name: outlet.title,
          category: outlet.category,
          location: outlet.location,
          text: outlet.text,
          image: outlet.image?.url ?? VENUE_IMAGES[0],
          imageAlt: outlet.image?.alt ?? "",
          remote: Boolean(outlet.image),
          href: outlet.booking || "#",
        }))
      : t.culinary.items.map((item, index) => ({
          ...item,
          category: t.culinary.category,
          image: VENUE_IMAGES[index % VENUE_IMAGES.length],
          href: `#${CONTACT_ID}`,
        })),
  };

  return (
    <main className="flex-1">
      <DrupalHero
        nodeId={PAGE_NODE_IDS.stay}
        lang={lang}
        dict={dict}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.stay}
            title={t.hero.title}
            text={t.hero.text}
            wideText
            image="/images/stay/hero.jpg"
            intro={{ text: t.hero.intro }}
          />
        }
      />

      <StayIntro blocks={blocks} book={t.intro.book} href={BOOK_ROOM_URL} />

      {/* The Swiper slider only runs in the browser, so it must stay inside Suspense. */}
      <Suspense fallback={<CulinaryFallback {...culinary} />}>
        <Culinary {...culinary} />
      </Suspense>

      <HostEvent
        title={t.event.title}
        text={t.event.text}
        cta={t.event.cta}
        href={`#${CONTACT_ID}`}
        image="/images/stay/event.jpg"
      />
      <ExploreJeddah title={t.explore.title} text={t.explore.text} image="/images/stay/explore.jpg" />

      <DrupalContactPanel
        section="stay"
        id={CONTACT_ID}
        title={t.contact.title}
        text={t.contact.text}
        labels={{ ...dict.common.contactForm, subject: t.contact.subject }}
        image="/images/stay/contact.jpg"
        imageAlt={t.contact.imageAlt}
        phone={HOTEL_PHONE}
        webform={{ id: "contact_stay", lang, messages: dict.common.formStatus }}
        mailtoWithoutDrupal
      />
    </main>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ActionTicker from "@/components/academy/ActionTicker";
import DrupalActionTicker from "@/components/academy/DrupalActionTicker";
import Beacon from "@/components/academy/Beacon";
import Courses from "@/components/academy/Courses";
import { ACADEMY_EMAIL, ACADEMY_PHONE } from "@/components/academy/links";
import Sanctuary from "@/components/academy/Sanctuary";
import DrupalContactPanel from "@/components/DrupalContactPanel";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import DrupalHero from "@/components/DrupalHero";
import PageHero from "@/components/PageHero";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/i18n";

import DrupalSection from "@/components/DrupalSection";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  mainPageMetadata(params, "academy");

/**
 * "See JYC Academy In Action" photos, in the same order as
 * academy.gallery.imageAlts. `width`/`height` are the files' pixel sizes.
 */
const galleryPhotos = [
  { src: "/images/academy/gallery-1.jpg", width: 900, height: 600 },
  { src: "/images/academy/gallery-2.jpg", width: 386, height: 258 },
  { src: "/images/academy/gallery-3.jpg", width: 388, height: 260 },
  { src: "/images/academy/gallery-4.jpg", width: 388, height: 259 },
  { src: "/images/academy/gallery-5.jpg", width: 389, height: 259 },
  { src: "/images/academy/gallery-6.jpg", width: 389, height: 260 },
  { src: "/images/academy/gallery-7.jpg", width: 389, height: 260 },
  { src: "/images/academy/gallery-8.jpg", width: 386, height: 258 },
  { src: "/images/academy/gallery-9.jpg", width: 386, height: 258 },
  { src: "/images/academy/gallery-10.jpg", width: 900, height: 600 },
];

/** Which photos each ticker row shows (row 1 runs left, row 2 runs right). */
const galleryRows = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
];

export default async function AcademyPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const t = dict.academy;

  return (
    <main className="flex-1">

      <DrupalHero
        nodeId={PAGE_NODE_IDS.academy}
        lang={lang}
        dict={dict}
        breadcrumb={{ current: dict.nav.academy }}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.academy}
            title={t.hero.title}
            text={t.hero.text}
            wideText
            image="/images/academy/hero.jpg"
            intro={{ text: t.hero.intro }}
          />
        }
      />

      <DrupalSection nodeId={121} lang={lang} fallback={<Beacon dict={dict} />} /> 
      
      {/* Courses from Drupal (content type "Courses"); the built-in ones if there are none */}
      <Courses lang={lang} dict={dict} />

      <DrupalSection nodeId={120} lang={lang} fallback={<Sanctuary dict={dict} />} /> 

      {/* "See JYC Academy In Action": photos of the Drupal gallery (Galleries node 113);
          the built-in photos if it's missing */}
      <DrupalActionTicker
        nodeId={113}
        lang={lang}
        dict={dict}
        title={t.gallery.title}
        fallback={
          <ActionTicker
            title={t.gallery.title}
            photos={galleryPhotos.map((photo, index) => ({ ...photo, alt: t.gallery.imageAlts[index] }))}
            rows={galleryRows}
            labels={{
              open: dict.common.openImage,
              close: dict.common.close,
              previous: dict.common.previous,
              next: dict.common.next,
              counter: dict.common.imageCounter,
            }}
          />
        }
      />

      <DrupalContactPanel
        section="academy"
        id="academy-contact"
        title={t.contact.title}
        text={t.contact.text}
        labels={{ ...dict.common.contactForm, subject: t.contact.subject }}
        image="/images/academy/contact.jpg"
        imageAlt={t.contact.imageAlt}
        email={ACADEMY_EMAIL}
        phone={ACADEMY_PHONE}
        webform={{ id: "contact_academy", lang, messages: dict.common.formStatus, messageRequired: false }}
      />

    </main>
  );
}

import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DrupalContactPanel from "@/components/DrupalContactPanel";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import DrupalHero from "@/components/DrupalHero";
import PageHero from "@/components/PageHero";
import Benefits from "@/components/yacht-club/Benefits";
import FeatureRows from "@/components/yacht-club/FeatureRows";
import Testimonials from "@/components/yacht-club/Testimonials";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/i18n";

import DrupalSection from "@/components/DrupalSection";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  mainPageMetadata(params, "yachtClub");

/**
 * The brochure PDF. Put the file at public/files/yacht-club-brochure.pdf and
 * the "Download the Brochure" button appears (it stays hidden until then,
 * so visitors never get a broken link).
 */
const BROCHURE = "/files/yacht-club-brochure.pdf";
const brochureHref = existsSync(path.join(process.cwd(), "public", BROCHURE)) ? BROCHURE : null;

export default async function YachtClubPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const t = dict.yachtClub;
  const benefits = t.benefits;

  return (
    <main className="flex-1">
      <DrupalHero
        nodeId={PAGE_NODE_IDS.yachtClub}
        lang={lang}
        dict={dict}
        breadcrumb={{ current: dict.nav.yachtClub }}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            title={t.hero.title}
            text={t.hero.text}
            image="/images/yacht-club/hero.jpg"
            intro={{ text: t.hero.intro, link: t.hero.apply, href: "#yacht-club-contact" }}
          />
        }
      />

      <DrupalSection nodeId={109} lang={lang} fallback={<FeatureRows dict={dict} brochureHref={brochureHref} />} />  
      
      <DrupalSection nodeId={110} lang={lang} fallback={<Benefits title={benefits.title} items={benefits.items} imageAlt={benefits.imageAlt} />} /> 
      
      {/* Reviews from Drupal (Testimonies); the built-in ones if there are none */}
      <Testimonials lang={lang} dict={dict} />

      <DrupalContactPanel
        section="yachtClub"
        id="yacht-club-contact"
        title={t.contact.title}
        text={t.contact.text}
        labels={{ ...dict.common.contactForm, subject: t.contact.subject }}
        image="/images/yacht-club/contact.jpg"
        imageAlt={t.contact.imageAlt}
        webform={{ id: "contact_jyc_marina", lang, messages: dict.common.formStatus }}
      />
    </main>
  );
}

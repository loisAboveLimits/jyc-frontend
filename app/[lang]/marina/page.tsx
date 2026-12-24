import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DrupalContactPanel from "@/components/DrupalContactPanel";
import DrupalFAQ from "@/components/DrupalFAQ";
import Faq from "@/components/Faq";
import { FAQ_TERM_IDS } from "@/lib/faq";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import MarinaCards from "@/components/marina/MarinaCards";
import PortStrip from "@/components/marina/PortStrip";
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
  mainPageMetadata(params, "marina");

const CONTACT_ID = "marina-contact";

export default async function MarinaPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const t = dict.marina;

  return (
    <main className="flex-1">

      <DrupalHero
        nodeId={PAGE_NODE_IDS.marina}
        lang={lang}
        dict={dict}
        breadcrumb={{ current: dict.nav.marina }}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.marina}
            title={t.hero.title}
            text={t.hero.text}
            wideText
            image="/images/marina/hero.jpg"
            intro={{ text: t.hero.intro, link: t.hero.apply, href: `#${CONTACT_ID}` }}
          />
        }
      />

      <DrupalSection nodeId={111} lang={lang} fallback={<MarinaCards dict={dict} contactHref={`#${CONTACT_ID}`} />} />  

      <DrupalSection nodeId={112} lang={lang} fallback={<PortStrip dict={dict} />} />  

      <DrupalFAQ
        termId={FAQ_TERM_IDS.marina}
        lang={lang}
        title={t.faq.title}
        fallback={<Faq title={t.faq.title} items={t.faq.items} group="marina-faq" />}
      />

      <DrupalContactPanel
        section="marina"
        id={CONTACT_ID}
        title={t.contact.title}
        text={t.contact.text}
        labels={{ ...dict.common.contactForm, subject: t.contact.subject }}
        image="/images/marina/contact.jpg"
        imageAlt={t.contact.imageAlt}
        webform={{ id: "contact_marina", lang, messages: dict.common.formStatus }}
        mailtoWithoutDrupal
      />
    </main>
  );
}

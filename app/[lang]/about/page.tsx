import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AboutHero from "@/components/about/AboutHero";
import AcademyCards from "@/components/about/AcademyCards";
import Experience from "@/components/about/Experience";
import Heritage from "@/components/about/Heritage";
import InsideGallery from "@/components/about/InsideGallery";
import Team from "@/components/about/Team";
import { TeamFallback, type TeamProps } from "@/components/about/TeamParts";
import DrupalHero from "@/components/DrupalHero";
import DrupalFAQ from "@/components/DrupalFAQ";
import DrupalGallery from "@/components/DrupalGallery";
import Faq from "@/components/Faq";
import { FAQ_TERM_IDS } from "@/lib/faq";
import { mainPageMetadata, type LangParams } from "@/components/MainPage";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/i18n";

import DrupalSection from "@/components/DrupalSection";

type Props = { params: LangParams };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  mainPageMetadata(params, "about");

// Team photos, in the same order as about.team.members in the dictionaries.
// (Later the team can come from Drupal.)
const teamPhotos = [
  "/images/about/team-1.jpg",
  "/images/about/team-2.jpg",
  "/images/about/team-3.jpg",
  "/images/about/team-4.jpg",
];

export default async function AboutPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = await getDictionary(lang);
  const team: TeamProps = {
    title: dict.about.team.title,
    text: dict.about.team.text,
    members: dict.about.team.members.map((member, index) => ({
      ...member,
      image: teamPhotos[index],
    })),
    labels: { previous: dict.common.previous, next: dict.common.next },
  };

  return (
    <main className="flex-1">
      <DrupalHero
        nodeId={PAGE_NODE_IDS.about}
        lang={lang}
        dict={dict}
        fallback={<AboutHero dict={dict} />}
      />

      <DrupalSection nodeId={31} lang={lang} fallback={<Heritage lang={lang} dict={dict} />} />  
      
      <DrupalSection nodeId={32} lang={lang} fallback={<AcademyCards lang={lang} dict={dict} />} />  
      

      {/* "Take a look inside": Drupal gallery (Galleries node 97); the built-in collage if it's missing */}
      <DrupalGallery nodeId={97} lang={lang} dict={dict} fallback={<InsideGallery dict={dict} />} />
      {/*
        The Swiper slider can only run in the browser, so it must stay inside
        this Suspense boundary or `next build` fails. The fallback is the same
        section rendered on the server with the cards in a plain row.
      */}
      <Suspense fallback={<TeamFallback {...team} />}>
        <Team {...team} />
      </Suspense>

    
      <DrupalSection nodeId={65} lang={lang} fallback={<Experience lang={lang} dict={dict} />} /> 

      <DrupalFAQ
        termId={FAQ_TERM_IDS.about}
        lang={lang}
        title={dict.about.faq.title}
        fallback={<Faq title={dict.about.faq.title} items={dict.about.faq.items} group="about-faq" />}
      />
    </main>
  );
}

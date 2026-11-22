import type { ReactNode } from "react";
import Faq from "@/components/Faq";
import { getFaqs } from "@/lib/faq";
import type { Locale } from "@/lib/i18n";

/**
 * FAQ accordion with the FAQs of one Drupal FAQ category (taxonomy term in
 * "faq_taxonomy"), sorted by field_weigth (lowest first). Shows `fallback`
 * when the category has no published FAQs or Drupal can't be reached.
 *
 *   <DrupalFAQ
 *     termId={FAQ_TERM_IDS.about}
 *     lang={lang}
 *     title={dict.about.faq.title}
 *     fallback={<Faq title={…} items={dict.about.faq.items} />}
 *   />
 */
export default async function DrupalFAQ({
  termId,
  lang,
  title,
  fallback = null,
}: {
  /** The FAQ category's taxonomy term id (e.g. 1 = About, 2 = Marina, 3 = Contact). */
  termId: number;
  lang: Locale;
  /** Heading above the questions. */
  title: string;
  fallback?: ReactNode;
}) {
  const items = await getFaqs(termId, lang);
  if (!items?.length) return <>{fallback}</>;

  return (
    <Faq
      title={title}
      // drp-view marks the section: its questions and answers come from Drupal.
      className="drp-view"
      items={items.map((item) => ({ question: item.question, answer: "", answerHtml: item.answer }))}
    />
  );
}

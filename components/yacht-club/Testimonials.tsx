import { container } from "@/components/ui";
import Reviews, { type Review } from "@/components/yacht-club/Reviews";
import Stats from "@/components/yacht-club/Stats";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getTestimonies } from "@/lib/testimonies";

import { FOOTER_BLOCK_IDS } from "@/lib/drupalBlock";
import DrupalBlock from "@/components/DrupalBlock";

/** The slider shows at most this many reviews. */
const MAX_REVIEWS = 5;

/**
 * "Visitors' Experience" review slider (up to 5) and the club figures underneath.
 * The reviews come from the Drupal "Testimonies" content type (oldest first);
 * the built-in reviews (yachtClub.reviews.items) are shown when there are none
 * or Drupal can't be reached. The figures come from yachtClub.stats in the
 * dictionaries (value, suffix, label).
 */
export default async function Testimonials({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.yachtClub;
  const fromDrupal = await getTestimonies(lang, MAX_REVIEWS);
  const items: Review[] = fromDrupal.length
    ? fromDrupal.map((item) => ({ name: item.name, title: item.title, rating: item.rating, text: item.text }))
    : t.reviews.items;

  return (
    // drp-view marks the section when its reviews come from Drupal.
    <section className={`bg-linear-to-b from-navy-deep to-navy-deep/0 py-16 lg:py-24 ${fromDrupal.length ? "drp-view" : ""}`}>
      <div className={container}>
        <Reviews
          title={t.reviews.title}
          text={t.reviews.text}
          items={items}
          labels={{
            previous: dict.common.previous,
            next: dict.common.next,
            rating: dict.common.ratingLabel,
            counter: dict.common.imageCounter,
          }}
        />

          <DrupalBlock
            id={FOOTER_BLOCK_IDS.testiStats}
            lang={lang}
            fallback={
              <div>
                <Stats stats={t.stats} />
              </div>
            }
          />        

        
      </div>
    </section>
  );
}

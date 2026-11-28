import Image from "next/image";
import CountUp from "@/components/CountUp";
import { DineIcon, ShopIcon } from "@/components/icons";
import { CafeIcon } from "@/components/marina-walk/icons";
import { container } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionaries";
import type { OutletCounts } from "@/lib/outlets";

/** Icon for each figure, in the same order as marinaWalk.overview.stats. */
const statIcons = [DineIcon, CafeIcon, ShopIcon];

/** Outlets term (English name, lower case) counted for each figure, same order. */
const statTerms = ["restaurants", "cafes", "shops"];

/** 5 -> "05+", like the design; none -> "0". */
const formatCount = (count: number) => (count > 0 ? `${String(count).padStart(2, "0")}+` : "0");

/**
 * Photo of the promenade, a short introduction and the Marina Walk figures
 * (restaurants, cafes, shops) on frosted cards. The same photo, faded, runs
 * behind the whole section as in the design.
 *
 * The figures are the number of published Outlets in Drupal for each Outlets
 * term (lib/outlets.ts). Without Drupal they fall back to the dictionary values.
 */
export default function Overview({ dict, counts }: { dict: Dictionary; counts?: OutletCounts | null }) {
  const t = dict.marinaWalk.overview;

  return (
    <section className="relative isolate overflow-hidden py-14 lg:py-20">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image src="/images/marina-walk/promenade.jpg" alt="" fill sizes="100vw" className="object-cover opacity-25 blur-[2px]" />
        <div className="absolute inset-0 bg-linear-to-b from-navy-deep via-navy-deep/40 to-navy-deep" />
      </div>

      <div className={`${container} grid items-start gap-10 lg:grid-cols-[minmax(0,618fr)_minmax(0,650fr)] lg:gap-10`}>
        <div className="relative aspect-[618/413] overflow-hidden rounded-lg shadow-2xl shadow-black/30">
          <Image
            src="/images/marina-walk/promenade.jpg"
            alt={t.imageAlt}
            fill
            sizes="(min-width: 1024px) 618px, 100vw"
            className="object-cover"
          />
        </div>

        <div>
          <p className="text-lg leading-[1.7]">{t.text}</p>
          <dl className="mt-10 grid grid-cols-3 gap-3 sm:gap-6">
            {t.stats.map((stat, index) => {
              const Icon = statIcons[index] ?? DineIcon;
              return (
                <div
                  key={stat.label}
                  className="flex flex-col items-center rounded-lg border border-white/10 bg-teal/20 px-2 py-5 text-center shadow-[0_10px_30px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md sm:py-6"
                >
                  <Icon className="h-9 w-auto text-gold sm:h-10" />
                  <dd dir="ltr" className="order-2 mt-2 text-2xl font-bold text-teal sm:text-[30px]">
                    <CountUp value={counts ? formatCount(counts[statTerms[index]] ?? 0) : stat.value} />
                  </dd>
                  <dt className="order-3 text-base sm:text-xl">{stat.label}</dt>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}

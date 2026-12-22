import Image from "next/image";
import { button, container } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionaries";

type MarinaCard = {
  title: string;
  paragraphs?: string[];
  /** Numbered steps under the text (e.g. how to book a berth). */
  steps?: string[];
  button?: string;
  href?: string;
  /** Photo in public/images/marina (without .jpg). */
  image: string;
  imageAlt: string;
  /** Show the whole picture instead of filling the frame (e.g. a map). */
  contain?: boolean;
};

/** Card looks, in a checkerboard: outlined navy, teal / teal, outlined navy. */
const looks = [
  {
    card: "border border-teal/70 bg-linear-to-b from-navy-soft to-navy",
    body: "sm:px-6 sm:py-8",
    text: "mt-5",
    button: button.glass,
  },
  { card: "bg-teal", body: "sm:px-9 sm:py-6", text: "mt-3", button: button.outline },
];
const pattern = [0, 1, 1, 0];

/**
 * The cards under the hero (marina.cards.items in the dictionaries): berthing,
 * berthing map, M/Y JYC and Rivamare, two per row on large screens.
 */
export default function MarinaCards({ dict }: { dict: Dictionary; contactHref?: string }) {
  const cards = dict.marina.cards.items as MarinaCard[];

  return (
    <section className="pb-16 lg:pb-28">
      <div className={`${container} grid gap-8 lg:grid-cols-2 lg:gap-16`}>
        {cards.map((card, index) => {
          const look = looks[pattern[index % pattern.length]];
          const external = card.href?.startsWith("http");
          return (
            <article
              key={card.title}
              className={`flex flex-col overflow-hidden rounded-[20px] shadow-2xl shadow-black/30 ${look.card}`}
            >
              <div className="relative aspect-[620/330]">
                <Image
                  src={`/images/marina/${card.image}.jpg`}
                  alt={card.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className={card.contain ? "bg-[#efe3c8] object-contain" : "object-cover"}
                />
              </div>
              <div className={`flex flex-1 flex-col items-start p-6 ${look.body}`}>
                <h2 className="text-2xl font-bold leading-snug sm:text-[32px]">{card.title}</h2>
                <div className={`${look.text} flex-1 space-y-4 leading-relaxed sm:text-[17px]`}>
                  {card.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {card.steps && (
                    <ol className="list-decimal space-y-1 ps-6 font-semibold">
                      {card.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
                {card.button && card.href && (
                  <a
                    href={card.href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`${look.button} mt-6 text-sm`}
                  >
                    {card.button}
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

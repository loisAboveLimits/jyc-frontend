import { ACADEMY_BOOKING_URL } from "@/components/academy/links";
import { button, container } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionaries";

/**
 * Card of "A Sanctuary For Every Watersports Enthusiast": navy, fading to teal while
 * hovered (the teal card in the design is the hover state). The navy gradient sits on
 * a layer behind the content and fades out, since gradients can't animate.
 * Exported so the same classes can be used in the Drupal copy of this section.
 */
export const sanctuaryCard =
  "group relative isolate flex flex-col rounded-[20px] border border-teal/60 bg-teal p-4 pt-10 shadow-xl shadow-black/25 transition-[border-color] duration-500 hover:border-teal sm:px-4 sm:last:col-span-2 lg:last:col-span-1 before:absolute before:inset-0 before:-z-10 before:rounded-[19px] before:bg-linear-to-b before:from-[#1b4f63] before:to-[#123a50] before:transition-opacity before:duration-500 before:ease-out hover:before:opacity-0 motion-reduce:before:transition-none";

/** "A Sanctuary For Every Watersports Enthusiast": three cards that turn teal on hover. */
export default function Sanctuary({ dict }: { dict: Dictionary }) {
  const t = dict.academy.sanctuary;

  return (
    <section className="py-16 lg:py-24">
      <div className={container}>
        <h2 className="text-3xl font-bold leading-tight text-gold sm:text-[40px]">{t.title}</h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">{t.text}</p>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {t.items.map((item) => {
            return (
              <li key={item.title} className={sanctuaryCard}>
                <h3 className="max-w-[18ch] px-3 text-xl font-semibold leading-snug sm:text-2xl">{item.title}</h3>
                <p className="mt-4 flex-1 px-3 text-lg leading-relaxed text-white/90 xl:text-xl">{item.text}</p>
                <a
                  href={ACADEMY_BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t.button}: ${item.title}`}
                  className={`${button.cardGlass} mt-10 w-full`}
                >
                  {t.button}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

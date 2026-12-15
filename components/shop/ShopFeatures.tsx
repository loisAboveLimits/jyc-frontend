import Image from "next/image";
import { PinIcon } from "@/components/icons";
import { container } from "@/components/ui";

export type FeaturedShop = {
  name: string;
  location: string;
  /** Opening hours, one line each (e.g. weekdays, then weekend if different). */
  hours: string[];
  text: string;
  image: string;
  imageAlt?: string;
  /** Photo comes from Drupal (served as is, not resized by Next). */
  remote?: boolean;
};

/**
 * Highlighted shops at the top of the Shop page: text beside a large photo,
 * the photo switching sides on every row. On phones the photo comes first.
 */
export default function ShopFeatures({ shops }: { shops: FeaturedShop[] }) {
  if (!shops.length) return null;

  return (
    <section className="py-14 lg:py-16">
      <div className={`${container} space-y-14 lg:space-y-10`}>
        {shops.map((shop, index) => {
          const photoFirst = index % 2 === 1;
          return (
            <article
              key={`${shop.name}-${index}`}
              className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14"
            >
              <div
                className={`relative aspect-[675/420] overflow-hidden rounded-2xl shadow-xl shadow-black/30 ${
                  photoFirst ? "" : "lg:order-2"
                }`}
              >
                <Image
                  src={shop.image}
                  alt={shop.imageAlt ?? ""}
                  fill
                  unoptimized={shop.remote}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className={photoFirst ? "" : "lg:order-1"}>
                <h2 className="text-3xl font-bold leading-tight text-teal sm:text-[40px]">{shop.name}</h2>
                {shop.location && (
                  <p className="mt-3 flex items-center gap-2 text-gold">
                    <PinIcon className="h-3.5 w-auto shrink-0" />
                    {shop.location}
                  </p>
                )}
                {shop.hours.map((line) => (
                  <p key={line} className="mt-1 font-bold">
                    {line}
                  </p>
                ))}
                <p className="mt-3 max-w-xl leading-[1.9] text-white/95 sm:text-[17px]">{shop.text}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

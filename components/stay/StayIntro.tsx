import Image from "next/image";
import Link from "next/link";
import { ReserveIcon } from "@/components/marina-walk/icons";
import { button, container } from "@/components/ui";

export type StayBlock = { title: string; text: string; image: string; imageAlt: string };

/** Title, text and "Book a room" for one column. */
function Copy({ block, book, href }: { block: StayBlock; book: string; href: string }) {
  const external = /^https?:\/\//.test(href);
  return (
    <div>
      <h2 className="text-3xl font-bold leading-tight text-teal sm:text-[40px]">{block.title}</h2>
      <p className="mt-3 leading-[1.9] text-white/95 sm:text-[17px]">{block.text}</p>
      <Link
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`${button.frost} mt-5 gap-5 text-[15px]`}
      >
        {book}
        <span className="sr-only">: {block.title}</span>
        <ReserveIcon className="size-5 shrink-0" />
      </Link>
    </div>
  );
}

function Photo({ block, className, sizes }: { block: StayBlock; className: string; sizes: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-xl shadow-black/30 ${className}`}>
      <Image src={block.image} alt={block.imageAlt} fill sizes={sizes} className="object-cover" />
    </div>
  );
}

/**
 * "The Jeddah EDITION / Where the city meets the sea / Stay with us": three
 * columns of text and photos. The middle column starts with its photo, so the
 * three photos are staggered like the design; on phones it's one column.
 */
export default function StayIntro({
  blocks,
  book,
  href,
}: {
  /** Exactly three: left, middle, right. */
  blocks: [StayBlock, StayBlock, StayBlock];
  book: string;
  href: string;
}) {
  const [left, middle, right] = blocks;
  const sizes = "(min-width: 1024px) 30vw, 100vw";

  return (
    <section className="py-16 lg:py-28">
      <div className={`${container} grid gap-12 lg:grid-cols-[minmax(0,399fr)_minmax(0,418fr)_minmax(0,430fr)] lg:gap-x-10`}>
        <div className="flex flex-col gap-8">
          <Copy block={left} book={book} href={href} />
          <Photo block={left} sizes={sizes} className="aspect-[399/539]" />
        </div>
        <div className="flex flex-col gap-8">
          <Photo block={middle} sizes={sizes} className="aspect-[400/505] lg:me-4" />
          <Copy block={middle} book={book} href={href} />
        </div>
        <div className="flex flex-col gap-8">
          <Copy block={right} book={book} href={href} />
          <Photo block={right} sizes={sizes} className="aspect-[430/539]" />
        </div>
      </div>
    </section>
  );
}

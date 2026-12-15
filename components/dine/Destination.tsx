import Image from "next/image";

/** Full-width photo band with a gold quote ("… Fast Becoming a Dining Destination"). */
export default function Destination({ quote, image }: { quote: string; image: string }) {
  return (
    <section className="relative isolate overflow-hidden py-24 sm:py-32 lg:py-36">
      <Image src={image} alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-navy/70" />
      <blockquote className="mx-auto max-w-3xl px-5 text-center font-display text-3xl font-bold leading-snug text-gold sm:text-[40px] lg:text-[44px]">
        <p className="font-display">{quote}</p>
      </blockquote>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { button, container } from "@/components/ui";

/** "Host an event": photo on the far side, fading into navy behind the text, and a button. */
export function HostEvent({
  title,
  text,
  cta,
  href,
  image,
}: {
  title: string;
  text: string;
  cta: string;
  href: string;
  image: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-deep">
      <div className="absolute inset-y-0 end-0 -z-20 w-full lg:w-[68%]">
        <Image src={image} alt="" fill sizes="(min-width: 1024px) 68vw, 100vw" className="object-cover object-[70%_center]" />
      </div>
      {/* Navy behind the text, fading into the photo */}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy-deep from-30% via-navy-deep/80 via-50% to-navy-deep/30 rtl:bg-linear-to-l" />

      <div className={`${container} py-12 sm:py-14`}>
        <h2 className="text-3xl font-bold leading-tight sm:text-[40px]">{title}</h2>
        <p className="mt-4 max-w-lg leading-relaxed sm:text-[17px]">{text}</p>
        <Link href={href} className={`${button.teal} mt-8 min-w-56 text-base font-bold`}>
          {cta}
        </Link>
      </div>
    </section>
  );
}

/** "Explore the best of Jeddah": photo on the near side fading into slate, text beside it. */
export function ExploreJeddah({ title, text, image }: { title: string; text: string; image: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#33505a]">
      <div className="absolute inset-y-0 start-0 -z-20 w-full lg:w-[42%]">
        <Image src={image} alt="" fill sizes="(min-width: 1024px) 42vw, 100vw" className="object-cover" />
      </div>
      {/* Phones: slate over the photo. Desktop: the photo fades into slate. */}
      <div className="absolute inset-0 -z-10 bg-[#33505a]/80 lg:hidden" />
      <div className="absolute inset-y-0 start-0 -z-10 hidden w-[42%] bg-linear-to-r from-transparent from-40% to-[#33505a] rtl:bg-linear-to-l lg:block" />

      <div className={`${container} grid py-10 lg:grid-cols-[38%_1fr] lg:py-6`}>
        <div className="lg:col-start-2">
          <h2 className="text-3xl font-bold leading-tight text-teal sm:text-[40px]">{title}</h2>
          <p className="mt-4 max-w-3xl leading-relaxed sm:text-[17px]">{text}</p>
        </div>
      </div>
    </section>
  );
}

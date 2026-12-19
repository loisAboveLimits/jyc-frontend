import Image from "next/image";
import { ACADEMY_BOOKING_URL } from "@/components/academy/links";
import { button, container } from "@/components/ui";
import { getCourses } from "@/lib/courses";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

// Built-in photos, in the same order as academy.courses.items in the dictionaries.
const photos = ["youth", "adult", "powerboats", "shore-based", "lifeguard", "corporate"];

type Course = {
  title: string;
  text: string;
  image: string;
  imageAlt: string;
  /** The photo comes from Drupal: load it as it is. */
  remote: boolean;
  href: string;
};

/**
 * "Find a course": a card per course; a card turns teal while hovered.
 * The courses come from the Drupal "Courses" content type (oldest first:
 * title, field_content, field_main_image, field_booking_link). Without
 * courses in Drupal (or when Drupal can't be reached) the built-in ones
 * (academy.courses.items) are shown.
 */
export default async function Courses({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.academy.courses;
  const fromDrupal = await getCourses(lang);

  const courses: Course[] = fromDrupal.length
    ? fromDrupal.map((course, index) => ({
        title: course.title,
        text: course.text,
        // No photo in Drupal: borrow one of the built-in course photos.
        image: course.image?.url ?? `/images/academy/course-${photos[index % photos.length]}.jpg`,
        imageAlt: course.image?.alt ?? "",
        remote: Boolean(course.image),
        href: course.bookingLink || ACADEMY_BOOKING_URL,
      }))
    : t.items.map((course, index) => ({
        title: course.title,
        text: course.text,
        image: `/images/academy/course-${photos[index]}.jpg`,
        imageAlt: course.imageAlt,
        remote: false,
        href: ACADEMY_BOOKING_URL,
      }));

  return (
    // drp-view marks the section when its courses come from Drupal.
    <section className={`pb-16 pt-4 lg:pb-28 ${fromDrupal.length ? "drp-view" : ""}`}>
      <div className={container}>
        <h2 className="text-3xl font-bold text-teal sm:text-[36px] lg:ps-5">{t.title}</h2>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16">
          {courses.map((course, index) => {
            const external = /^https?:\/\//i.test(course.href);
            return (
              <li
                key={`${course.title}-${index}`}
                // Navy card that fades to teal while hovered (the teal card in the design is the hover state).
                // The navy gradient sits on a layer behind the content and fades out, since gradients can't animate.
                className="group @container relative isolate flex flex-col rounded-[14px] bg-teal px-5 pt-5 shadow-xl shadow-black/25 before:absolute before:inset-0 before:-z-10 before:rounded-[14px] before:bg-linear-to-b before:from-[#173a54] before:to-[#122f47] before:transition-opacity before:duration-500 before:ease-out hover:before:opacity-0 motion-reduce:before:transition-none"
              >
                {/* Title and button side by side on wide cards, stacked on narrow ones */}
                <div className="flex flex-col items-start gap-3 ps-1 @[21rem]:flex-row @[21rem]:items-center @[21rem]:justify-between">
                  <h3 className="text-xl font-semibold sm:text-[21px]">{course.title}</h3>
                  <a
                    href={course.href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    aria-label={`${t.button}: ${course.title}`}
                    className={`${button.cardGlass} min-h-10 shrink-0 px-6 text-[15px]`}
                  >
                    {t.button}
                  </a>
                </div>
                <p className="mt-4 flex-1 ps-1 text-sm leading-relaxed text-white/90">{course.text}</p>
                <div className="relative mt-6 aspect-[371/248] overflow-hidden rounded-t-xl">
                  <Image
                    src={course.image}
                    alt={course.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                    unoptimized={course.remote}
                    className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

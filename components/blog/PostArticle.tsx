import Link from "next/link";
import LightboxGallery from "@/components/about/LightboxGallery";
import PostCard from "@/components/blog/PostCard";
import DrupalHtml from "@/components/DrupalHtml";
import PageHero from "@/components/PageHero";
import { container } from "@/components/ui";
import { ChevronLeftIcon } from "@/components/icons";
import { type BlogArticle, blogPagePath, formatPostDate, getRelatedPosts } from "@/lib/blog";
import type { Dictionary } from "@/lib/dictionaries";
import { localizedHref, type Locale } from "@/lib/i18n";

/**
 * Styles for the post's HTML (written in Drupal): paragraphs, headings,
 * lists, links and quotes. The HTML's top-level elements are direct children
 * of this box (DrupalHtml adds no wrapper), so space-y spaces them.
 */
const prose = [
  "max-w-4xl space-y-6 text-lg leading-relaxed text-white/90 sm:text-xl sm:leading-[1.8]",
  "[&_h2]:pt-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-gold sm:[&_h2]:text-3xl",
  "[&_h3]:pt-2 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-white sm:[&_h3]:text-2xl",
  "[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:ps-6 [&_li]:marker:text-teal",
  "[&_strong]:font-semibold [&_strong]:text-white",
  "[&_a]:text-teal [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-gold",
  "[&_blockquote]:border-s-4 [&_blockquote]:border-gold [&_blockquote]:ps-5 [&_blockquote]:italic",
  "[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-2xl",
].join(" ");

/**
 * A single blog post: banner (the post photo) with breadcrumb, title and
 * date, then the text, the photo gallery (opens full-screen), then four
 * related posts.
 */
export default async function PostArticle({ post, lang, dict }: { post: BlogArticle; lang: Locale; dict: Dictionary }) {
  const t = dict.blogs;
  const related = await getRelatedPosts(post.slug, lang);
  const blogsHref = localizedHref(lang, blogPagePath(1));

  return (
    <main className="flex-1">
      <PageHero
        lang={lang}
        breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
        parents={[{ label: dict.nav.blogs, href: blogsHref }]}
        title={post.title}
        date={{ dateTime: post.date, label: formatPostDate(post.date, lang), prefix: t.publishedOn }}
        image={post.image}
        imageRemote={post.remote}
        compact
        className={post.fromDrupal ? "drp-view" : undefined}
      />

      {/* drp-view marks the post's text and gallery when they come from Drupal */}
      <article className={`pb-16 pt-4 lg:pb-24 ${post.fromDrupal ? "drp-view" : ""}`}>
        <div className={container}>
          <div className={prose}>
            <DrupalHtml html={post.body} />
          </div>

          {post.gallery.length > 0 && (
            <LightboxGallery
              tiles={post.gallery.map((image) => ({ ...image, className: "aspect-[4/3] rounded-2xl" }))}
              unoptimized={post.gallery.some((image) => image.remote)}
              gridClassName="mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3"
              labels={{
                open: dict.common.openImage,
                close: dict.common.close,
                previous: dict.common.previous,
                next: dict.common.next,
                counter: dict.common.imageCounter,
              }}
            />
          )}

          <Link
            href={blogsHref}
            className="mt-12 inline-flex items-center gap-2 font-semibold text-teal transition-colors hover:text-gold"
          >
            <ChevronLeftIcon className="size-4 rtl:rotate-180" />
            {t.back}
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section
          aria-labelledby="related-posts"
          className={`border-t border-white/10 py-16 lg:py-24 ${related.some((item) => item.fromDrupal) ? "drp-view" : ""}`}
        >
          <div className={container}>
            <h2 id="related-posts" className="text-3xl font-bold text-gold sm:text-[40px]">
              {t.related}
            </h2>
            <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
              {related.map((item) => (
                <li key={item.slug}>
                  <PostCard post={item} lang={lang} readMore={dict.common.readMore} headingLevel="h3" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}

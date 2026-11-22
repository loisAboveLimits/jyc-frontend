import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import BlogList from "@/components/blog/BlogList";
import { blogPagePath, getPageCount } from "@/lib/blog";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, type Locale, localizedHref, locales } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; page: string }> };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

/**
 * The blog list pages that exist at build time are built ahead of time; pages
 * added later (more posts in Drupal) are rendered when first visited.
 */
export async function generateStaticParams() {
  const params = await Promise.all(
    locales.map(async (lang) => {
      const count = await getPageCount(lang);
      return Array.from({ length: count }, (_, index) => ({ lang, page: String(index + 1) }));
    }),
  );
  return params.flat();
}

/** "2" → 2; anything that is not a page that exists → null. */
async function parsePage(value: string, lang: Locale): Promise<number | null> {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1 || String(page) !== value) return null;
  return page <= (await getPageCount(lang)) ? page : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, page: value } = await params;
  if (!isLocale(lang)) return {};
  const page = await parsePage(value, lang);
  if (page === null) return {};
  const dict = await getDictionary(lang);
  const path = blogPagePath(page);
  return {
    title: `${dict.nav.blogs} – ${dict.blogs.pagination.page.replace("{page}", String(page))}`,
    alternates: {
      canonical: localizedHref(lang, path),
      languages: { en: localizedHref("en", path), ar: localizedHref("ar", path) },
    },
  };
}

/** Page 2, 3… of the blog list. /blogs/page/1 sends visitors to /blogs. */
export default async function BlogsListPage({ params }: Props) {
  const { lang, page: value } = await params;
  if (!isLocale(lang)) notFound();
  const page = await parsePage(value, lang);
  if (page === null) notFound();
  if (page === 1) permanentRedirect(localizedHref(lang, blogPagePath(1)));
  return <BlogList lang={lang} dict={await getDictionary(lang)} page={page} />;
}

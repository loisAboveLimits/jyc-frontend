import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostArticle from "@/components/blog/PostArticle";
import { blogPostPath, getPost, getPosts } from "@/lib/blog";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale, localizedHref, locales } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

// Needs the language from the URL before rendering (see app/[lang]/page.tsx).
export const instant = false;

/**
 * Posts that exist at build time are built ahead of time, in both languages;
 * posts added in Drupal later are rendered when first visited.
 */
export async function generateStaticParams() {
  const params = await Promise.all(
    locales.map(async (lang) => (await getPosts(lang)).map((post) => ({ lang, slug: post.slug }))),
  );
  return params.flat();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const post = await getPost(slug, lang);
  if (!post) return {};
  const path = blogPostPath(slug);
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { type: "article", publishedTime: post.date, images: [post.image] },
    alternates: {
      canonical: localizedHref(lang, path),
      languages: { en: localizedHref("en", path), ar: localizedHref("ar", path) },
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const post = await getPost(slug, lang);
  if (!post) notFound();
  return <PostArticle post={post} lang={lang} dict={await getDictionary(lang)} />;
}

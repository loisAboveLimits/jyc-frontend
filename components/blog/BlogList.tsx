import PostCard from "@/components/blog/PostCard";
import Pagination from "@/components/blog/Pagination";
import DrupalHero from "@/components/DrupalHero";
import PageHero from "@/components/PageHero";
import { container } from "@/components/ui";
import { PAGE_NODE_IDS } from "@/lib/banners";
import { getPageCount, getPostsPage } from "@/lib/blog";
import type { Dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

/**
 * One page of the blog list: banner, a grid of up to 9 posts (from Drupal,
 * newest first), and the page numbers.
 */
export default async function BlogList({ lang, dict, page }: { lang: Locale; dict: Dictionary; page: number }) {
  const t = dict.blogs;
  const [posts, pageCount] = await Promise.all([getPostsPage(page, lang), getPageCount(lang)]);

  return (
    <main className="flex-1">
      {/* Banners from the Drupal "Blogs" page; the built-in banner if there are none */}
      <DrupalHero
        nodeId={PAGE_NODE_IDS.blogs}
        lang={lang}
        dict={dict}
        breadcrumb={{ current: dict.nav.blogs }}
        fallback={
          <PageHero
            lang={lang}
            breadcrumb={{ home: dict.common.breadcrumbHome, label: dict.common.breadcrumbLabel }}
            crumb={dict.nav.blogs}
            title={t.title}
            image="/images/blogs/banner.jpg"
            compact
          />
        }
      />

      {/* drp-view marks the list when its posts come from Drupal */}
      <section className={`pb-20 lg:pb-28 ${posts.some((post) => post.fromDrupal) ? "drp-view" : ""}`}>
        <div className={container}>
          <h2 className="sr-only">{t.listTitle}</h2>
          <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-[clamp(2.5rem,6vw,6rem)] lg:gap-y-24 xl:px-8">
            {posts.map((post, index) => (
              <li key={post.slug}>
                <PostCard post={post} lang={lang} readMore={dict.common.readMore} priority={index < 3} />
              </li>
            ))}
          </ul>

          <Pagination lang={lang} current={page} total={pageCount} labels={t.pagination} />
        </div>
      </section>
    </main>
  );
}

import { NextResponse, type NextRequest } from "next/server";
import { getDictionary } from "@/lib/dictionaries";
import { isLocale } from "@/lib/i18n";
import { getSearchIndex, searchIndex } from "@/lib/search";

/**
 * Site search, used by the search popup in the header.
 *
 *   GET /api/search?q=sailing+course&lang=en
 *   -> { query, results: [{ title, path, url, hits: [{ parts, url }] }] }
 *
 * Each `url` opens the page scrolled to the words, highlighted
 * (/academy#:~:text=sailing%20course).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const langParam = params.get("lang") ?? "en";
  const lang = isLocale(langParam) ? langParam : "en";

  if (query.length < 2) return NextResponse.json({ query, results: [] });

  const pages = await getSearchIndex(siteOrigin(request), lang);
  const home = lang === "ar" ? "/ar" : "/";
  const homeTitle = (await getDictionary(lang)).nav.home;
  const results = searchIndex(pages, query).map((r) => (r.path === home ? { ...r, title: homeTitle } : r));

  return NextResponse.json(
    { query, results },
    { headers: { "cache-control": "private, max-age=60" } },
  );
}

/**
 * Where the site's pages are read from. Locally: the address in the browser.
 * Otherwise a known address (SEARCH_ORIGIN, NEXT_PUBLIC_SITE_URL or the
 * Vercel addresses), so a forged Host header cannot point the crawler elsewhere.
 */
function siteOrigin(request: NextRequest): string {
  const own = request.nextUrl;
  if (["localhost", "127.0.0.1", "[::1]"].includes(own.hostname)) return own.origin;

  const configured = process.env.SEARCH_ORIGIN ?? process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHosts = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  if (vercelHosts.includes(own.host) || (configured && new URL(configured).host === own.host)) return own.origin;
  if (configured) return new URL(configured).origin;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return own.origin;
}

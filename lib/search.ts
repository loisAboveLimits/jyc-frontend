import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/lib/i18n";

/**
 * Site search.
 *
 * The index is built from the site's own pages, exactly as visitors see them:
 * starting at the home page (/ or /ar), every internal link of the same
 * language is followed and the text inside <main> is collected (header,
 * footer, menus and popups are left out). So everything on the site is
 * searchable, whether it comes from Drupal or from the built-in texts, and
 * new pages are found as soon as something links to them.
 *
 * The index is cached for an hour (tag "search-index", also refreshed by
 * /api/revalidate).
 */

export type SearchBlock = { text: string; heading: boolean };
export type SearchPage = { path: string; title: string; blocks: SearchBlock[] };

/** Part of a snippet; `hit` parts are the matched words. */
export type SnippetPart = { text: string; hit: boolean };
export type SearchHit = { parts: SnippetPart[]; url: string; heading: boolean };
export type SearchResult = { path: string; title: string; url: string; hits: SearchHit[] };

const MAX_PAGES = 150;
const CONCURRENCY = 4;
const PAGE_TIMEOUT_MS = 20_000;
const MAX_RESULTS = 20;
const HITS_PER_PAGE = 3;

// ---------------------------------------------------------------------------
// Building the index
// ---------------------------------------------------------------------------

/** All searchable pages of one language. Never throws (an empty list on failure). */
export async function getSearchIndex(origin: string, lang: Locale): Promise<SearchPage[]> {
  "use cache";
  cacheTag("search-index");

  const pages = await crawl(origin, lang).catch(() => [] as SearchPage[]);
  // A failed crawl (e.g. the server was still starting) is retried soon.
  if (pages.length > 1) {
    cacheLife("hours");
  } else {
    cacheLife("minutes");
  }
  return pages;
}

async function crawl(origin: string, lang: Locale): Promise<SearchPage[]> {
  const start = lang === "ar" ? "/ar" : "/";
  const seen = new Set<string>([start]);
  const queue = [start];
  const pages: SearchPage[] = [];

  const worker = async () => {
    while (queue.length > 0) {
      const path = queue.shift()!;
      const html = await fetchPage(origin + path);
      if (!html) continue;

      const page = parsePage(path, html);
      if (page.blocks.length > 0) pages.push(page);

      for (const link of findLinks(html, lang)) {
        if (seen.size >= MAX_PAGES) break;
        if (!seen.has(link)) {
          seen.add(link);
          queue.push(link);
        }
      }
    }
  };

  // Workers pick up links as they are found; repeat until nothing is left.
  while (queue.length > 0) {
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  }

  // Text shown on many pages (teasers of blog posts, shared sections) is kept
  // on one page only, the shortest address (e.g. /blogs), so a search does not
  // list every page that merely links to the content.
  const shared = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const page of pages) {
    for (const block of page.blocks) {
      const key = block.text.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
      const owner = shared.get(key);
      if (!owner || page.path.length < owner.length || (page.path.length === owner.length && page.path < owner)) {
        shared.set(key, page.path);
      }
    }
  }
  for (const page of pages) {
    page.blocks = page.blocks.filter((block) => {
      const key = block.text.toLowerCase();
      return (counts.get(key) ?? 0) < 3 || shared.get(key) === page.path;
    });
  }

  // Stable order: home first, then alphabetical.
  return pages.sort((a, b) => (a.path === start ? -1 : b.path === start ? 1 : a.path.localeCompare(b.path)));
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { accept: "text/html", "x-jyc-search": "1" },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      redirect: "follow",
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return null;
    return await response.text();
  } catch {
    return null;
  }
}

/** Internal links of the same language, without query string or #hash. */
function findLinks(html: string, lang: Locale): string[] {
  const links = new Set<string>();
  for (const match of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi)) {
    let href = decodeEntities(match[1]);
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    href = href.replace(/[?#].*$/, "");
    if (href.length > 1) href = href.replace(/\/+$/, "");
    if (/^\/(api|_next|en)(\/|$)/.test(href)) continue;
    if (/\.[a-z0-9]{2,5}$/i.test(href)) continue; // files: .pdf, .jpg, …
    const isArabic = href === "/ar" || href.startsWith("/ar/");
    if (isArabic !== (lang === "ar")) continue;
    links.add(href);
  }
  return [...links];
}

function parsePage(path: string, html: string): SearchPage {
  const rawTitle = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  // "About Us | JYC" -> "About Us"
  const title = rawTitle.includes(" | ") ? rawTitle.slice(0, rawTitle.lastIndexOf(" | ")) : rawTitle;

  // The page content, plus any parts that were streamed in later
  // (<div hidden id="S:…"> at the end of the page, moved into place by script).
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? "";
  const streamed = [...html.matchAll(/<div hidden id="S:[^"]*">([\s\S]*?)(?=<script)/gi)]
    .map((m) => m[1].replace(/<(header|footer|nav)\b[\s\S]*?<\/\1>/gi, " "))
    .join("\n");

  const blocks: SearchBlock[] = [];
  const known = new Set<string>();
  for (const block of textBlocks(main + "\n" + streamed)) {
    const key = block.text.toLowerCase();
    if (known.has(key)) continue; // repeated text (sliders, tickers) only once
    known.add(key);
    blocks.push(block);
  }
  return { path, title: title || path, blocks };
}

const HEADING_MARK = "\u0001";

function textBlocks(html: string): SearchBlock[] {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|svg|template|noscript|dialog|button|select|form|iframe)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<h[1-3]\b[^>]*>/gi, `\n${HEADING_MARK}`)
    .replace(/<\/?(p|h[1-6]|li|ul|ol|div|section|article|aside|header|footer|blockquote|figure|figcaption|dt|dd|dl|tr|td|th|table|br|hr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  const blocks: SearchBlock[] = [];
  for (const line of decodeEntities(text).split("\n")) {
    const heading = line.includes(HEADING_MARK);
    const clean = line.replaceAll(HEADING_MARK, "").replace(/\s+/g, " ").trim();
    if (clean.length >= 2 && /[\p{L}\p{N}]/u.test(clean)) blocks.push({ text: clean, heading });
  }
  return blocks;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", copy: "©", reg: "®",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole;
  });
}

// ---------------------------------------------------------------------------
// Searching
// ---------------------------------------------------------------------------

/**
 * Lower-case, without accents or Arabic diacritics/tatweel, with the Arabic
 * letter variants unified (أ إ آ -> ا, ى -> ي, ة -> ه). `map[i]` is the
 * position in the original text of normalised character i.
 */
function normalise(text: string): { text: string; map: number[] } {
  let out = "";
  const map: number[] = [];
  let i = 0;
  for (const char of text) {
    let c = char.normalize("NFD").replace(/[\p{M}ـ]/gu, "").toLowerCase();
    if (c === "أ" || c === "إ" || c === "آ" || c === "ٱ") c = "ا";
    else if (c === "ى") c = "ي";
    else if (c === "ة") c = "ه";
    else if (/\s/.test(c)) c = " ";
    for (const part of c) {
      out += part;
      map.push(i);
    }
    i += char.length;
  }
  return { text: out, map };
}

export function normaliseQuery(query: string): string {
  return normalise(query).text.replace(/\s+/g, " ").trim();
}

type Match = { start: number; end: number }; // in the original text

function findAll(haystack: string, needle: string): number[] {
  const found: number[] = [];
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) found.push(at);
  return found;
}

/** Matches of the query in one block, or null. Score: phrase > all words. */
function matchBlock(text: string, phrase: string, words: string[]): { score: number; matches: Match[] } | null {
  const norm = normalise(text);
  const toOriginal = (from: number, length: number): Match => ({
    start: norm.map[from],
    end: from + length < norm.map.length ? norm.map[from + length] : text.length,
  });

  const phraseAt = findAll(norm.text, phrase);
  if (phraseAt.length > 0) {
    return { score: 3, matches: phraseAt.map((at) => toOriginal(at, phrase.length)) };
  }
  if (words.length < 2) return null;
  const matches: Match[] = [];
  for (const word of words) {
    const at = findAll(norm.text, word);
    if (at.length === 0) return null;
    matches.push(...at.map((a) => toOriginal(a, word.length)));
  }
  return { score: 1, matches: matches.sort((a, b) => a.start - b.start) };
}

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

/** Grow a match to whole words (text fragments only match whole words). */
function wholeWords(text: string, m: Match): Match {
  let { start, end } = m;
  while (start > 0 && isWordChar(text[start - 1])) start--;
  while (end < text.length && isWordChar(text[end])) end++;
  return { start, end };
}

const encodeFragment = (text: string) =>
  encodeURIComponent(text).replace(/-/g, "%2D").replace(/'/g, "%27");

/**
 * Link to the page that scrolls to and highlights the words
 * (a "text fragment": /about#:~:text=sailing%20courses).
 */
function fragmentUrl(path: string, text: string, matches: Match[]): string {
  const first = wholeWords(text, matches[0]);
  const last = wholeWords(text, matches[matches.length - 1]);
  if (last.end <= first.end || last.end - first.start > 300) {
    return `${path}#:~:text=${encodeFragment(text.slice(first.start, first.end))}`;
  }
  // Several words: from the first one to the last one.
  return `${path}#:~:text=${encodeFragment(text.slice(first.start, first.end))},${encodeFragment(text.slice(last.start, last.end))}`;
}

/** A short piece of the block around the first match, with the matches marked. */
function snippet(text: string, matches: Match[]): SnippetPart[] {
  const BEFORE = 60;
  const AFTER = 140;
  let from = Math.max(0, matches[0].start - BEFORE);
  let to = Math.min(text.length, matches[0].end + AFTER);
  if (from > 0) {
    const space = text.indexOf(" ", from);
    if (space !== -1 && space < matches[0].start) from = space + 1;
  }
  if (to < text.length) {
    const space = text.lastIndexOf(" ", to);
    if (space > matches[0].end) to = space;
  }

  const parts: SnippetPart[] = [];
  if (from > 0) parts.push({ text: "… ", hit: false });
  let at = from;
  for (const m of matches) {
    if (m.start < at || m.end > to) continue;
    if (m.start > at) parts.push({ text: text.slice(at, m.start), hit: false });
    parts.push({ text: text.slice(m.start, m.end), hit: true });
    at = m.end;
  }
  if (at < to) parts.push({ text: text.slice(at, to), hit: false });
  if (to < text.length) parts.push({ text: " …", hit: false });
  return parts;
}

/** Pages containing the phrase (or all its words), best first. */
export function searchIndex(pages: SearchPage[], query: string): SearchResult[] {
  const phrase = normaliseQuery(query);
  if (phrase.length < 2) return [];
  const words = [...new Set(phrase.split(" ").filter((w) => w.length > 0))];

  const scored: { result: SearchResult; score: number }[] = [];
  for (const page of pages) {
    let score = 0;
    const hits: (SearchHit & { score: number })[] = [];

    const titleMatch = matchBlock(page.title, phrase, words);
    if (titleMatch) score += titleMatch.score * 3;

    for (const block of page.blocks) {
      const found = matchBlock(block.text, phrase, words);
      if (!found) continue;
      const blockScore = found.score * (block.heading ? 2 : 1);
      score += blockScore;
      hits.push({
        parts: snippet(block.text, found.matches),
        // A phrase links to its first occurrence; separate words to the span covering them.
        url: fragmentUrl(page.path, block.text, found.score === 3 ? found.matches.slice(0, 1) : found.matches),
        heading: block.heading,
        score: blockScore,
      });
    }
    if (score === 0) continue;

    // Best snippets first, then in page order.
    const best = hits
      .map((hit, index) => ({ hit, index }))
      .sort((a, b) => b.hit.score - a.hit.score || a.index - b.index)
      .slice(0, HITS_PER_PAGE)
      .sort((a, b) => a.index - b.index)
      .map(({ hit: { score: _score, ...hit } }) => hit);

    scored.push({
      result: { path: page.path, title: page.title, url: best[0]?.url ?? page.path, hits: best },
      score,
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((s) => s.result);
}

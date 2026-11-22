"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";

export type SearchLabels = {
  /** Accessible name of the header button. */
  button: string;
  title: string;
  placeholder: string;
  hint: string;
  searching: string;
  /** "{n}" is replaced by the number of pages. */
  results: string;
  /** "{q}" is replaced by the search text. */
  noResults: string;
  error: string;
  close: string;
};

type SnippetPart = { text: string; hit: boolean };
type SearchHit = { parts: SnippetPart[]; url: string; heading: boolean };
type SearchResult = { path: string; title: string; url: string; hits: SearchHit[] };
type Status = "idle" | "loading" | "done" | "error";

const HIGHLIGHT = "jyc-search";

/**
 * Search button in the main menu and its popup. Typing a word or phrase lists
 * the pages that contain it, with the matching text; a result opens the page
 * scrolled to the words, highlighted. Results come from /api/search (lib/search.ts).
 * Ctrl+K / ⌘K also opens it. The popup is a native modal <dialog>: Escape,
 * the back gesture and a click outside close it.
 */
export default function SearchDialog({ lang, labels }: { lang: string; labels: SearchLabels }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const cache = useRef(new Map<string, SearchResult[]>());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [results, setResults] = useState<SearchResult[]>([]);

  const open = () => {
    clearHighlight();
    dialog.current?.showModal();
    input.current?.select();
  };
  const close = () => dialog.current?.close();

  // Ctrl+K / ⌘K opens the search from anywhere.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!dialog.current?.open) open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browsers without `closedby` support: close on a click outside the panel.
  useEffect(() => {
    const el = dialog.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;
    const outside = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const down = (e: PointerEvent) => (pressedOutside = outside(e));
    const up = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) el.close();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, []);

  // Search while typing (after a short pause).
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setStatus("idle");
      setResults([]);
      return;
    }
    const key = `${lang}:${q.toLowerCase()}`;
    const known = cache.current.get(key);
    if (known) {
      setResults(known);
      setStatus("done");
      return;
    }
    setStatus("loading");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?lang=${lang}&q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as { results: SearchResult[] };
        cache.current.set(key, data.results);
        setResults(data.results);
        setStatus("done");
      } catch (error) {
        if ((error as Error).name !== "AbortError") setStatus("error");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, lang]);

  // A plain click stays in the app: go to the page, then scroll to and
  // highlight the words. (The link itself is a text fragment link, so opening
  // it in a new tab highlights the words too.)
  const go = (event: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    close();
    const [path, fragment = ""] = url.split("#:~:text=");
    const words = fragment.split(",").map((part) => decodeURIComponent(part));
    if (window.location.pathname !== path) router.push(path);
    showOnPage(path, words);
  };

  // Arrow keys move between the search field and the results.
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = [input.current, ...dialog.current!.querySelectorAll<HTMLElement>("[data-search-link]")].filter(Boolean) as HTMLElement[];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at === -1) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? Math.min(at + 1, items.length - 1) : Math.max(at - 1, 0);
    items[next].focus();
  };

  const q = query.trim();
  const message =
    status === "loading"
      ? labels.searching
      : status === "error"
        ? labels.error
        : status === "done"
          ? results.length > 0
            ? labels.results.replace("{n}", String(results.length))
            : labels.noResults.replace("{q}", q)
          : labels.hint;

  return (
    <>
      {/* Style of the highlighted words (kept here: the CSS build drops ::highlight rules). */}
      <style href="jyc-search-highlight" precedence="default">
        {`::highlight(${HIGHLIGHT}){background-color:var(--color-gold);color:var(--color-navy-deep);text-decoration:underline 2px}`}
      </style>
      <button
        type="button"
        onClick={open}
        aria-label={labels.button}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="grid size-11 place-items-center rounded-full text-white hover:bg-white/10"
      >
        <SearchIcon />
      </button>

      <dialog
        ref={dialog}
        {...{ closedby: "any" }}
        aria-labelledby="site-search-title"
        onKeyDown={onKeyDown}
        // Lenis (smooth scrolling) leaves the popup's own scrolling alone.
        data-lenis-prevent
        // Always fits the screen: phones get a near full-width panel just below the
        // top edge; larger screens a centred panel. The search field stays put and
        // only the results scroll (inside the panel, with a slim gold scrollbar).
        className="mx-auto mb-auto mt-3 max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none overflow-hidden overscroll-contain rounded-2xl border border-white/15 bg-navy-soft/95 p-0 text-start text-white opacity-0 shadow-2xl shadow-black/60 backdrop-blur-xl transition-[opacity,translate,display,overlay] duration-300 transition-discrete backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-navy-deep/70 backdrop:backdrop-blur-sm open:flex open:translate-y-0 open:flex-col open:opacity-100 starting:open:-translate-y-4 starting:open:opacity-0 motion-reduce:transition-none sm:mt-[min(12vh,7rem)] sm:max-h-[calc(100dvh-min(12vh,7rem)-2rem)] sm:w-[min(48rem,calc(100vw-3rem))] sm:rounded-3xl short:mt-3 short:max-h-[calc(100dvh-1.5rem)]"
      >
        <div className="shrink-0 border-b border-white/10 p-4 sm:p-6 short:py-3">
          <label id="site-search-title" htmlFor="site-search-input" className="text-lg font-bold text-gold sm:text-xl short:text-base">
            {labels.title}
          </label>
          <div className="mt-3 flex items-center gap-2 sm:gap-3 short:mt-2">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-white/60" />
              <input
                ref={input}
                id="site-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={labels.placeholder}
                autoComplete="off"
                enterKeyHint="search"
                maxLength={100}
                aria-describedby="site-search-status"
                className="h-12 w-full rounded-full border border-white/20 bg-white/10 pe-4 ps-12 text-base text-white placeholder:text-white/50 focus:border-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 short:h-11"
              />
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={labels.close}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-gold"
            >
              <CloseIcon />
            </button>
          </div>
          <p id="site-search-status" aria-live="polite" className="mt-3 text-sm text-white/70 short:mt-1.5">
            {message}
          </p>
        </div>

        {status === "done" && results.length > 0 && (
          <div data-lenis-prevent className="jyc-scroll mb-2 me-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain sm:mb-3 sm:me-2">
            <ul className="divide-y divide-white/10 px-2.5 pb-2 sm:px-4">
              {results.map((result) => (
                <li key={result.path} className="py-3 sm:py-4">
                  <a
                    href={result.url}
                    onClick={(event) => go(event, result.url)}
                    data-search-link
                    className="group block rounded-xl px-3 py-2 hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    <span className="block text-base font-semibold text-white group-hover:text-gold sm:text-lg">{result.title}</span>
                    <span className="block text-xs text-white/50">
                      <bdi dir="ltr">{result.path}</bdi>
                    </span>
                  </a>
                  <ul className="mt-1 space-y-1">
                    {result.hits.map((hit) => (
                      <li key={hit.url + hit.parts.map((p) => p.text).join("")}>
                        <a
                          href={hit.url}
                          onClick={(event) => go(event, hit.url)}
                          data-search-link
                          className="block rounded-xl px-3 py-2 text-sm leading-relaxed text-white/80 hover:bg-white/5 hover:text-white focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold"
                        >
                          {hit.parts.map((part, index) =>
                            part.hit ? (
                              <mark key={index} className="rounded bg-gold/35 px-0.5 text-white">
                                {part.text}
                              </mark>
                            ) : (
                              <span key={index}>{part.text}</span>
                            ),
                          )}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Scrolling to and highlighting the words on the page
// ---------------------------------------------------------------------------

function clearHighlight() {
  if ("highlights" in CSS) CSS.highlights.delete(HIGHLIGHT);
}

/**
 * Waits for `path` to be on screen (content may still be loading), then
 * finds the words in <main>, scrolls to them and highlights them.
 */
function showOnPage(path: string, words: string[]) {
  if (!words[0]) return;
  const startedAt = Date.now();
  const attempt = () => {
    const range = window.location.pathname === path ? findRange(words) : null;
    if (range) return highlight(range);
    if (Date.now() - startedAt < 6000) setTimeout(attempt, 150);
  };
  setTimeout(attempt, 50);
}

/** The text from words[0] to words[1] (or words[0] alone) inside <main>. */
function findRange(words: string[]): Range | null {
  const root = document.querySelector("main");
  if (!root) return null;
  const nodes: Text[] = [];
  const starts: number[] = [];
  let all = "";
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    nodes.push(node);
    starts.push(all.length);
    all += node.data;
  }

  const pattern = (text: string) =>
    new RegExp(text.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"), "iu");
  const first = pattern(words[0]).exec(all);
  if (!first) return null;
  let end = first.index + first[0].length;
  if (words[1]) {
    const rest = all.slice(end);
    const last = pattern(words[1]).exec(rest);
    if (last && last.index < 400) end += last.index + last[0].length;
  }

  const locate = (offset: number, isEnd: boolean) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      if (starts[i] < offset || (!isEnd && starts[i] === offset)) return { node: nodes[i], offset: offset - starts[i] };
    }
    return { node: nodes[0], offset: 0 };
  };
  const from = locate(first.index, false);
  const to = locate(end, true);
  const range = new Range();
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  return range;
}

function highlight(range: Range) {
  const target = range.startContainer.parentElement;
  // Words inside a closed accordion (e.g. an FAQ answer): open it first,
  // then scroll once it has slid open.
  for (let el = target; el; el = el.parentElement) {
    if (!el.id) continue;
    const toggle = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(el.id)}"][aria-expanded="false"]`);
    if (toggle) {
      toggle.click();
      setTimeout(() => reveal(range, target), 550);
      return;
    }
  }
  reveal(range, target);
}

function reveal(range: Range, target: HTMLElement | null) {
  if (target) {
    const box = range.getBoundingClientRect();
    const centre = -(window.innerHeight - Math.min(box.height, window.innerHeight)) / 2;
    // Scroll with Lenis when smooth scrolling is on (it would undo a native scroll).
    if (window.jycLenis) window.jycLenis.scrollTo(target, { offset: centre });
    else {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
  }
  if ("highlights" in CSS) {
    CSS.highlights.set(HIGHLIGHT, new Highlight(range));
    // The highlight goes away with the next click or key press.
    const clear = () => {
      clearHighlight();
      window.removeEventListener("pointerdown", clear);
      window.removeEventListener("keydown", clear);
    };
    setTimeout(() => {
      window.addEventListener("pointerdown", clear);
      window.addEventListener("keydown", clear);
    }, 300);
  } else {
    // Older browsers: select the words instead.
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
}

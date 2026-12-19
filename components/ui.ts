/** Shared Tailwind class strings so buttons and widths look the same everywhere. */

/** Page-width wrapper (matches the 1300px content width of the design). */
export const container = "mx-auto w-full max-w-[1340px] px-5 sm:px-8";

/**
 * Optical centring for button-like text. Buttons, links and the menu use Cairo,
 * whose letters already sit in the middle of the line, so no nudge is needed.
 * (It used to push El Messiri text down by 0.12em.) Kept so existing
 * `centerText` uses keep working; add a nudge here if the font changes again.
 */
export const centerText = "";

const pill =
  "inline-flex min-h-11 items-center justify-center gap-3 rounded-full px-7 py-2 text-center font-semibold shadow-lg shadow-black/20 transition-colors";

export const button = {
  gold: `${pill} bg-gold text-white hover:bg-teal`,
  teal: `${pill} bg-teal text-white hover:bg-gold`,
  /**
   * Glass button inside a card with `group`: turns into a white-outlined,
   * see-through button while the card is hovered, and white when it is hovered itself.
   */
  cardGlass: `${pill} border border-transparent bg-white/20 duration-500 ease-out text-white backdrop-blur-sm group-hover:border-white group-hover:bg-transparent hover:bg-white! hover:text-navy!`,
  /** Frosted see-through glass that turns teal on hover ("Make a Reservation"). */
  frost: `${pill} border border-white/25 bg-white/10 text-white backdrop-blur-md hover:border-teal hover:bg-teal`,
  glass: `${pill} bg-white/20 text-white backdrop-blur-sm hover:bg-gold`,
  light: `${pill} bg-white/50 text-navy hover:bg-white`,
  outline: `${pill} border border-white text-white hover:bg-white hover:text-navy`,
};

/** Small teal label above section headings. */
export const eyebrow = "text-xl font-semibold text-teal";

/** Round arrow button used by sliders. */
export const arrowButton =
  "grid size-12 place-items-center rounded-full text-white shadow-lg shadow-black/20 transition-colors";

/**
 * Classes for a hero text line that animates in like the home slider captions
 * (see .hero-in in app/globals.css): `from` is the side it slides in from,
 * `order` its place in the sequence (0 = first).
 *   <h1 className={`text-6xl ${heroIn("right", 1)}`}>…</h1>
 */
export const heroIn = (from: "top" | "right" | "left" | "bottom", order: 0 | 1 | 2 | 3) =>
  `hero-in hero-in-${from} hero-in-${order}`;

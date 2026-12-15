/**
 * The main pages of the site, in menu order.
 * `key` is the name used in dictionaries/*.json under "nav".
 * `path` is the English URL; Arabic is the same path under /ar.
 */
export const mainPages = [
  { key: "home", path: "/" },
  { key: "about", path: "/about" },
  { key: "yachtClub", path: "/yacht-club" },
  { key: "marina", path: "/marina" },
  { key: "academy", path: "/academy" },
  { key: "marinaWalk", path: "/marina-walk" },
  { key: "blogs", path: "/blogs" },
  { key: "leasing", path: "/leasing" },
  { key: "contact", path: "/contact" },
] as const;

/**
 * Pages that have a title, URL and banner like the main pages but are not in
 * the built-in menu (link to them from Drupal's menu or other pages).
 */
export const extraPages = [
  { key: "dine", path: "/dine" },
  { key: "stay", path: "/stay" },
  { key: "shop", path: "/shop" },
] as const;

export type MainPageKey = (typeof mainPages)[number]["key"] | (typeof extraPages)[number]["key"];

export const getMainPage = (key: MainPageKey) =>
  [...mainPages, ...extraPages].find((page) => page.key === key)!;

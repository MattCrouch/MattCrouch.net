/** The throwable stickers in the homepage hero. Edit freely. */
export type Sticker =
  | { kind: "round"; ring: string; centre: string; colour: string }
  | { kind: "label"; text: string; small?: string; colour: string; pill?: boolean };

export const stickers: Sticker[] = [
  { kind: "round", ring: "Blogging since · blogging since ·", centre: "2009", colour: "lemon" },
  { kind: "label", small: "Certified", text: "CSS enjoyer", colour: "sky" },
  { kind: "label", text: "13.1 miles, done", colour: "mint", pill: true },
  { kind: "round", ring: "Made in the · United Kingdom ·", centre: "UK", colour: "ink" },
  { kind: "label", text: "Tea, not coffee", colour: "surface" },
  { kind: "label", small: "Will talk about", text: "browsers", colour: "lilac" },
];

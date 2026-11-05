/** The throwable stickers in the homepage hero. Edit freely. */
export type Sticker =
  /** A roundel with text running round the ring. */
  | { kind: "round"; ring: string; centre: string; colour: string }
  /** A plain label, optionally with a small line above. */
  | { kind: "label"; text: string; small?: string; colour: string; pill?: boolean }
  /** A logo from Simple Icons (see src/components/home/Hero.astro for the list). */
  | { kind: "logo"; icon: "css" | "typescript" | "astro"; label: string; shape?: "circle" | "square" }
  /** A race number, pinned on. */
  | { kind: "bib"; number: string; event: string }
  /** A little telly. */
  | { kind: "tv"; small: string; big: string; label: string };

export const stickers: Sticker[] = [
  { kind: "round", ring: "Blogging since · blogging since ·", centre: "2009", colour: "lemon" },
  { kind: "logo", icon: "css", label: "CSS" },
  { kind: "bib", number: "13.1", event: "Half marathon" },
  { kind: "logo", icon: "typescript", label: "TypeScript", shape: "square" },
  { kind: "round", ring: "Made in the · United Kingdom ·", centre: "UK", colour: "ink" },
  { kind: "tv", small: "As seen on", big: "TV", label: "As seen on TV, on a game show" },
  { kind: "logo", icon: "astro", label: "Astro" },
];

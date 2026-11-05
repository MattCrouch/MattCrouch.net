/** The throwable stickers in the homepage hero. Edit freely. */
export type Sticker =
  /** A roundel with text running round the ring. */
  | { kind: "round"; ring: string; centre: string; colour: string }
  /** A plain label, optionally with a small line above. */
  | { kind: "label"; text: string; small?: string; colour: string; pill?: boolean }
  /** A die-cut logo from Simple Icons (see src/components/home/Hero.astro for the list). */
  | { kind: "logo"; icon: "react" | "typescript" | "astro"; label: string }
  /** A hand-drawn nod to a certain blue "e" browser. */
  | { kind: "e"; label: string }
  /** An old-school 88×31 web button. */
  | { kind: "button"; small: string; big: string }
  /** A race number, pinned on. */
  | { kind: "bib"; number: string; event: string }
  /** A little telly. */
  | { kind: "tv"; small: string; big: string; label: string };

export const stickers: Sticker[] = [
  { kind: "round", ring: "Blogging since · blogging since ·", centre: "2009", colour: "lemon" },
  { kind: "logo", icon: "react", label: "React" },
  { kind: "bib", number: "13.1", event: "Half marathon" },
  { kind: "logo", icon: "typescript", label: "TypeScript" },
  { kind: "round", ring: "Made in the · United Kingdom ·", centre: "UK", colour: "ink" },
  { kind: "tv", small: "As seen on", big: "TV", label: "As seen on TV, on a game show" },
  { kind: "logo", icon: "astro", label: "Astro" },
  { kind: "button", small: "Best viewed with", big: "Flash Player 8" },
  { kind: "e", label: "Survived Internet Explorer" },
];

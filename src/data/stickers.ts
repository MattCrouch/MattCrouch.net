/** The throwable stickers in the homepage hero. Edit freely. */
export type Sticker = (
  /** A roundel with text running round the ring. */
  | { kind: "round"; ring: string; centre: string; colour: string }
  /** A flag, filling a roundel. */
  | { kind: "flag"; country: "uk"; label: string }
  /** A plain label, optionally with a small line above. */
  | { kind: "label"; text: string; small?: string; colour: string; pill?: boolean }
  /** A die-cut logo from Simple Icons (see src/components/home/Hero.astro for the list). */
  | { kind: "logo"; icon: "react" | "typescript" | "astro"; label: string }
  /** An old-school 88×31 web button. */
  | { kind: "button"; small: string; big: string }
  /** A race number, pinned on. */
  | { kind: "bib"; number: string; event: string }
  /** Gotta catch 'em all. */
  | { kind: "pokeball"; label: string }
  /** A working 1999-style hit counter (counts visits via /api/hits). */
  | { kind: "counter"; label: string }
) & {
  /** Leave it off phones, where there's only room for a handful. */
  wideOnly?: boolean;
};

export const stickers: Sticker[] = [
  { kind: "round", ring: "Blogging since · blogging since ·", centre: "2009", colour: "lemon" },
  { kind: "logo", icon: "react", label: "React" },
  { kind: "logo", icon: "typescript", label: "TypeScript" },
  { kind: "logo", icon: "astro", label: "Astro" },
  { kind: "flag", country: "uk", label: "Made in the UK", wideOnly: true },
  { kind: "pokeball", label: "Poké Ball", wideOnly: true },
  { kind: "bib", number: "13.1", event: "Half marathon", wideOnly: true },
  { kind: "button", small: "Best viewed with", big: "Flash Player 8" },
  { kind: "counter", label: "You are visitor no." },
];

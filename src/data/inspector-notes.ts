/**
 * Notes the phone inspector shows when it's pointed at something on the homepage
 * (src/scripts/remote/inspector.ts). The first entry whose selector matches the
 * element, or one of its ancestors, wins. Anything without a note just shows its code.
 *
 * Drafts: rewrite freely.
 */
export const inspectorNotes: { selector: string; note: string }[] = [
  {
    selector: "[data-remote]",
    note: "This card made the code you scanned. Now it's how your phone and this page talk to each other, directly, with no server in the middle.",
  },
  {
    selector: ".hero h1",
    note: "Every letter is its own span, so they can rise in one after another.",
  },
  {
    selector: ".hero .hl",
    note: "The highlighter is a background gradient that grows from nothing to full width.",
  },
  {
    selector: "li:has([data-hits])",
    note: "A real hit counter, like it's 1999. It counts each visit once and keeps the total in Redis.",
  },
  {
    selector: "li:has(.cut)",
    note: "The logos come from Simple Icons. The white die-cut edge is just a thick stroke drawn behind each one.",
  },
  {
    selector: "li:has(.web-button)",
    note: "An 88×31 web button, like the ones lined up at the bottom of every site in the early 2000s.",
  },
  {
    selector: "li:has(.pokeball)",
    note: "All SVG: two half circles, a band and a button.",
  },
  {
    selector: "li:has(.flag)",
    note: "The Union Flag in SVG. A clip path offsets the red diagonals, like the real thing.",
  },
  {
    selector: "sticker-board",
    note: "The stickers are a little custom element with its own physics. Throw one and watch its translate change.",
  },
  {
    selector: ".bento .tile",
    note: "Some of these tiles are server islands: the page arrives first, and the live bits fill in after.",
  },
];

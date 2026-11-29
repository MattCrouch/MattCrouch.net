import type { Element, ElementContent, Root } from "hast";
import { visit } from "unist-util-visit";

const isWhitespace = (node: ElementContent) => node.type === "text" && !node.value.trim();

// Each figure in a post gets the next tape layout, colour pair and tilt. The cycles
// have different lengths so neighbouring figures never match and combinations rarely
// repeat. Layouts are styled in the post page as .tape-a to .tape-d.
const LAYOUTS = ["a", "b", "c", "d"];
const COLOURS = [
  ["lemon", "sky"],
  ["pink", "mint"],
  ["peach", "lilac"],
  ["mint", "lemon"],
  ["sky", "peach"],
];
const TILTS = [-0.6, 0.7, -0.35];

/**
 * A first figure this close to the top of a post (counting top-level blocks) is
 * probably on screen at load, and usually the largest thing there. It loads
 * straight away at high priority instead of lazily. Further down, it would only
 * compete with the fonts and CSS for something nobody can see yet.
 */
const EAGER_WITHIN = 3;

/**
 * How wide a post image is drawn: the text column, less the figure frame. On narrower
 * screens the column fills the page between the gutters; it tops out around 716px.
 * Without this, Astro's default `sizes` says 100vw, and wide desktop screens would
 * pick files far bigger than the column. (The widths it generates are in astro.config.)
 */
const SIZES = "(max-width: 768px) calc(100vw - 52px), 716px";

/** Start each post somewhere different in the cycles, so first images vary too. */
const seedFrom = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * An image that sits on its own in a paragraph becomes a taped-in figure.
 * The image's markdown title (`![alt](./a.png "Caption")`) becomes a handwritten caption.
 */
export const rehypeFigures = () => (tree: Root) => {
  let count = -1;
  let seed = 0;
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName === "img") node.properties.sizes ??= SIZES;
    if (node.tagName !== "p" || !parent || typeof index !== "number") {
      return;
    }

    const children = node.children.filter((child) => !isWhitespace(child));
    if (children.length !== 1) {
      return;
    }

    // Allow a linked image too: [![alt](src)](href)
    const only = children[0];
    const img =
      only.type === "element" && only.tagName === "img"
        ? only
        : only.type === "element" &&
            only.tagName === "a" &&
            only.children.filter((c) => !isWhitespace(c)).length === 1 &&
            only.children.find((c): c is Element => c.type === "element" && c.tagName === "img");
    if (!img) {
      return;
    }

    const caption = typeof img.properties.title === "string" ? img.properties.title : null;
    if (++count === 0) {
      seed = seedFrom(String(img.properties.src ?? ""));
      const block = tree.children.filter((child) => child.type === "element").indexOf(node);
      if (parent === tree && block !== -1 && block < EAGER_WITHIN) {
        img.properties.loading = "eager";
        img.properties.fetchpriority = "high";
      }
    }
    const n = seed + count;
    const [one, two] = COLOURS[n % COLOURS.length];

    const figure: Element = {
      type: "element",
      tagName: "figure",
      properties: {
        className: ["shot", `tape-${LAYOUTS[n % LAYOUTS.length]}`],
        style: `--tape-1: var(--${one}); --tape-2: var(--${two}); --tilt: ${TILTS[n % TILTS.length]}deg`,
      },
      children: [
        { type: "element", tagName: "span", properties: { className: ["tape"], ariaHidden: "true" }, children: [] },
        { type: "element", tagName: "span", properties: { className: ["tape", "tape-2"], ariaHidden: "true" }, children: [] },
        { type: "element", tagName: "div", properties: { className: ["frame"] }, children: [only] },
        ...(caption
          ? [
              {
                type: "element",
                tagName: "figcaption",
                properties: { className: ["hand"] },
                children: [{ type: "text", value: caption }],
              } satisfies Element,
            ]
          : []),
      ],
    };

    parent.children.splice(index, 1, figure);
  });
};

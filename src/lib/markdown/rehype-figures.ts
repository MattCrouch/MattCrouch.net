import type { Element, ElementContent, Root } from "hast";
import { visit } from "unist-util-visit";

const isWhitespace = (node: ElementContent) => node.type === "text" && !node.value.trim();

/**
 * An image that sits on its own in a paragraph becomes a taped-in figure.
 * The image's markdown title (`![alt](./a.png "Caption")`) becomes a handwritten caption.
 */
export const rehypeFigures = () => (tree: Root) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "p" || !parent || typeof index !== "number") return;

    const children = node.children.filter((child) => !isWhitespace(child));
    if (children.length !== 1) return;

    // Allow a linked image too: [![alt](src)](href)
    const only = children[0];
    const img =
      only.type === "element" && only.tagName === "img"
        ? only
        : only.type === "element" &&
            only.tagName === "a" &&
            only.children.filter((c) => !isWhitespace(c)).length === 1 &&
            only.children.find((c): c is Element => c.type === "element" && c.tagName === "img");
    if (!img) return;

    const caption = typeof img.properties.title === "string" ? img.properties.title : null;

    const figure: Element = {
      type: "element",
      tagName: "figure",
      properties: { className: ["shot"] },
      children: [
        { type: "element", tagName: "span", properties: { className: ["tape"], ariaHidden: "true" }, children: [] },
        { type: "element", tagName: "span", properties: { className: ["tape", "tape-r"], ariaHidden: "true" }, children: [] },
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

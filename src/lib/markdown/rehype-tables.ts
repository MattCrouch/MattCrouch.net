import type { Element, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";

const textOf = (element: Element) => {
  let text = "";
  visit(element, "text", (node) => {
    text += node.value;
  });
  return text.trim();
};

const columnNames = (table: Element) => {
  const names: string[] = [];
  visit(table, "element", (node) => {
    if (node.tagName === "th") names.push(textOf(node));
  });
  return names.filter(Boolean);
};

/**
 * Wraps each Markdown table in a box that scrolls sideways when the table is too
 * wide. The box can be focused, so the arrow keys scroll it, and it's named after
 * the table's columns. The table itself keeps its normal display: changing that
 * makes some browsers stop announcing it as a table.
 */
export const rehypeTables = () => (tree: Root) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "table" || !parent || typeof index !== "number") {
      return;
    }
    parent.children[index] = {
      type: "element",
      tagName: "div",
      properties: {
        className: ["table-scroll"],
        role: "region",
        ariaLabel: ["Table", columnNames(node).join(", ")].filter(Boolean).join(": "),
        tabIndex: 0,
      },
      children: [node],
    };
    return SKIP;
  });
};

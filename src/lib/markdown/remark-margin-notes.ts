import type { Root } from "mdast";
// Type augmentations: data.hName / hProperties (to-hast) and the directive node types.
import type {} from "mdast-util-to-hast";
import type {} from "mdast-util-directive";
import { visit } from "unist-util-visit";

/**
 * Turns a `:::note` container into a margin note.
 *
 *   :::note[Optional label]
 *   Text that sits in the margin on wide screens.
 *   :::
 *
 * Any other directives (e.g. a stray "::" in prose) are turned back into text,
 * so old posts aren't affected by remark-directive being enabled.
 */
export const remarkMarginNotes = () => (tree: Root) => {
  visit(tree, (node, index, parent) => {
    if (node.type === "containerDirective" && node.name === "note") {
      const data = (node.data ??= {});
      data.hName = "aside";
      data.hProperties = { className: ["margin", "hand"] };

      // The [label] arrives as the first paragraph, flagged as a directive label.
      const first = node.children[0];
      if (first?.type === "paragraph" && first.data && "directiveLabel" in first.data) {
        first.data.hName = "b";
      }
      return;
    }

    if (
      (node.type === "textDirective" || node.type === "leafDirective") &&
      parent &&
      typeof index === "number"
    ) {
      // Not something we handle: put the original text back.
      const prefix = node.type === "textDirective" ? ":" : "::";
      const label = node.children.map((child) => ("value" in child ? child.value : "")).join("");
      parent.children.splice(index, 1, {
        type: "text",
        value: `${prefix}${node.name}${label ? `[${label}]` : ""}`,
      });
    }
  });
};

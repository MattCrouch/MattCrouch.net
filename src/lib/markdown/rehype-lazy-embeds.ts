import type { Root } from "hast";
import { visit } from "unist-util-visit";

/** Posts write embeds as raw HTML, which is still an unparsed string when this runs (see linked-files.ts). */
type Raw = { type: "raw"; value: string };

const EMBED_WITHOUT_LOADING = /<(iframe|video)\b(?![^>]*\sloading\s*=)/gi;

/**
 * Iframes and videos in posts load as the reader gets near them, unless the post sets
 * its own `loading`. Browsers that can't lazy-load videos ignore it.
 */
export const rehypeLazyEmbeds = () => (tree: Root) => {
  visit(tree, (node) => {
    if (node.type !== "raw") {
      return;
    }
    const raw = node as Raw;
    raw.value = raw.value.replace(EMBED_WITHOUT_LOADING, '<$1 loading="lazy"');
  });
};

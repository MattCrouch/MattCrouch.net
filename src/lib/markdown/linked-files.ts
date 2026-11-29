import type { Element, Root } from "hast";
import type { Link, LinkReference } from "mdast";
import { definitions } from "mdast-util-definitions";
import { fromMarkdown } from "mdast-util-from-markdown";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

/**
 * Posts sometimes link to one of their own files, usually a screenshot linked to
 * itself so it opens full size. Astro only publishes files a post shows as images,
 * and an optimised copy at that, so these links need help: the files are published
 * next to the post (see pages/blog/[year]/[month]/[slug]/[...file].ts) and the links
 * point there.
 */
const isLocal = (url: string) => url.startsWith("./");

/** The post files a post's markdown links to (not the ones it shows), without the "./". */
export const linkedFiles = (markdown: string) => {
  const tree = fromMarkdown(markdown);
  const lookup = definitions(tree);
  const files = new Set<string>();
  visit(tree, ["link", "linkReference"], (node) => {
    const url = node.type === "link" ? (node as Link).url : lookup((node as LinkReference).identifier)?.url;
    if (url && isLocal(url)) files.add(decodeURI(url.slice(2)));
  });
  return [...files];
};

/** Rehype plugin: point links to a post's own files at their published copies. */
export const rehypeLinkedFiles = () => (tree: Root, file: VFile) => {
  const id = file.path?.match(/content\/posts\/(.+)\/index\.md$/)?.[1];
  if (!id) {
    return;
  }
  visit(tree, "element", (node: Element) => {
    const href = node.tagName === "a" ? node.properties.href : undefined;
    if (typeof href === "string" && isLocal(href)) node.properties.href = `/blog/${id}/${href.slice(2)}`;
  });
};

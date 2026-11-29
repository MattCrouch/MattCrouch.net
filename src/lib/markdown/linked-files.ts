import type { Element, Root } from "hast";
import type { Html, Link, LinkReference } from "mdast";
import { definitions } from "mdast-util-definitions";
import { fromMarkdown } from "mdast-util-from-markdown";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

/** Raw HTML in the HTML tree, until rehype-raw parses it. */
type Raw = { type: "raw"; value: string };

/**
 * Astro only publishes the post files a post shows as Markdown images, and an
 * optimised copy at that. Posts sometimes use their own files in other ways, and
 * these need help:
 * - Markdown links, usually a screenshot linked to itself so it opens full size.
 * - Videos written as raw HTML: `src` on `<video>`, `<source>` and `<track>`, and
 *   `poster` on `<video>`.
 * The files are published next to the post (see
 * pages/blog/[year]/[month]/[slug]/[...file].ts) and the URLs point there.
 */
const isLocal = (url: string) => url.startsWith("./");

/** The attributes that can point at a post's own file, by element. */
const MEDIA_ATTRIBUTES: Record<string, string[]> = {
  video: ["src", "poster"],
  source: ["src"],
  track: ["src"],
};

/**
 * Raw HTML stays an unparsed string in both the Markdown tree and, when the rehype
 * plugin below runs, the HTML tree (Astro runs rehype-raw after user plugins). A
 * regex is enough for the simple tags posts use: MEDIA_TAG finds a media tag (group
 * 1 is its name, group 2 its attributes) and MEDIA_URL finds `src` or `poster` among
 * those attributes (group 1 is the name, group 2 the "=", group 3 or 4 the value, by quote style).
 */
const MEDIA_TAG = /<(video|source|track)\b([^>]*)>/gi;
const MEDIA_URL = /\b(src|poster)(\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi;

const isMediaAttribute = (tag: string, name: string) =>
  MEDIA_ATTRIBUTES[tag.toLowerCase()].includes(name.toLowerCase());

/** The URLs that media tags in an HTML string point at. */
const htmlUrls = (html: string) =>
  [...html.matchAll(MEDIA_TAG)].flatMap(([, tag, attributes]) =>
    [...attributes.matchAll(MEDIA_URL)]
      .filter(([, name]) => isMediaAttribute(tag, name))
      .map(([, , , double, single]) => double ?? single),
  );

/** An HTML string with its media tags' URLs passed through `rewrite`. */
const rewriteHtmlUrls = (html: string, rewrite: (url: string) => string) =>
  html.replace(MEDIA_TAG, (tagMatch, tag: string, attributes: string) =>
    tagMatch.replace(attributes, () =>
      attributes.replace(MEDIA_URL, (match, name: string, equals: string, double?: string, single?: string) => {
        if (!isMediaAttribute(tag, name)) {
          return match;
        }
        const quote = double === undefined ? "'" : '"';
        return `${name}${equals}${quote}${rewrite(double ?? single ?? "")}${quote}`;
      }),
    ),
  );

/** The post files a post's markdown links to or plays (not the images it shows), without the "./". */
export const linkedFiles = (markdown: string) => {
  const tree = fromMarkdown(markdown);
  const lookup = definitions(tree);
  const files = new Set<string>();
  const add = (url: string | undefined) => {
    if (url && isLocal(url)) files.add(decodeURI(url.slice(2)));
  };
  visit(tree, ["link", "linkReference", "html"], (node) => {
    if (node.type === "html") htmlUrls((node as Html).value).forEach(add);
    else add(node.type === "link" ? (node as Link).url : lookup((node as LinkReference).identifier)?.url);
  });
  return [...files];
};

/** Rehype plugin: point links and media in a post at the published copies of its own files. */
export const rehypeLinkedFiles = () => (tree: Root, file: VFile) => {
  const id = file.path?.match(/content\/posts\/(.+)\/index\.md$/)?.[1];
  if (!id) {
    return;
  }
  const publish = (url: string) => (isLocal(url) ? `/blog/${id}/${url.slice(2)}` : url);
  visit(tree, (node) => {
    if (node.type === "raw") {
      (node as Raw).value = rewriteHtmlUrls((node as Raw).value, publish);
    } else if (node.type === "element") {
      const element = node as Element;
      const attributes = element.tagName === "a" ? ["href"] : (MEDIA_ATTRIBUTES[element.tagName] ?? []);
      for (const attribute of attributes) {
        const url = element.properties[attribute];
        if (typeof url === "string") element.properties[attribute] = publish(url);
      }
    }
  });
};

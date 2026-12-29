import { getCollection, type CollectionEntry } from "astro:content";
import removeMd from "remove-markdown";
import { slugifyTag } from "./tags.ts";

export type Post = CollectionEntry<"posts">;

const MAX_PER_PAGE = 10;

let sorted: Post[] | undefined;

/** Every post, newest first. */
export const getPosts = async (): Promise<Post[]> => {
  sorted ??= (await getCollection("posts")).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
  return sorted;
};

export const postPath = (post: Post) => `/blog/${post.id}`;

export const postParams = (post: Post) => {
  const [year, month, slug] = post.id.split("/");
  return { year, month, slug };
};

/** Used for view-transition-name, so a post's title can morph between pages. */
export const postTransitionName = (post: Post) => `post-${post.id.replaceAll("/", "-")}`;

/** The frontmatter summary if there is one, otherwise the first line of the post that has any plain text. */
export const getSummary = (post: Post) => {
  if (post.data.summary) {
    return post.data.summary;
  }
  // Lines that are only HTML, such as an embed, come out empty.
  for (const line of (post.body ?? "").split("\n")) {
    const text = toPlainText(line);
    if (text) return text;
  }
  return "";
};

const toPlainText = (line: string) => {
  // remove-markdown strips anything tag-shaped, which empties code like `<geolocation>`.
  // Unwrap inline code first and hide its angle brackets until the tags are gone.
  const LT = "\u0000", GT = "\u0001";
  const protectedCode = line.replace(/`([^`]+)`/g, (_, code: string) =>
    code.replaceAll("<", LT).replaceAll(">", GT),
  );
  return removeMd(protectedCode).replaceAll(LT, "<").replaceAll(GT, ">").trim();
};

/**
 * Text cut down to fit a meta description (search results show about 155 characters).
 * Shorter text is returned as is; longer text ends at the last whole word, with an ellipsis.
 */
export const toDescription = (text: string, max = 155) => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:!?'"‘“(–—-]+$/, "")}…`;
};

export const wordCount = (post: Post) => removeMd(post.body ?? "").split(/\s+/).filter(Boolean).length;

export const readingTime = (post: Post) => Math.max(1, Math.round(wordCount(post) / 230));

/**
 * A list of posts split into pages. Page 1 lives at the list's own URL and later ones at
 * /page/2, /page/3, ..., so `param` (for a [...page] route) is empty on the first.
 */
export const listingPages = (posts: Post[]) => {
  const total = Math.ceil(posts.length / MAX_PER_PAGE);
  return Array.from({ length: total }, (_, i) => ({
    param: i === 0 ? undefined : `page/${i + 1}`,
    page: i + 1,
    total,
    posts: posts.slice(i * MAX_PER_PAGE, (i + 1) * MAX_PER_PAGE),
    postCount: posts.length,
  }));
};

/** Tag slug -> display name. When two spellings share a slug, the alphabetically-first one wins. */
export const getTagSlugMap = async () => {
  const tags = new Set<string>();
  (await getPosts()).forEach((post) => post.data.tags.forEach((tag) => tags.add(tag)));

  const map = new Map<string, string>();
  [...tags]
    .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))
    .forEach((tag) => {
      const slug = slugifyTag(tag);
      const existing = map.get(slug);
      map.set(slug, existing ? [existing, tag].sort((a, b) => a.localeCompare(b))[0] : tag);
    });
  return map;
};

/** Posts with a tag, by its slug, so every spelling that shares a tag page is included. */
export const getPostsByTag = async (slug: string) =>
  (await getPosts()).filter((post) => post.data.tags.some((tag) => slugifyTag(tag) === slug));

/** Tags with how many posts use them, most-used first. */
export const getTagCounts = async () => {
  const counts = new Map<string, { tag: string; slug: string; count: number }>();
  const names = await getTagSlugMap();
  (await getPosts()).forEach((post) => {
    new Set(post.data.tags.map(slugifyTag)).forEach((slug) => {
      const entry = counts.get(slug) ?? { tag: names.get(slug) ?? slug, slug, count: 0 };
      entry.count++;
      counts.set(slug, entry);
    });
  });
  return [...counts.values()].sort((a, b) => b.count - a.count);
};

/** Number of posts per calendar year, including empty years. */
export const getPostsPerYear = async () => {
  const posts = await getPosts();
  const years = posts.map((post) => post.data.date.getFullYear());
  const counts = new Map<number, number>();
  for (let y = Math.min(...years); y <= Math.max(...years); y++) counts.set(y, 0);
  years.forEach((y) => counts.set(y, (counts.get(y) ?? 0) + 1));
  return [...counts.entries()].map(([year, count]) => ({ year, count }));
};

/** Posts grouped by calendar year, newest first. Years without posts are left out. */
export const getPostsByYear = async () =>
  [...Map.groupBy(await getPosts(), (post) => post.data.date.getFullYear())].map(([year, posts]) => ({
    year,
    posts,
  }));

export const tagPath = (tag: string) => `/blog/tag/${slugifyTag(tag)}`;

export const formatDate = (date: Date, style: "long" | "short" = "long") =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
  });

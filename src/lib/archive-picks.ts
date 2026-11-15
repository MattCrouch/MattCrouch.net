import { getImage } from "astro:assets";
import { formatDate, getPosts, postPath, type Post } from "#lib/posts.ts";

export interface ArchivePick {
  date: string;
  shown: string;
  title: string;
  href: string;
  /** A small version of the post's featured image, when asked for. */
  image?: string;
}

/**
 * A random sample of posts for a "from the archive" pick. Each build ships a sample
 * (not the whole archive, to keep pages light), and archive-pick.ts swaps in a random
 * one from it on each visit.
 */
export const archivePicks = async (
  posts: Post[],
  { sample = 30, image }: { sample?: number; image?: { width: number; height: number } } = {},
): Promise<ArchivePick[]> => {
  const pool = [...posts];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return Promise.all(
    pool.slice(0, sample).map(async (post) => ({
      date: post.data.date.toISOString(),
      shown: formatDate(post.data.date),
      title: post.data.title,
      href: postPath(post),
      image:
        image && post.data.featuredImage
          ? // Only the src is used, so skip the srcset the site-wide layout would generate.
            (await getImage({ src: post.data.featuredImage, ...image, fit: "cover", layout: "none" })).src
          : undefined,
    })),
  );
};

/** Older than the posts shown in the homepage's Writing tile. */
export const olderPosts = async () => (await getPosts()).slice(4);

export const yearsAgo = (iso: string) => new Date().getFullYear() - new Date(iso).getFullYear();
export const agoLabel = (iso: string) => {
  const years = yearsAgo(iso);
  return years < 2 ? "Not that long ago…" : `${years} years ago…`;
};

/** Safe to drop into a <script type="application/json">. */
export const picksJson = (picks: ArchivePick[]) => JSON.stringify(picks).replaceAll("<", "\\u003c");

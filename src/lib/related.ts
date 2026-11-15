import type { Post } from "./posts.ts";
import { slugifyTag } from "./tags.ts";

/** How many related posts to show at most. */
const LIMIT = 3;

/**
 * Below this score a match is too weak to suggest. It's about what one shared tag
 * on ~25 posts is worth, so a single very common tag (JavaScript, Tutorial) isn't
 * enough on its own, but one specific tag, or two common ones together, is.
 */
const MIN_SCORE = (total: number) => Math.log(total / 25);

/**
 * Related posts for every post, worked out once from shared tags.
 *
 * Each shared tag scores by how rare it is (log of posts / posts with that tag),
 * so sharing "Houdini" counts for far more than sharing "JavaScript". Tags used
 * on just one post can never match, so they drop out naturally. Ties go to the
 * newer post.
 */
export const relatedPosts = (posts: Post[]): Map<string, Post[]> => {
  const tagsOf = new Map(posts.map((post) => [post.id, new Set(post.data.tags.map(slugifyTag))]));

  const counts = new Map<string, number>();
  for (const tags of tagsOf.values()) {
    for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const weight = (tag: string) => Math.log(posts.length / (counts.get(tag) ?? posts.length));
  const minScore = MIN_SCORE(posts.length);

  const related = new Map<string, Post[]>();
  for (const post of posts) {
    const mine = tagsOf.get(post.id)!;
    const scored = posts
      .filter((other) => other !== post)
      .map((other) => {
        let score = 0;
        for (const tag of tagsOf.get(other.id)!) if (mine.has(tag)) score += weight(tag);
        return { other, score };
      })
      .filter(({ score }) => score >= minScore)
      .sort((a, b) => b.score - a.score || b.other.data.date.getTime() - a.other.data.date.getTime());
    related.set(
      post.id,
      scored.slice(0, LIMIT).map(({ other }) => other),
    );
  }
  return related;
};

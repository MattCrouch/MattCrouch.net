import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({
    pattern: "**/index.md",
    base: "./src/content/posts",
    // "2026/01/year-of-the-personal-site/index.md" -> "2026/01/year-of-the-personal-site",
    // which is also the post's URL under /blog.
    generateId: ({ entry }) => entry.replace(/\/index\.md$/, ""),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      tags: z
        .array(z.union([z.string(), z.number()]).transform(String))
        .nullish()
        .transform((tags) => tags ?? []),
      featuredImage: image().optional(),
      // Optional hand-written summary; otherwise the first line of the post is used.
      summary: z.string().optional(),
    }),
});

export const collections = { posts };

import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getPosts, getSummary, postPath } from "#lib/posts.ts";

export const GET: APIRoute = async ({ site }) =>
  rss({
    title: "Matt Crouch",
    description: "A front end developer in the UK writing about CSS, browsers, the web and the occasional half marathon.",
    site: site!,
    items: (await getPosts()).map((post) => ({
      title: post.data.title,
      link: postPath(post),
      pubDate: post.data.date,
      description: getSummary(post),
      categories: post.data.tags,
    })),
    customData: "<language>en-gb</language>",
    // Post URLs have no trailing slash.
    trailingSlash: false,
  });

import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { render } from "astro:content";
import { getPosts, getSummary, postPath } from "#lib/posts.ts";

const FEED_SIZE = 30;

/** Feed readers resolve links against the feed, not the post, so make every root-relative URL absolute. */
const absolutise = (html: string, site: URL) =>
  html
    .replace(/(\s(?:href|src))="\/(?!\/)/g, `$1="${site.origin}/`)
    .replace(/\ssrcset="([^"]*)"/g, (_, set: string) =>
      ` srcset="${set.replace(/(^|,\s*)\/(?!\/)/g, `$1${site.origin}/`)}"`,
    );

export const GET: APIRoute = async ({ site }) => {
  // The full post goes in the feed, so readers and tools get the whole thing without scraping the page.
  const container = await AstroContainer.create();
  // Full text for the whole archive is ~1.5MB, fetched on every poll; readers keep what they've already seen.
  const posts = (await getPosts()).slice(0, FEED_SIZE);
  const items = await Promise.all(
    posts.map(async (post) => {
      const { Content } = await render(post);
      return {
        title: post.data.title,
        link: postPath(post),
        pubDate: post.data.date,
        description: getSummary(post),
        content: absolutise(await container.renderToString(Content), site!),
        categories: post.data.tags,
      };
    }),
  );

  return rss({
    title: "Matt Crouch",
    description: "A front end developer in the UK writing about CSS, JavaScript, browsers and the web platform.",
    site: site!,
    items,
    customData: "<language>en-gb</language>",
    // Post URLs have no trailing slash.
    trailingSlash: false,
  });
};

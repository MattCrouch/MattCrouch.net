/**
 * /llms.txt (https://llmstxt.org): a Markdown map of the site for AI tools.
 * Everything here comes from the posts, tags and site data, so it never needs editing by hand.
 */
import type { APIRoute } from "astro";
import { BIO, PROFILES } from "#data/site.ts";
import { FAVOURITES } from "#data/favourites.ts";
import { formatDate, getPosts, getSummary, getTagCounts, postPath, tagPath, toDescription, type Post } from "#lib/posts.ts";

/** Posts older than this go under "Optional", which tools can skip when short on room. */
const RECENT_YEARS = 10;
const TOP_TAGS = 12;

const PROFILE_NAMES: Record<keyof typeof PROFILES, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  lastfm: "Last.fm",
  strava: "Strava",
};

export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const text = (s: string) => s.replace(/([[\]])/g, "\\$1");
  const postLine = (post: Post, note = toDescription(getSummary(post))) =>
    `- [${text(post.data.title)}](${url(postPath(post))}) (${formatDate(post.data.date, "short")}): ${note}`;

  const posts = await getPosts();
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - RECENT_YEARS);
  const recent = posts.filter((post) => post.data.date >= cutoff);
  const older = posts.filter((post) => post.data.date < cutoff);
  const favourites = FAVOURITES.flatMap(({ id, why }) => {
    const post = posts.find((entry) => entry.id === id);
    return post ? [postLine(post, why)] : [];
  });
  const tags = (await getTagCounts()).slice(0, TOP_TAGS);
  const firstYear = posts.at(-1)!.data.date.getFullYear();

  const body = [
    "# Matt Crouch",
    "",
    `> ${BIO}`,
    "",
    `This is Matt's personal site and blog: ${posts.length} posts since ${firstYear}, mostly about CSS, JavaScript, browsers and the web platform, with some running, talks and side projects mixed in. Everything is written by Matt, in British English.`,
    "",
    "## About",
    "",
    `- [About Matt](${url("/about")}): background, work and how to get in touch`,
    `- [CV](${url("/MattCrouchCV.pdf")}): PDF`,
    ...Object.entries(PROFILES).map(
      ([key, href]) => `- [${PROFILE_NAMES[key as keyof typeof PROFILES]}](${href})`,
    ),
    "",
    ...(favourites.length ? ["## Start here", "", ...favourites, ""] : []),
    "## Topics",
    "",
    ...tags.map(({ tag, count }) => `- [${text(tag)}](${url(tagPath(tag))}): ${count} post${count === 1 ? "" : "s"}`),
    "",
    "## Writing",
    "",
    ...recent.map((post) => postLine(post)),
    "",
    "## Optional",
    "",
    `- [RSS feed](${url("/rss.xml")}): full text of the newest posts`,
    `- [Sitemap](${url("/sitemap-index.xml")}): every page`,
    `- [All writing](${url("/blog")}): the full archive, newest first`,
    ...older.map((post) => postLine(post)),
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};

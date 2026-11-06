// @ts-check
import { defineConfig, envField } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import vercel from "@astrojs/vercel";
import sitemap from "@astrojs/sitemap";
import remarkDirective from "remark-directive";
import { remarkAsides } from "./src/lib/markdown/remark-asides.ts";
import { rehypeFigures } from "./src/lib/markdown/rehype-figures.ts";

export default defineConfig({
  site: "https://mattcrouch.net",
  // Old Next URLs had no trailing slash, and every one of them has to keep working.
  // (The Vercel adapter writes /blog/foo as blog/foo/index.html and 308s /blog/foo/ to /blog/foo.)
  trailingSlash: "never",
  // Astro 7's default ("jsx") drops whitespace between inline elements, which glues words together in prose.
  compressHTML: true,
  adapter: vercel(),
  integrations: [
    sitemap({
      // The share-card endpoints are images, not pages.
      filter: (page) => !page.includes("/og/"),
    }),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkDirective, remarkAsides],
      rehypePlugins: [rehypeFigures],
    }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark-dimmed" },
      wrap: false,
    },
  },
  env: {
    schema: {
      GITHUB_PAT: envField.string({ context: "server", access: "secret", optional: true }),
      LAST_FM_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      STRAVA_API_CLIENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      STRAVA_API_CLIENT_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
      UPSTASH_REDIS_REST_URL: envField.string({ context: "server", access: "secret", optional: true }),
      UPSTASH_REDIS_REST_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
      // The Vercel Marketplace can name them the old Vercel KV way instead.
      KV_REST_API_URL: envField.string({ context: "server", access: "secret", optional: true }),
      KV_REST_API_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
});

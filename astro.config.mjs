// @ts-check
import { defineConfig, envField, fontProviders } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import vercel from "@astrojs/vercel";
import sitemap from "@astrojs/sitemap";
import remarkDirective from "remark-directive";
import { remarkAsides } from "./src/lib/markdown/remark-asides.ts";
import { rehypeFigures } from "./src/lib/markdown/rehype-figures.ts";
import { rehypeTables } from "./src/lib/markdown/rehype-tables.ts";
import { rehypeLinkedFiles } from "./src/lib/markdown/linked-files.ts";
import { fontsourceFaces } from "./src/lib/fonts.mjs";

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
  // Self-hosted fonts. Astro writes the @font-face rules, preloads the Latin files
  // (see Base.astro) and adds metric-matched fallbacks so text doesn't jump when they arrive.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Bricolage Grotesque",
      cssVariable: "--font-display",
      fallbacks: ["Arial Narrow", "system-ui", "sans-serif"],
      options: {
        variants: fontsourceFaces(
          "@fontsource-variable/bricolage-grotesque",
          (subset) => `bricolage-grotesque-${subset}-opsz-normal.woff2`,
          { weight: "200 800", style: "normal" },
        ),
      },
    },
    {
      provider: fontProviders.local(),
      name: "Newsreader",
      cssVariable: "--font-body",
      fallbacks: ["Georgia", "Times New Roman", "serif"],
      options: {
        variants: [
          ...fontsourceFaces(
            "@fontsource-variable/newsreader",
            (subset) => `newsreader-${subset}-wght-normal.woff2`,
            { weight: "200 800", style: "normal" },
          ),
          ...fontsourceFaces(
            "@fontsource-variable/newsreader",
            (subset) => `newsreader-${subset}-wght-italic.woff2`,
            { weight: "200 800", style: "italic" },
          ),
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "Caveat",
      cssVariable: "--font-hand",
      fallbacks: ["Marker Felt", "cursive"],
      options: {
        variants: fontsourceFaces("@fontsource/caveat", (subset) => `caveat-${subset}-500-normal.woff2`, {
          weight: "500",
          style: "normal",
        }),
      },
    },
  ],
  // Images in posts get a srcset, so phones download a size that fits instead of the
  // full desktop width. Astro's responsive styles stay off: prose.css sizes them.
  // The text column is at most ~716px, so 1440 covers it at 2x; the smaller sizes
  // cover phones at 2x and 3x. Astro's default list goes to 2560 for every image.
  // (`sizes` is set in rehype-figures.)
  image: {
    layout: "constrained",
    breakpoints: [480, 720, 1080, 1440],
  },
  // simple-icons is thousands of logos and the live tiles use four. Bundled, only those ship
  // in the server function; left external, the whole 11 MB package does.
  vite: { ssr: { noExternal: ["simple-icons"] } },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkDirective, remarkAsides],
      rehypePlugins: [rehypeFigures, rehypeTables, rehypeLinkedFiles],
    }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark-dimmed" },
      wrap: false,
    },
  },
  env: {
    schema: {
      GITHUB_PAT: envField.string({ context: "server", access: "secret", optional: true }),
      SPOTIFY_CLIENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      SPOTIFY_CLIENT_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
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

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
  // Self-hosted fonts: Astro downloads them from Google at build time and serves them from this
  // site. It writes the @font-face rules, preloads the Latin files (see Base.astro) and adds
  // metric-matched fallbacks so text doesn't jump when they arrive.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Bricolage Grotesque",
      cssVariable: "--font-display",
      weights: ["200 800"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Arial Narrow", "system-ui", "sans-serif"],
      // The optical-size axis matters from 13px tags up to the huge hero heading.
      options: { experimental: { variableAxis: { opsz: [["12", "96"]] } } },
    },
    {
      provider: fontProviders.google(),
      name: "Newsreader",
      cssVariable: "--font-body",
      weights: ["200 800"],
      styles: ["normal", "italic"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Georgia", "Times New Roman", "serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Caveat",
      cssVariable: "--font-hand",
      weights: [500],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Marker Felt", "cursive"],
    },
    // Only for the share cards (see og.ts), because Satori can't use variable fonts.
    // They're TTF because Google serves that format as one file per weight.
    {
      provider: fontProviders.google(),
      name: "Bricolage Grotesque",
      cssVariable: "--font-card-display",
      weights: [500, 800],
      styles: ["normal"],
      subsets: ["latin"],
      formats: ["ttf"],
    },
    {
      provider: fontProviders.google(),
      name: "Caveat",
      cssVariable: "--font-card-hand",
      weights: [500],
      styles: ["normal"],
      subsets: ["latin"],
      formats: ["ttf"],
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
  // Left external, all 11 MB of simple-icons ships in the server function.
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

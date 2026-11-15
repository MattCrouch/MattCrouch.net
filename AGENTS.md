# AGENTS.md

Notes for coding agents working on mattcrouch.net. See README.md for setup and how posts are written.

## The site

- Astro 7 with the Vercel adapter. Almost every page is static; the exceptions are the homepage's live tiles (server islands, `server:defer`) and `/api/hits`.
- Posts are Markdown in `src/content/posts/<year>/<month>/<slug>/index.md`, with their images alongside. The folder path is the URL under `/blog`. The schema is in `src/content.config.ts`.
- Styles are plain CSS. Design tokens (colours, fonts, spacing) live in `src/styles/tokens.css`, with a dark theme under `prefers-color-scheme: dark`. Use the tokens rather than new hex values.
- `src/data/` holds hand-edited content: profile links and handles (`site.ts`), homepage stickers, and favourite posts.
- Import paths use the aliases in `package.json` (`#lib/*`, `#components/*`, and so on).

## Before you finish

- Run `npm run check` and `npm run build`. If you touched routing, URLs, redirects or `astro.config.mjs`, run `npm run check:urls` after the build. Old links from the Next.js site must keep working.
- Check visual changes in both light and dark mode, and at phone width.
- Write British English in user-facing copy.

## Things that depend on each other

Some things are kept in step by hand, and nothing fails when they drift apart. If you change one side, change the other.

**Colours outside the CSS.** These copy values from `src/styles/tokens.css` because they can't read CSS variables:
- `src/lib/og.ts` (`COLOURS`): the share-card images.
- `theme-color` meta tags in `src/layouts/Base.astro`.
- `public/site.webmanifest`: `theme_color` and `background_color`.

**The favicon and the app icons.** `public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` are static copies of the "mc." sticker in `public/favicon.svg`. If the favicon changes, regenerate them. The maskable icon keeps the sticker within the middle 80% on a solid background, because Android crops it.

**Security headers in `vercel.json`.** They fail silently, far from the cause:
- `Permissions-Policy` turns off camera, microphone, location, payment, USB, screen capture and similar features for the site and anything embedded in it. A new embed that needs one of these won't work inside a post, and the only sign is a console warning. Allow that feature for the embed's origin rather than removing the header.
- `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN` stop other sites showing these pages in an iframe. If the site should be embeddable somewhere, those two need changing together.
- YouTube embeds rely on fullscreen, autoplay and the motion sensors staying allowed, so don't add those to the policy.
- There's deliberately no full Content-Security-Policy yet. Adding one means hashes for the inline scripts in `Base.astro` (the back/forward check and the speculation rules), and allowing the iframe hosts used in old posts (YouTube, youtube-nocookie, Slideshare).

**Profiles.** `PROFILES` in `src/data/site.ts` feeds the footer, schema.org `sameAs`, `rel="me"` links, `/llms.txt` (which also has its own `PROFILE_NAMES`) and the live tiles. Adding or removing a profile means updating `PROFILE_NAMES` too. Mastodon also has `MASTODON_HANDLE` for the `fediverse:creator` tag. The Bluesky handle is the domain itself, verified by the `_atproto` DNS record, so changing DNS can break it.

**Inline scripts and speculation rules.** Speculation rules in `Base.astro` prefetch same-site links but skip `/api/*`, `/og/*`, PDFs and XML. They prefetch rather than prerender on purpose: a prerendered homepage would run the hit counter for a visit nobody made.

**The hit counter.** `/api/hits` counts a POST once per browser session (the client keeps track in `sessionStorage`), and once per hashed IP address per 15 minutes (on the server, in Redis). Local dev only reads the real counter, never increments it.

**Crawlers.** `public/robots.txt` welcomes search engines and AI answer bots, and turns away AI training crawlers. New bot names appear regularly, so keep the lists current rather than switching to allow-all or block-all.

**Print.** Print styles sit in `@media print` blocks in `tokens.css` (white paper in either theme), `global.css` (hides nav, footer and embeds) and `prose.css` (single column, link URLs written out). Shiki's dark code theme is screen-only, so printed code keeps the light colours. A new site-wide component that shouldn't print needs hiding there.

## Commits

Commit messages are one sentence describing the visible change, in plain language (for example "Stickers appear in place instead of jumping"), with detail in the body if needed.

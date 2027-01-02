# AGENTS.md

Notes for coding agents working on mattcrouch.net. See README.md for setup and how posts are written.

## The site

- Astro 7 with the Vercel adapter. Almost every page is static; the exceptions are the homepage's live tiles (server islands, `server:defer`) and `/api/hits`.
- Posts are Markdown in `src/content/posts/<year>/<month>/<slug>/index.md`, with their images alongside. The folder path is the URL under `/blog`. The schema is in `src/content.config.ts`.
- Iframes and videos in posts are written as HTML. Give each one `loading="lazy"`, unless it's on screen when the page opens.
- Styles are plain CSS. Design tokens (colours, fonts, spacing) live in `src/styles/tokens.css`, with a dark theme under `prefers-color-scheme: dark`. Use the tokens rather than new hex values.
- `src/data/` holds hand-edited content: profile links and handles (`site.ts`), homepage stickers, and favourite posts.
- Import paths use the aliases in `package.json` (`#lib/*`, `#components/*`, and so on).

## Before you finish

- Run `npm run check` and `npm run build`. If you touched routing, URLs, redirects or `astro.config.mjs`, run `npm run check:urls` after the build. Old links from the Next.js site must keep working.
- Check visual changes in both light and dark mode, and at phone width.
- Write British English in user-facing copy.

## Things that depend on each other

Some things are kept in step by hand, and nothing fails when they drift apart. If you change one side, change the other.

**Colours outside the CSS.** `src/lib/palette.ts` reads the share-card and `theme-color` colours from `src/styles/tokens.css`, so those follow by themselves. `public/site.webmanifest` is a static file that copies them by hand: `theme_color` and `background_color`.

**Fonts.** The page fonts come from Google at build time, through `fonts` in `astro.config.mjs`. If Google can't be reached, Astro only warns, so `Base.astro` fails the build rather than publish without them. The share cards have their own fixed-weight entries in the same list (`--font-card-*`), because Satori can't use variable fonts. A change of typeface means changing both.

**The favicon and the app icons.** `public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` are static copies of the "mc." sticker in `public/favicon.svg`. If the favicon changes, regenerate them. The maskable icon keeps the sticker within the middle 80% on a solid background, because Android crops it.

**Security headers in `vercel.json`.** They fail silently, far from the cause:
- `Permissions-Policy` turns off camera, microphone, location, payment, USB, screen capture and similar features for the site and anything embedded in it. A new embed that needs one of these won't work inside a post, and the only sign is a console warning. Allow that feature for the embed's origin rather than removing the header.
- `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN` stop other sites showing these pages in an iframe. If the site should be embeddable somewhere, those two need changing together.
- YouTube embeds rely on fullscreen, autoplay and the motion sensors staying allowed, so don't add those to the policy.
- There's deliberately no full Content-Security-Policy yet. Adding one means hashes for the inline scripts in `Base.astro` (the back/forward check and the speculation rules), and allowing the iframe hosts used in old posts (YouTube, Slideshare).

**Profiles.** `PROFILES` in `src/data/site.ts` feeds the footer, schema.org `sameAs`, `rel="me"` links, `/llms.txt` and the live tiles. Each entry has the `name` to show and its `href`. Mastodon also has `MASTODON_HANDLE` for the `fediverse:creator` tag. The music tile reads from Spotify but links to Last.fm, which only stays current while Spotify scrobbles to it. If scrobbling stops, switch the `lastfm` profile to Spotify. The Bluesky handle is the domain itself, verified by the `_atproto` DNS record, so changing DNS can break it.

**Inline scripts and speculation rules.** Speculation rules in `Base.astro` prefetch same-site links but skip `/api/*`, `/og/*`, PDFs and XML. They prefetch rather than prerender on purpose: a prerendered homepage would run the hit counter for a visit nobody made.

**The hit counter.** `/api/hits` counts a POST once per browser session (the client keeps track in `sessionStorage`), and once per hashed IP address per 15 minutes (on the server, in Redis). Local dev only reads the real counter, never increments it.

**Crawlers.** `public/robots.txt` welcomes search engines and AI answer bots, and turns away AI training crawlers. New bot names appear regularly, so keep the lists current rather than switching to allow-all or block-all.

**Print.** Print styles sit in `@media print` blocks in `tokens.css` (white paper in either theme), `global.css` (hides nav, footer and embeds) and `prose.css` (single column, link URLs written out). Shiki's dark code theme is screen-only, so printed code keeps the light colours. A new site-wide component that shouldn't print needs hiding there.

## Conventions from the rebuild

Settled by trial and error, so stick to them:

- One link style: plain at rest, wavy underline on hover. Use `<Arrow />`, never a text "→".
- Taped images don't move on hover, because they're taped down.
- Keep it light. Matt would rather skip a feature than add processing or complexity for a small gain.
- Animations only decorate: everything must be visible at rest, without JavaScript and under reduced motion. Prefer springy movement to blurs and fades.
- A new intro animation needs a `:root.returning` rule so it doesn't replay on back/forward (see `Hero.astro`).
- Keyframe names are global even in scoped styles, so make each one unique.
- Hover effects and spins use `rotate`, `translate` and `scale` rather than `transform`, so animations don't override each other.
- Prefer self-documenting code to heavy commenting: clear names and small helpers should say what the code does. Keep comments for what the code can't say, such as a browser quirk or a non-obvious reason, and keep them short.

## Copy

- Front end and technical work lead. Running and the rest are a supporting cast, so keep them out of the hero and the descriptions.
- Keep the hero short. Matt edits copy closely, so offer variants rather than rewriting wholesale.
- CV links open the PDF in the browser. A forced download was tried and dropped, because it surprised people, especially on phones.

## Live tiles and testing

- Vercel strips `s-maxage` before responses reach the browser, so check edge caching with curl and `x-vercel-cache`, not devtools. Send a GET (`curl -s -D - -o /dev/null <url>`), not `curl -I`: HEAD requests always miss the cache. A tile's island URL, with its `e=` parameter, is in the homepage's network requests, and the site is served from `www.`.
- Strava's API needs a Premium subscription. If the run tile shows its fallback, check the subscription is still active before debugging the code.
- Never print the values in `.env.local`.
- To watch a server island arrive, add a temporary delay to the tile, and remove it before committing.
- After changing a Markdown plugin in `src/lib/markdown/`, restart the dev server with `npm run dev -- --force`. Astro caches rendered posts and only re-renders one when it or `astro.config.mjs` changes, not when a plugin file the config imports changes, so a plain restart keeps showing the old output. The dev cache is `.astro/data-store.json`; builds have their own in `node_modules/.astro`, and `npm run build -- --force` clears that.
- Browser pane screenshots can be stale, so measure with JavaScript instead. Check overflow at several widths, not just 375px. To test the back button, call `history.back()` from the page.

## Commits and pull requests

Commit messages are one sentence describing the visible change, in plain language (for example "Stickers appear in place instead of jumping"), with detail in the body if needed.

Pull request descriptions follow `.github/pull_request_template.md`: what changed, why, the fix, and testing. GitHub fills it in on the website, but `gh pr create --body` skips it, so copy the sections over when writing the body yourself. Write them in your own words, not as a retelling of how Matt reported the problem. They should make sense to someone reading the PR on its own, without the conversation behind it.

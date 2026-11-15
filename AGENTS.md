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

## Design conventions

These were settled by trial and error, so stick to them rather than reinventing:

- **Links** have one style: plain at rest, with a wavy underline on hover (`text-decoration: underline wavy`; `border-bottom-style: wavy` isn't valid CSS). Nav links get the hand-drawn scribble circle instead.
- **Arrows** use the `<Arrow />` component (an SVG that nudges on hover; pass `back` for the other direction), never a text "→".
- **Tape** on images is the shared `.tape` class in `global.css`. Set its colour with `background-color` only, because the background image carries the paper texture. Taped images don't move or grow on hover, because they're taped down.
- **Platform logos** come from `simple-icons`, through `tiles/PlatformLink.astro`: one colour, small, top right of a tile. Live tiles link to the profile with the logo rather than a "Follow me" link, and so do their fallbacks.
- **Only stickers have depth.** Everything else stays flat.
- **Keep it light.** Matt would rather skip a feature than add processing or complexity for a small gain. For example, the 404 page picks a random old post on the client instead of guessing what you meant.

## Animation

- **Everything is visible at rest.** Animations only decorate. Reduced motion turns them off, and without JavaScript (or in a browser without scroll triggers) the page is still complete.
- **Tile reveals** only run under `:root.reveal`, which `src/scripts/tiles.ts` adds. Browsers with `timeline-trigger` start them from CSS; elsewhere an IntersectionObserver adds `.is-in`. Keep both paths working (see the comment in `home.css`).
- **Back and forward.** When the page wasn't kept in the back/forward cache, the inline script in `Base.astro` adds `:root.returning`, and intro animations finish instantly instead of replaying. A new intro animation needs the same treatment: under `:root.returning`, set `animation-duration: 0s; animation-delay: 0s`. That only works if the animation has `forwards` or `both` fill, so it ends in its final state.
- **Keyframe names are global**, even in scoped Astro styles, so give each one a name unique to the site (`about-swipe`, not `swipe`).
- **Don't let animations fight over `transform`.** Hover effects and spins use the individual `rotate`, `translate` and `scale` properties. The live tile arrival animates a registered `@property --arrive`, which the children read, so it doesn't override their own animations.
- **Movement over blur.** Matt didn't like a blur and fade when live tiles arrived. Springy movement (`--ease-spring`) suits the site better.

## Live tiles

- Server islands have to be imported with relative paths. Astro can't resolve the `#` aliases for them.
- Each tile has a fallback (`TileFallback.astro`) the same size as the real tile. It's used while the tile loads and when the API fails, so the page never jumps.
- `cacheTile()` in `src/lib/live/cache.ts` sets the edge cache. Fresh data is cached for minutes and served stale while it refreshes, but a failed fetch is only cached for 30 seconds. Vercel strips `s-maxage` before the response reaches the browser, so check caching with `curl -sI` and the `x-vercel-cache` header, not in devtools.
- As of November 2026, Strava's API is paywalled and the app is inactive, so the run tile shows its fallback. That's expected.
- Never print the values in `.env.local`, and don't paste them into chat or logs.

## Copy

- The site leads with front end and technical work. Running, Pokémon and the rest are a supporting cast, not the headline. Don't let them creep back into the hero or the descriptions.
- Short beats thorough in the hero. Matt edits copy closely, so offer a variant rather than rewriting wholesale.
- The CV links open the PDF in the browser. A forced download was tried and dropped, because a "CV" link that downloads a file surprises people, especially on phones.

## Testing tips

- To watch a server island arrive, add a temporary delay to the tile's frontmatter, then remove it before committing.
- Screenshots in the browser pane are sometimes stale or blank. Measuring with JavaScript (`getBoundingClientRect`, `getAnimations()`, `scrollWidth` against `clientWidth`) is more reliable.
- Check horizontal overflow at several widths, not just 375px. The 404 page once overflowed only between 600 and 630px.
- To test the back button, follow a link with `navigate`, then call `history.back()` from the page. `navigate` with `"back"` doesn't work in the pane.

## Commits

Commit messages are one sentence describing the visible change, in plain language (for example "Stickers appear in place instead of jumping"), with detail in the body if needed.

# mattcrouch.net

The source for [mattcrouch.net](https://www.mattcrouch.net), my little corner of the web. It's built with [Astro](https://astro.build) and plain CSS, and comes with stickers you can fling around the page and live tiles that tell on me: what I'm listening to, where I've run and what I've been posting.

## Running it

Needs Node 26 (see `.nvmrc`).

```bash
npm install
npm run dev
```

The site runs at http://localhost:4321.

The homepage's live tiles (Spotify, Strava, Bluesky, GitHub) and the hit counter need API keys. Without them, the tiles show plain links and the counter shows dashes, so everything else works without any setup. To fill them in, copy `.env.example` to `.env.local`, or pull the real values with `vercel env pull .env.local`.

## Writing a post

Each post is a folder under `src/content/posts/<year>/<month>/<slug>/`, with an `index.md` and its images next to it. The folder path is also the post's address: `src/content/posts/2026/09/wisdom-of-the-crowd` is served at `/blog/2026/09/wisdom-of-the-crowd`.

```md
---
title: Wisdom of the Crowd
date: 2026-09-18 12:00:00
featuredImage: ./wisdom-of-the-crowd.jpg # optional: the list thumbnail and share card
summary: A line for search results and link previews. # optional: otherwise the first paragraph is used
tags:
  - TV
---
```

Besides ordinary Markdown, posts can have margin notes and pull quotes:

```md
:::note[Optional label]
Sits in the margin on wide screens.
:::

:::pull
A short line to shout about.
:::
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/margin-note-dark.png" />
  <img src="docs/margin-note-light.png" alt="A paragraph with a margin note beside it: a small uppercase label above a tilted handwritten line, with a pink rule down its left edge." width="1080" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pull-quote-dark.png" />
  <img src="docs/pull-quote-light.png" alt="A pull quote: a short line in large bold type with a pink highlighter behind it." width="792" />
</picture>

On narrower screens, margin notes drop into the flow below the paragraph before them.

Videos live in the post's folder too. Compress a screen recording to MP4 first (H.264, 960px wide, about 700kbps), put it next to `index.md` and add it as HTML, with the video's own width and height:

```html
<video autoplay controls muted loop playsinline width="960" height="548" aria-label="What the video shows">
  <source src="./view-transition.mp4" type="video/mp4" />
</video>
```

The file is published next to the post. Short, silent clips can `autoplay`, as long as they keep `controls` so the reader can pause them. They stay paused for anyone who prefers reduced motion. Don't commit the original `.mov`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Production build into `.vercel/output` |
| `npm run check` | Type-check everything, including post frontmatter |
| `npm run check:urls` | After a build: checks every address the old Next.js site served still exists |
| `npm run check:links` | After a build: checks every internal link leads to something in the build |

## Deploying

Pushing to GitHub deploys through Vercel: `main` goes live, and other branches get preview deployments.

GitHub Actions type-checks every pull request (`.github/workflows/checks.yml`). It runs separately from the Vercel deploy and doesn't hold it up.

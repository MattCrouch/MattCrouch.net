---
name: new-post
description: Set up a new blog post on this site — branch, folder, frontmatter and an outline to write into. Use when Matt says he wants to start, set up or write a new post or article.
---

# Starting a new post

The README's "Writing a post" section is the reference for the format: frontmatter, margin notes, pull quotes and videos. This skill covers the steps and the choices to make each time.

## 1. Gather what the post is about

Before asking Matt anything, check what you already have. The context usually comes from one of these:

- **The session so far.** Matt often talks a post through first, or starts one after building something here. Use that discussion, and the code or commits it covered, for the angle, the main points and the outline.
- **Notes or a draft in Notion.** If Matt links a page, fetch it with `notion-fetch`. If he names one, find it with `notion-search` and confirm it's the right page before going on. Notes become the outline. If it's a draft, bring his wording across as it is, converted to Markdown, rather than rewriting it. Images in the page don't come across, so list them where they belong in the post for Matt to add.
- **Neither.** Ask what the post is about, in a line or two.

From that, work out:

- **Title**, in sentence case ("Turning a run into a doodle"). Use Matt's if he has one. Otherwise suggest a couple and let him pick.
- **Slug**: the title in lowercase kebab-case, minus punctuation and filler words if it gets long (`Rolling the dice with CSS random()` → `rolling-the-dice-with-css-random`).
- **Date**: today, at `12:00:00`.
- **Summary** and **tags**: see below.

Only ask about what's still missing.

## 2. Make a branch

There's no draft flag: a post goes live as soon as it reaches `main`. So every post starts on its own branch, cut from an up-to-date `main`, named `post-<short-slug>` (for example `post-css-random`). Don't switch branches with uncommitted work in the way. Ask what to do with it first.

## 3. Create the files

`src/content/posts/<year>/<month>/<slug>/index.md`, with the month zero-padded. Images, screenshots and videos go in the same folder.

```md
---
title: Rolling the dice with CSS random()
date: 2026-12-20 12:00:00
summary: What CSS random() can do, and how the tiles on my homepage use it to land a little differently on every visit.
tags:
  - CSS
  - Animation
  - Personal site
---

<!--
Intro.
- The hook, and why it matters now.
-->

## First section

<!--
- Points to cover.
-->
```

- **Summary**: always include one, written as a single plain sentence. It shows in search results and link previews.
- **featuredImage**: leave it out until there's an image. Add `featuredImage: ./<file>` once there's a screenshot.
- **Body**: if there was a Notion draft, its text, as above. Otherwise an outline of `##` headings and HTML-comment notes built from what you gathered, not prose. Matt writes the post himself. Only draft prose when he asks for it, and then use the `my-voice` skill.

## Tags

Choose tags for what this post is actually about, not from a stock list. A tag belongs if a reader browsing it would want this post: the technologies it covers in some depth, and its subject. A passing mention doesn't count.

Then match each one to an existing tag where there is one, so spelling and capitalisation stay consistent (`JavaScript`, not `Javascript`). To list them, grep `tags:` across `src/content/posts`. A new tag is fine when nothing existing fits.

- Add `Personal site` only when the post is about something on this site.
- Put technical tags first. Front-end work leads, and running and the rest are a supporting cast.
- Usually three to six. Fewer is fine for a narrow post.

When you show Matt the new post, say which tags you chose and why in a line, so he can adjust them.

## 4. Check it

- Run `npm run check`. It validates the frontmatter.
- Open `/blog/<year>/<month>/<slug>` on the dev server in the browser pane to confirm it renders.

## 5. Commit when asked

Only commit when Matt asks. Past posts went in as "A new post about <topic>", for example "A new post about how the run tile draws its route". Don't commit original `.mov` files, only the compressed MP4s.

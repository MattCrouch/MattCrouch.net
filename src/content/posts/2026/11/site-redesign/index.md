---
title: Rebuilding the site
date: 2026-11-29 12:00:00
featuredImage: ./redesign-screenshot.png
summary: "Moving from Next to Astro, with server islands, view transitions and scroll-triggered animations along the way."
tags:
  - Astro
  - CSS
  - JavaScript
  - Animation
  - Performance
  - Personal site
  - AI
  - Claude
---

It was about time the site got a redesign. It's [been a while][Pages from Mefax post] since its last coat of paint, and it never really felt like one whole site.

There's a whole new stack it's sitting on. It's got a bit of colour, some personality, and actually shows off some front end work. It's using all the latest funky browser features. However, I ended up building this a lot differently to how I normally would. But I'll get back to that...

:::note
Don't worry, the old Ceefax layout lives on in [CodePen][Ceefax Personal Homepage on CodePen].
:::

![Site redesign screenshot][Redesign screenshot]

## From Next to Astro

The previous site was built in Next. It was built as a way to get to know the framework and what it can do and it certainly did that.

Next can do so much, but that was kind of the problem. I made use of the file routing, the static generation and ISR but little else. Its built-in components for things like font handling and image optimising were great, but not enough to keep me there. It was way too over-complicated for what is essentially a blog with legs.

The posts here had their own folder setup where the Markdown was in one place but all the images were in a public folder entirely separate. I had tried a function that moved them from a content folder to a public one on build but it made the whole thing chug. It wasn't a great place to write things in.

I stripped out all the custom loaders, CSS modules and Supabase config (don't ask) and switched to [Astro][Astro.js]. It's better suited to content-driven sites like this one, but also gives me a way to sprinkle in some JavaScript when I need to.

There are so many bits to Astro that I really like. A lot of the posts follow a similar structure, so using Astro's content collections I can build a schema to build [tag pages][Personal Site tag page] without crashing. I can add something like an [RSS feed][RSS Feed] by just making an `rss.xml.ts` file and letting it get on with it. I can keep all my Vercel gubbins with its neat adapter setup too, so I can get some analytics without needing to blast you with cookies.

But my favourite feature is server islands 🏝️

## Server islands

It's a little bit sad to love a feature so much, but once I tried it it made total sense. Why aren't all the frameworks like this?

[Server islands][Server Island Astro docs] are opt-in sections of an otherwise static page that get populated with dynamic content. Astro builds the static parts once and serves them straight from the cache, then fetches the fancy stuff separately once the page has loaded.

![Now Playing tile][Now Playing tile]

Most of the homepage never changes between visits so it's generated once and served straight from the cache. But I've now got live tiles streaming in a bunch of info about me and the site, which updates quite often. I don't want to have to rebuild and ship a new homepage each time I play Temperature by Sean Paul - which happens _a lot_ - so I have it pop in later with a server island.

On the authoring side it's a case of marking a component with a `server:defer` directive and Astro does the rest. The component can do whatever it needs to, like fetch the most recent song, and define what it looks like once rendered. Astro makes a separate request for these and updates the page. The island's content can then be cached and served from Vercel's CDN, but it would work on any server Astro can run on. Most visitors just get it straight from the edge.

So there's no need to slow down the loading of the entire page just to fetch the latest Strava run or GitHub commit. It just pops in when it's ready. My previous setup with Next's ISR needed to rebuild the homepage each time, but no more!

## Page transitions

I went back to bricks with this site design, which allowed me to add some newer tricks of the web. I've wanted an excuse to play with [view transitions][CSS View Transitions]. No JavaScript required!

<video autoplay controls muted loop playsinline width="960" height="548" aria-label="Clicking a post title on the homepage, which morphs into the post's heading, then going back" loading="lazy">
  <source src="./view-transition.mp4" type="video/mp4" />
</video>

:::note
Astro does provide some tooling for view transitions but it would all be a bit overkill for this use-case.
:::

By default, if you click an internal link it's going to do a lovely crossfade between the pages. But for some parts, like blog post titles, it's going to morph between them too. Smooth.

That's all done with a few lines of CSS:

```css
@view-transition {
  navigation: auto;
}

::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 0.3s;
}

::view-transition-group(*) {
  animation-duration: 0.5s;
  animation-timing-function: var(--ease-out);
}
```

Each post gets a `view-transition-name` generated from its URL, the browser sees they match between the pages and handles the rest for me. I've sprinkled in some [speculation rules][Speculation Rules API] to start loading the link as it looks like you want to follow it so - assuming your browser supports it all - you barely notice it.

A little progressive enhancement. So 2009.

## Scroll-triggered animations

Speaking of. You may have spotted a neat animation on the homepage too.

<video autoplay controls muted loop playsinline width="960" height="548" aria-label="Scrolling down the homepage as the tiles and their contents animate into place" loading="lazy">
  <source src="./scroll-animation.mp4" type="video/mp4" />
</video>

One thing I've wanted to get better at is animation on the web. I've always played it safe, and this site felt like the excuse to be braver. Scroll animations go wrong quickly, but when they're sharp and well timed they add a lot of character.

These use [scroll-triggered animations][CSS Scroll-triggered Animations] to slide themselves in as needed. Instead of using the scroll position as a timeline, it's using it to trigger animations instead.

```css
@supports (timeline-trigger: --t view()) {
  :root.reveal :is(.tile, .shead) {
    timeline-trigger: --in view() entry 25% exit 100%;
    trigger-scope: --in;
  }
  :root.reveal :is(.tile, .shead h2 span, …) {
    animation-trigger: --in play-once;
  }
}
```

Each revealed element is keeping a lookout for where it is in the `view`. When a quarter of it has scrolled into view, its animation is triggered and it pops up!

```css
:root.reveal .tile {
  animation: tile-in 0.8s var(--ease-out) both;
}
@keyframes tile-in {
  0% {
    transform: translateY(120px) rotate(var(--tr, -3deg)) scale(0.82);
  }
  70% {
    transform: translateY(-8px) rotate(calc(var(--tr, -3deg) * -0.2))
      scale(1.015);
  }
  100% {
    transform: none;
  }
}
```

All of this would have taken some amount of JavaScript before, but now it's mostly CSS, with a dash of JavaScript to switch it on and cover browsers that can't do it yet. You can turn it off with your device's reduced motion setting if animations aren't your thing, and if they don't work in your browser then that's absolutely fine. I'm not going to force it. It's how the web should work.

## Designing and building with AI

One last new thing with this website - it was built with AI assistance. The content is mine, the visual direction is mine, but the bulk of the work is all Claude.

I know a nice design when I see one, but I struggle to come up with something myself. I'll get stuck in the weeds in a minute detail, or fumble over the right way to set up some routing, and I'd never get it finished. Claude helped me get this redesign off the ground and did all the heavy lifting for me - for better or worse.

I'm conflicted. On the one hand, it was incredibly depressing watching an agent casually burp out a website I would have been paid money to create even just a couple of years ago. On the other, I'm so glad I didn't have to hand-tweak 164 Markdown files this time around.

Claude was able to take my muddled design inspiration from sites like [Leonardo][Leonardo.ai] and [Hyperblam][Hyperblam] and bring it together into a site that's my own. I don't think it'll ever feel like I made it myself quite like how it used to, but that's the world we live in these days. There are still my own stamps on things, like the stickers and the animations. There's scope for my own code too. It's my [personal site][Year of the Personal Site post] after all.

My role as a front end developer has changed. It's now managing the scoping, the tweaking and the finessing and not just the code. I'm tentatively excited by the prospects, even if I can see Claude chasing me down in the rear-view mirror.

[Pages from Mefax post]: /blog/2025/03/pages-from-me-fax
[Ceefax Personal Homepage on CodePen]: https://codepen.io/editor/MattCrouchUK/pen/01a1c7ab-484d-74f8-9412-98f2b91b8753
[Astro.js]: https://astro.build/
[Personal Site tag page]: /blog/tag/personal-site
[RSS Feed]: /rss.xml
[Server Island Astro docs]: https://docs.astro.build/en/guides/server-islands/
[CSS View Transitions]: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/View_transitions
[Speculation Rules API]: https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API
[CSS Scroll-triggered Animations]: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Animation_triggers/Using_scroll-triggered_animations
[Leonardo.ai]: https://leonardo.ai/
[Hyperblam]: https://hyperblam.how/
[Year of the personal site post]: /blog/2026/01/year-of-the-personal-site
[Redesign screenshot]: ./redesign-screenshot.png
[Now Playing tile]: ./now-playing-tile.png

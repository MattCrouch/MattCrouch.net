---
title: Rolling the dice with CSS random()
date: 2026-12-20 12:00:00
summary: What CSS random() can do, and how this site uses it to make things a little bit kooky
tags:
  - CSS
  - Animation
  - Random
  - Personal site
---

Like everyone in 2009 I was "so random". In an age of 1337 speak, OwO and [badgers][Badgers Weebl music video] you can find me sporting a hearty fringe giving out glowsticks in Trafalgar Square.

![A selfie of Matt from 2009 standing on top the fourth plinth in Trafalgar square][so random]

These days I leave my randomness up to the computers. They are far less cringe.

On the web that's typically a JavaScript thing. If we wanted to add a bit of randomness into our styles, we would need either to inject it with `Math.random()` and some inline styles or preprocess it with Sass.

Now your styles can do it natively - no build step required. Meet the `random()` function.

<!--
Intro: why it's worth a post.
- Randomness in CSS used to mean Sass's random(), picked once at build time so everyone gets the same "random" value, or JavaScript writing custom properties.
- Now CSS does it natively, per element, with no build step or script.
- Support: MDN lists Chrome and Edge 156, Firefox 161 and Safari 26.2. Safari only got some of the value-sharing options in 27.3.
-->

## What random() can do

<!--
The tour. One short example for each.
-->

### The basics

<!--
- random(min, max) returns a value between the two.
- Any numeric type, as long as both ends match: numbers, lengths, angles, times, percentages. So rotations, sizes, positions, animation delays and durations.
- Works inside calc() and colour functions, e.g. a random hue in hsl().
-->

### Steps

<!--
- An optional third argument snaps to multiples: random(0deg, 360deg, 90deg) only ever gives quarter turns.
- Handy for keeping things on a grid or to a fixed set of sizes.
-->

### When it's picked

<!--
- Once per page load, when styles are computed. It doesn't re-roll on hover or restyle.
- Suits things that should look hand-placed and then stay put, not anything that should look the same on every visit.
-->

### Who gets the same value

<!--
- auto, the default: a fresh value per element, per property and per random() within one.
- A name, random(--wobble, …): everything using that name gets the same value, across elements too. Add element-scoped to keep it varying per element.
- property-scoped and property-index-scoped add the property, or the property and position, to the name.
- fixed <number>: a point from 0 up to 1, used as the random value directly. Mainly for testing.
- Check the exact syntax against the spec before publishing.
-->

### random-item()

<!--
- Picks from a list of whole values instead of a range: keywords, colours, font lists (wrap ones with commas in {}).
- The key is required here, for parsing reasons: random-item(--foo, --bar, --baz) would be ambiguous otherwise.
- Behaves like var(): valid when parsed, substituted when styles are computed. A pick that doesn't suit the property makes it invalid, rather than falling back. Children inherit the pick.
- fixed picks by slice: the 0 to 1 range is cut into one slice per item, so fixed 0 is always the first and fixed 1 the last.
- Not in Chrome yet (Safari 27.3, Firefox only in preview), so maybe a short "coming soon" note.
-->

<!--
CodePen embed: a grid of small squares, each with a random rotation, size and hue. Toggles for steps and for sharing a value, and a re-roll button that reloads the pen.
Copy the iframe pattern from the "3 ways to build" post, with a link inside as the fallback.
Keep one static figure beside it, because embeds are hidden when printing.
-->

## Using it on this site

<!--
The worked example, with the gotchas I hit along the way.
- The homepage tiles slap in like stickers. Each had a hand-set angle (eight nth-of-type rules), so they came in exactly the same way on every visit.
- Now each picks its own: odd tiles from -7° to -2°, even tiles from 2° to 7°, so they still come in from alternate sides. Random, but not too random.
- Link back to the site redesign post, which shows the tile-in keyframes (with the old --tr name).
- Video: two reloads side by side, with the tiles landing at different angles.
-->

### Custom properties

<!--
- The angle lives in --tile-tilt, which tile-in uses twice: at 0%, and reversed and scaled down at 70% for the overshoot.
- An unregistered custom property keeps random() as raw text, so each var() picks its own angle, and the overshoot stops mirroring the start.
- Fix: register it with @property as an <angle>, so it resolves once per element.
-->

### Fallbacks

<!--
- The usual trick of a plain declaration followed by the new one doesn't work. Custom properties accept any value, so the browser never drops the random() line as invalid.
- Use @supports (rotate: random(1deg, 2deg)) instead, and the fixed angles stay as the fallback.
-->

### Elements that get replaced

<!--
- The music, Strava, Bluesky and GitHub tiles are server islands. They replace a loading placeholder, often part-way through its slap-in.
- The real tile is a new element, so random() gives it a new angle, and it jumped mid-tumble (up to about 5°).
- Fix: tiles.ts records each placeholder's --tile-tilt and gives it to the tile that replaces it.
- Related: the real tile also carries on the placeholder's slap-in from where it had got to, instead of skipping it.
- The general point: the value belongs to the element, so anything that swaps elements (islands, frameworks re-rendering) needs to carry it over.
-->

## Wrapping up

You can make use of `random()` right now. It ships in the latest versions of the main browsers - Chrome/Edge 156, Firefox 161 and Safari 26.2.

It might be tempting to chuck it on everything, but used sparingly it can be quite effective. Let out your quirky side!

[Badgers Weebl music video]: https://www.youtube.com/watch?v=EIyixC9NsLI
[so random]: ./so-random.jpg

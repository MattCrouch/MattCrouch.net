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

On the web that's typically a JavaScript thing. If we wanted to add a bit of randomness into our styles, we would need either to inject it with `Math.random()` with some inline styles, or preprocess it with Sass.

Now your styles can do it natively - no build step required. Meet the `random()` function.

## What random() can do

<iframe
  height="400"
  style="width: 100%;"
  scrolling="no"
  title="CSS random() basics"
  src="https://codepen.io/MattCrouchUK/embed/preview/xbdoMwz?default-tab=css,result"
  frameborder="no"
  loading="lazy"
  allowtransparency="true"
  allowfullscreen="true"
>
See the [random() basics demo on CodePen][random() basics demo].
</iframe>

At its core it's very simple. By setting a property to `random()` and giving it a couple of values, it will settle on a value somewhere between them.

It works like you would expect with any CSS value. Any numbers, lengths, angles and percentages work just fine. So you could have each paragraph on your site fade in, slide and rotate all with random offsets if you wanted. I'm not sure why you would want that, but you could.

It even works inside other functions like `calc()` or colour functions like `hsl()`. Really bring that naughties vibe to your colour scheme.

```css
.stepped {
  rotate: random(0deg, 360deg, 90deg);
}
```

If you don't like your randomness _that_ random, you can always have it stepped. An optional third argument gives it increments it can go up in. In this case, it's a rotation that picks one of four directions in 90 degree chunks. But it can be useful if you've got a set of sizes to stick to or a grid to align with.

<!--
- Steps in action: random(0, 5, 1) picks a whole number, one per face, and the die turns to show it.
- Each die gets its own roll, and its own random() delay before it drops.
- "Roll again" swaps in fresh copies of the dice, because only a new element gets a new value. Leads into "When it's picked".
-->

### When it's picked

When I first saw this my React-laden brain assumed it would then become a new random number every time the element changed like a hover effect and it would be incredibly annoying. But it doesn't.

When the style is computed, the random value is fixed. You can add hover effects, reposition the element on screen or restyle it completely and the value stays with it. It makes it a nice addition for a drag-and-drop type interface for example.

If you need to be a bit more specific you can change this seeding behaviour as needed.

```css
.scoped {
  rotate: random(--custom-rotation element-scoped, 0deg, 360deg);
}
```

Using a custom identifier like `--my-value` will mean any other use of the `--my-value` seed will use the same value.

With `element-scoped` each copy of that element will get a new value. With `property-scoped` each property will. For properties with multiple values, `property-index-scoped` will vary across each value.

A seed of `fixed <number>`, where the number is between 0 and 1, will use that number as the seed directly. It's for testing and not very fun or random.

You can use `auto` for the default behaviour. That's the equivalent of saying `element-scoped property-index-scoped`.

<iframe
  height="400"
  style="width: 100%;"
  scrolling="no"
  title="CSS random() keys"
  src="https://codepen.io/MattCrouchUK/embed/preview/gbWNqgb?default-tab=result"
  frameborder="no"
  loading="lazy"
  allowtransparency="true"
  allowfullscreen="true"
>
See the [random() keys demo on CodePen][random() keys demo].
</iframe>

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

It might be tempting to chuck it on everything, but used sparingly it can be quite effective. Roll the dice and let out your quirky side!

<iframe
  height="400"
  style="width: 100%;"
  scrolling="no"
  title="CSS random() dice"
  src="https://codepen.io/MattCrouchUK/embed/preview/wBdLNWM?default-tab=result"
  frameborder="no"
  loading="lazy"
  allowtransparency="true"
  allowfullscreen="true"
>
See the [random() dice demo on CodePen][random() dice demo].
</iframe>

[Badgers Weebl music video]: https://www.youtube.com/watch?v=EIyixC9NsLI
[so random]: ./so-random.jpg
[random() basics demo]: https://codepen.io/MattCrouchUK/pen/xbdoMwz
[random() dice demo]: https://codepen.io/MattCrouchUK/pen/wBdLNWM
[random() keys demo]: https://codepen.io/MattCrouchUK/pen/gbWNqgb

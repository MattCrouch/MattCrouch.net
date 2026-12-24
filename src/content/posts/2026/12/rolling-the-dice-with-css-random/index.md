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

![A selfie of Matt from 2009 standing on top of the fourth plinth in Trafalgar Square][so random]

These days I leave my randomness up to the computers. They are far less cringe.

On the web that's typically a JavaScript thing. If we wanted to add a bit of randomness into our styles, we would need to either inject it with `Math.random()` and some inline styles, or preprocess it with Sass.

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
  rotate: random(0deg, 270deg, 90deg);
}
```

If you don't like your randomness _that_ random, you can always have it stepped. An optional third argument gives it increments it can go up in. In this case, it's a rotation that picks one of four directions in 90 degree chunks. It stops at `270deg` because the maximum counts too, and `360deg` is just `0deg` with extra steps. But it can be useful if you've got a set of sizes to stick to or a grid to align with.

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

### When it's picked

When I first saw this my React-laden brain assumed it would then become a new random number every time the element changed like a hover effect and it would be incredibly annoying. But it doesn't.

When the style is computed, the random value is fixed. You can add hover effects, reposition the element on screen or restyle it completely and the value stays with it. It makes it a nice addition for a drag-and-drop type interface for example.

If you need to be a bit more specific you can change this seeding behaviour as needed.

```css
.scoped {
  rotate: random(--custom-rotation element-scoped, 0deg, 360deg);
}
```

Using a custom identifier like `--custom-rotation` will mean any other use of the `--custom-rotation` seed shares the same roll of the dice. Give them the same range and they'll land on the same value.

With `element-scoped` each copy of that element will get a new value. With `property-scoped` each property will. For properties with multiple values, `property-index-scoped` will vary across each value. Those last two need Safari 27.3 or above.

You can combine them too, like the example above. Just watch out - as soon as you set one, you lose the default behaviour. Use `property-scoped` by itself and every element gets the same value. Pop `element-scoped` back in and they'll go their separate ways again.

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

Sometimes a number isn't quite what you need. You might want to randomise some font lists, named colours or custom properties for example. Just remember to wrap those last ones in `var()`.

```css
.item {
  color: random-item(auto, red, green, blue);
}
```

The function isn't too complicated. Add the key and as many options as you want to randomly choose from. There's no limit and the browser handles the rest.

The key definition is important for `random-item()` though. Without having it as the first argument, the browser would have no idea if the first item was the key or just another value you wanted to pick from.

Otherwise that value behaves much like `random()`. It will stay static according to the key that you use, and children will inherit it like you'd expect.

As of right now, it's only available in Safari 27.3 upwards. It's in Nightly builds of Firefox too, but there's no sign of it in Chrome just yet.

## Using it on this site

To learn a bit more about it, I made use of it across this very site. It seemed quite straightforward, but I felt there would be gotchas along the way. And there were.

### A wonky tile

Each tile slams into the page as you scroll to it, with a little overshoot. Previously these all had a predefined angle they dropped in at based on their `nth-of-type` rules. They used to come in the same way every time you loaded the site. Not particularly random.

Now they're random! Every odd tile drops in tilted left, and every even one to the right, but how far they tilt is random. The effect is subtle, but it's a little different each time.

<!-- TODO: Add video of slamming animation here -->

```css
.tile {
  --tile-tilt: random(-7deg, -2deg);
}
```

The tilt is stored as a variable called `--tile-tilt`. As the browser doesn't know how this value will be used, it stores it as text. The dice don't get rolled until something uses it - and if two things use it, they can each get a roll of their own.

My tiles get away with it. The tilt and the overshoot both use it in the same spot of the same property, so they share a roll. Random chance masquerading as skill.

The dice from earlier aren't so lucky. Each one uses its roll a few times over to work out which face ends up on top. If those rolls don't match it still lands flat, but one number comes up more than a third of the time. Leave it like that and you've made yourself some loaded dice.

To get around this, we use another bit of modern CSS magic - typed custom properties.

```css
@property --tile-tilt {
  syntax: "<angle>";
  inherits: false;
  initial-value: -3deg;
}
```

As the browser knows it's going to be an angle, it can be calculated once at the tile level. Everything that uses it from then on gets the same number, no matter where it's used. Clever stuff.

### Applying fallbacks

There's another quirk where `random()` meets custom properties. It's not specific to `random()` but I'll flag it here anyway.

When a browser might not understand some styles we write a fallback above it. That way supporting browsers can overwrite the old syntax with the newer one, while the older browsers ignore the newer stuff and keep the older one in place. So something like this...

```css
.tile {
  rotate: -3deg;
  rotate: random(-7deg, -2deg);
}
```

...works great. No notes.

But something like this...

```css
.tile {
  --tile-tilt: -3deg;
  --tile-tilt: random(-7deg, -2deg);
}
```

...doesn't. `--tile-tilt` just becomes `"random(-7deg, -2deg)"` whether the browser knows what to do or not.

The fix is a classic one though. `@supports` will only apply its contents when the support check passes. That means you can work around it with something like this:

```css
.tile {
  --tile-tilt: -3deg;
}

@supports (rotate: random(-7deg, -2deg)) {
  .tile {
    --tile-tilt: random(-7deg, -2deg);
  }
}
```

...and it'll apply as you'd expect.

### Server islands

This site now [runs on Astro][Rebuilding the Site blog post]. The tiles load their dynamic content through server islands, which means they'll briefly show their placeholder content until they pop in with their actual content once loaded.

This can happen at any time - including that tile animation. The tile that swaps in is a new element, which means - if you've been paying attention - that it'll get a new random value. The result is an awkward switch of angles.

To combat this, my first approach was to keep a running tab of all the computed random angles of each tile. Then - when the data is fetched and the island is populated - it can look up the tile's angle and apply that to the card directly. That way it keeps the angle it needs.

That worked but was a bit clunky. Thankfully the platform had a fix already.

```css
.t-music {
  --tilt-key: --music-tilt;
}
.t-run {
  --tilt-key: --run-tilt;
}

.tile {
  --tile-tilt: random(var(--tilt-key, auto), -7deg, -2deg);
}
```

We now give each live tile its own `--tilt-key`, and the rest fall back to `auto`. The placeholder and the real tile are both seeded by that key, so the pre and post-load wonkiness matches up regardless of when it comes in.

## Wrapping up

You can make use of `random()` right now. It's in all the main browsers - from Chrome/Edge 156, Firefox 161 and Safari 26.2 onwards.

It might be tempting to chuck it on everything, but used sparingly it can be quite effective. Roll the dice and let out your quirky side!

[Badgers Weebl music video]: https://www.youtube.com/watch?v=EIyixC9NsLI
[so random]: ./so-random.jpg
[random() basics demo]: https://codepen.io/MattCrouchUK/pen/xbdoMwz
[random() dice demo]: https://codepen.io/MattCrouchUK/pen/wBdLNWM
[random() keys demo]: https://codepen.io/MattCrouchUK/pen/gbWNqgb
[Rebuilding the Site blog post]: /blog/2026/11/site-redesign

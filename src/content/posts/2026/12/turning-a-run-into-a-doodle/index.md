---
title: Turning a run into a doodle
date: 2026-12-09 12:00:00
summary: How the run tile on my homepage turns Strava's jumble of characters into a little route that draws itself in.
featuredImage: ./strava-tile-screenshot.png
tags:
  - SVG
  - CSS
  - Animation
  - JavaScript
  - Running
  - Personal site
---

I recently went through and [rebuilt this site][Rebuilding the site post]. My favourite parts are the live tiles on the homepage, which give a snapshot of what I've been up to recently.

![The homepage's run tile showing a 5.1 km run, with its route drawn beside the distance][Strava tile screenshot]

One of those tiles is Strava. It's showing whatever my recent activity is. If that's an outdoor activity like a run it'll show a trace of the route. I thought it was a neat little detail.

The implementation is fun too. Let me talk you through it.

## Getting the route

Strava's API returns all the details needed for a run, including a nice trace of the route I can use. The trouble is, it looks a bit like this:

```json
"map": {
  "id": "a123456789",
  "summary_polyline": "aywxHre`AEiEGwACoDEeAQsBK_EW{CUoBU_Ca@eG_AoIg@wGY{CGiAMsDOkBUiEGk@GUOa@]a@QKK?cBXgALw@NW?EECOEsAYaEEQKUOQMAs@JqBFe@Fk@Va@XONKRc@tC}@xDm@dDW~@GV@jCAtDKlDArACPGDE@]Mg@k@u@yAyCoF{@gBc@s@OIIDiAlDw@jCaBrGa@zAm@rC[zBa@lA}@xEa@vAU`AMdBi@xCKx@OvBMhAK|AE`EOlDBPPN`A`@fDh@`AH`C`@jADjA`@hALv@@PEFKFWNoC|@mHb@eC\\oDVoBnAySLyFF[HSHGNBHJn@~Ap@xAHXLdBHh@~@tBV`@z@`AF@FAJKRKXBVJPTLVlAtC`@dBl@jBTfAN`CLjARn@j@hARl@P\\@LAVIN",
  "resource_state": 2
},
```

Eww. What's that? It's actually quite smart.

`summary_polyline` is formatted in [Google's encoded polyline format][Encoded Polyline Algorithmic Format - Google Maps]. It's using the difference between coordinates, splitting them into chunks and shifting them into a printable string. That example above is 5 kilometres of running squashed into 404 characters.

:::note
The algorithm shifts by 63 to keep characters printable while avoiding awkward-to-encode characters like spaces
:::

On this side, I decode that string by shifting each chunk back into a number. Long story short, it gives me the starting latitude, starting longitude, and then a series of lat/long offsets for each point after that.

The first part of that polyline, ``aywxHre`AEiE``, breaks down like this:

| Characters | Minus 63              | Becomes  | Point                     |
| ---------- | --------------------- | -------- | ------------------------- |
| `aywxH`    | 34, 58, 56, 57, **9** | 51.40897 | Start latitude            |
| ``re`A``   | 51, 38, 33, **2**     | −0.33386 | Start longitude           |
| `E`        | **6**                 | +0.00003 | Latitude is now 51.40900  |
| `iE`       | 42, **6**             | +0.00101 | Longitude is now −0.33285 |

...which points to the [start of Bushy parkrun][Bushy parkrun start]. Clever stuff.

## Making it look right

Run over that whole string and what comes out is a good-enough approximation of the route. But it's not particularly pretty to look at.

![The route plotted straight from its coordinates: stretched sideways, upside down and made of short straight lines][Raw Bushy parkrun route]

Firstly, lines of longitude get closer together as you move away from the equator. The effect of the mapping is that it ends up looking stretched sideways. Next I need to flip the whole thing, as the Y-axis in SVGs goes the wrong way. Finally I've got to squash it down into a small size so it fits nicely in the tile.

![The same route with its proportions corrected and north at the top, still drawn as short straight lines][Shaped Bushy parkrun route]

These points are all drawn together with straight lines, which doesn't quite match the smooth aesthetic of the rest of the site. It's quite jittery.

I pass the line through the [RDP algorithm][Ramer–Douglas–Peucker explainer video] to simplify the points. It's checking to see how many corners it can cut to still be within an acceptable tolerance. What's left is only the corners that matter. Time to round those corners off.

My first attempt turned each one into a curve running from halfway along one line to halfway along the next. It looked lovely - but it wasn't really the route I took any more. Hairpin turns became gentle bends and the whole thing drifted off course.

Now each corner only gets rounded in the last little bit before the turn, with straight lines in between. Sharp turns stay sharp, and it still looks like a doodle rather than a GPS trace. Scaled down to tile size it all works perfectly.

![The route as the tile draws it: simplified to 14 points, with each corner rounded off][Smoothed Bushy parkrun route]

The result - a nice neat little route!

<iframe
  height="600"
  style="width: 100%;"
  scrolling="no"
  title="Turning a run into a doodle"
  src="https://codepen.io/editor/MattCrouchUK/embed/preview/01a25d01-d7d5-7432-8e1b-06c995cce0c1?default-tab=result"
  frameborder="no"
  loading="lazy"
  allowtransparency="true"
  allowfullscreen="true"
>
See the [route drawing demo on CodePen][Route drawing demo].
</iframe>

But it needs one last touch - a fancy animation.

## Drawing it in

The tiles have this fun animation when they load in. The path can't just appear. It needs to draw itself in place when the tile updates.

One of my favourite SVG tricks is animating `stroke-dashoffset`. It's an easy way to get a neat drawing effect along a line. As the route is just drawn as a simple line, I can style the path with `stroke-dasharray: 1`, give it a `pathLength` of `1`, and then a CSS animation on `stroke-dashoffset` to have it draw the line. No JavaScript needed here.

The only other bits are the start and ending markers. Thanks to the way the route is plotted, I can get the start and end points easily. It draws 3 circles - the start point, the end point and the ping effect. Each one gets a CSS animation, which is timed to come in at the right point as each route takes the same amount of time to draw.

To top it off, it's all triggered using the same [`timeline-trigger`][timeline-trigger CSS property] setup as the rest of the page so it knows when to come in. If you prefer reduced motion, the animation is skipped. Simple.

## Wrapping up

It could still do with some more love. Some out-and-back runs don't look particularly interesting when drawn out, so perhaps some more animation there would be nice. I'm not 100% on the timings either as it's slower than the rest of the site, but any quicker and it's hard to follow. Some more tweaks required.

But hey it works. Every outdoor activity gets a nice neat animation automatically each time it loads in. Another nice little touch.

[Rebuilding the site post]: /blog/2026/11/site-redesign
[Encoded Polyline Algorithmic Format - Google Maps]: https://developers.google.com/maps/documentation/utilities/polylinealgorithm
[Bushy parkrun start]: https://www.google.com/maps/search/?api=1&query=51.40897,-0.33386
[Ramer–Douglas–Peucker explainer video]: https://www.youtube.com/watch?v=SbVXh5VtxKw
[timeline-trigger CSS property]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/timeline-trigger
[Strava tile screenshot]: ./strava-tile-screenshot.png
[Raw Bushy parkrun route]: ./bushy-raw-route.svg
[Shaped Bushy parkrun route]: ./bushy-shaped-route.svg
[Smoothed Bushy parkrun route]: ./bushy-smoothed-route.svg
[Route drawing demo]: https://codepen.io/editor/MattCrouchUK/pen/01a25d01-d7d5-7432-8e1b-06c995cce0c1

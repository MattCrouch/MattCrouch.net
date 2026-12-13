/**
 * Scroll-in reveals and count-ups for the homepage tiles. Also watches for live
 * tiles that arrive later as server islands.
 */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

// Count-ups: numbers in `.count` (with data-to) tick up from 0 when they scroll
// into view. The real number is in the HTML, so without JavaScript, with reduced
// motion, or if the tile is already on screen when the page loads, it just shows.
const tick = (el: HTMLElement) => {
  const to = Number(el.dataset.to);
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 1100));
    el.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const counting = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement;
      if (!("armed" in el.dataset)) {
        // First report: already visible means leave it alone; otherwise wait.
        if (entry.isIntersecting) {
          counting.unobserve(el);
        } else {
          el.dataset.armed = "";
          el.textContent = "0";
        }
      } else if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        counting.unobserve(el);
        tick(el);
      }
    }
  },
  { threshold: [0, 0.6] },
);
const watchCounts = () =>
  document.querySelectorAll<HTMLElement>(".count[data-to]:not([data-watched])").forEach((el) => {
    el.dataset.watched = "";
    counting.observe(el);
  });

// Reveals (see home.css): turn the reveal animations on, and where the browser
// can't trigger them natively from CSS, play each tile's once it scrolls into view.
const nativeReveals = CSS.supports("timeline-trigger", "--t view()");
const revealing = nativeReveals
  ? null
  : new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }
          entry.target.classList.add("is-in");
          revealing!.unobserve(entry.target);
          if (entry.target.matches(".is-loading")) slapping(entry.target);
        }
      },
      // Roughly a quarter of the way in, matching the native trigger.
      { threshold: 0, rootMargin: "0px 0px -20% 0px" },
    );
const watchReveals = () =>
  revealing &&
  document.querySelectorAll(".bento > .tile:not([data-reveal]), .shead:not([data-reveal])").forEach((el) => {
    el.setAttribute("data-reveal", "");
    revealing.observe(el);
  });

// A live tile replaces its loading placeholder, often while the placeholder is
// still mid slap-in. So for each kind of tile ("t-music" and so on), note when its
// placeholder's slap-in started, or "done" once it has finished.
const slaps = new Map<string, number | "done">();
const kind = (tile: Element) => [...tile.classList].find((c) => c.startsWith("t-")) ?? "";
const slapping = (placeholder: Element) => {
  const slap = placeholder.getAnimations().find((a) => (a as CSSAnimation).animationName === "tile-in");
  slaps.set(kind(placeholder), typeof slap?.startTime === "number" ? slap.startTime : performance.now());
};

// When the real tile arrives: if the placeholder's slap-in finished, the tile
// settles in place and only its contents play in. If it was cut off, the tile
// carries on from the same point. If it never started, the tile has its own.
const settle = (tile: Element) => {
  const slap = slaps.get(kind(tile));
  if (slap === "done") {
    tile.classList.add("is-settled");
  } else if (slap !== undefined) {
    (tile as HTMLElement).style.animationDelay = `${slap - performance.now()}ms`;
  }
};

// Coming back to the page with the back button, the tiles have been seen already,
// so they stay put (see the "returning" script in Base.astro).
if (!reduce.matches && !document.documentElement.classList.contains("returning")) {
  document.documentElement.classList.add("reveal");
  watchCounts();
  watchReveals();
  // Where the CSS starts the slap-ins, the placeholders say when, and any already
  // under way started before this script ran. (Elsewhere they start in the
  // observer above: a paused animation can fire animationstart.)
  if (nativeReveals) {
    document.querySelectorAll(".bento > .tile.is-loading").forEach((placeholder) => {
      const slap = placeholder.getAnimations().find((a) => (a as CSSAnimation).animationName === "tile-in");
      if (slap?.playState === "running") slapping(placeholder);
      if (slap?.playState === "finished") slaps.set(kind(placeholder), "done");
    });
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "tile-in" && event.target instanceof Element && event.target.matches(".is-loading")) {
        slapping(event.target);
      }
    });
  }
  document.addEventListener("animationend", (event) => {
    if (event.animationName === "tile-in" && event.target instanceof Element && event.target.matches(".is-loading")) {
      slaps.set(kind(event.target), "done");
    }
  });
  // Live tiles arrive later as server islands.
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element && node.matches(".bento > .tile")) settle(node);
      }
    }
    watchCounts();
    watchReveals();
  }).observe(document.body, { childList: true, subtree: true });
}

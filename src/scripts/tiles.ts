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
          if (entry.target.matches(".is-loading")) recordSlapInStart(entry.target);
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

// Live tiles often replace their placeholder part-way through its slap-in, so
// the tile takes over from wherever the placeholder had got to.
const placeholderSlapIns = new Map<string, number | "finished">();
const placeholderTilts = new Map<string, string>();
const tileKind = (tile: Element) => [...tile.classList].find((c) => c.startsWith("t-")) ?? "";
const slapInOf = (tile: Element) =>
  tile.getAnimations().find((a) => (a as CSSAnimation).animationName === "tile-in");
const isPlaceholderSlapIn = (event: AnimationEvent): event is AnimationEvent & { target: Element } =>
  event.animationName === "tile-in" && event.target instanceof Element && event.target.matches(".is-loading");

const recordSlapInStart = (placeholder: Element) => {
  const startTime = slapInOf(placeholder)?.startTime;
  placeholderSlapIns.set(tileKind(placeholder), typeof startTime === "number" ? startTime : performance.now());
};
const recordTilt = (placeholder: Element) =>
  placeholderTilts.set(tileKind(placeholder), getComputedStyle(placeholder).getPropertyValue("--tile-tilt"));
const recordSlapInEnd = (placeholder: Element) => placeholderSlapIns.set(tileKind(placeholder), "finished");

const takeOverFromPlaceholder = (tile: HTMLElement) => {
  const tilt = placeholderTilts.get(tileKind(tile));
  if (tilt) tile.style.setProperty("--tile-tilt", tilt);
  const slapIn = placeholderSlapIns.get(tileKind(tile));
  if (slapIn === "finished") {
    tile.classList.add("is-settled");
  } else if (slapIn !== undefined) {
    tile.style.animationDelay = `${slapIn - performance.now()}ms`;
  }
};

// Coming back to the page with the back button, the tiles have been seen already,
// so they stay put (see the "returning" script in Base.astro).
if (!reduce.matches && !document.documentElement.classList.contains("returning")) {
  document.documentElement.classList.add("reveal");
  watchCounts();
  watchReveals();
  document.querySelectorAll(".bento > .tile.is-loading").forEach(recordTilt);
  // Without native reveals, the observer above records the start instead: there,
  // animationstart can fire while the slap-in is still paused.
  if (nativeReveals) {
    document.querySelectorAll(".bento > .tile.is-loading").forEach((placeholder) => {
      const playState = slapInOf(placeholder)?.playState;
      if (playState === "running") recordSlapInStart(placeholder);
      if (playState === "finished") recordSlapInEnd(placeholder);
    });
    document.addEventListener("animationstart", (event) => {
      if (isPlaceholderSlapIn(event)) recordSlapInStart(event.target);
    });
  }
  document.addEventListener("animationend", (event) => {
    if (isPlaceholderSlapIn(event)) recordSlapInEnd(event.target);
  });
  // Live tiles arrive later as server islands.
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement && node.matches(".bento > .tile")) takeOverFromPlaceholder(node);
      }
    }
    watchCounts();
    watchReveals();
  }).observe(document.body, { childList: true, subtree: true });
}

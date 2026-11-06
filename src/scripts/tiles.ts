/**
 * Small hover interactions for the homepage tiles. Uses event delegation, so it
 * also works for live tiles that arrive later as server islands.
 */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

// Run tile: redraw the route on hover.
document.addEventListener(
  "pointerenter",
  (event) => {
    const tile = event.target instanceof Element && event.target.matches("[data-run]") ? event.target : null;
    if (!tile || reduce.matches) return;
    tile.classList.remove("replay");
    void (tile as HTMLElement).offsetWidth;
    tile.classList.add("replay");
  },
  true,
);

// From the archive: a random old post on each visit.
interface ArchivePick {
  date: string;
  shown: string;
  title: string;
  href: string;
}
document.querySelectorAll("[data-from-archive]").forEach((tile) => {
  const picks: ArchivePick[] = JSON.parse(tile.querySelector("[data-picks]")?.textContent ?? "[]");
  const pick = picks[Math.floor(Math.random() * picks.length)];
  if (!pick) return;
  const link = tile.querySelector<HTMLAnchorElement>("[data-pick]")!;
  link.href = pick.href;
  link.textContent = pick.title;
  const when = tile.querySelector("[data-when]")!;
  when.setAttribute("datetime", pick.date);
  when.textContent = pick.shown;
  const years = new Date().getFullYear() - new Date(pick.date).getFullYear();
  tile.querySelector("[data-ago]")!.textContent = years < 2 ? "Not that long ago…" : `${years} years ago…`;
});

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
const watchCounts = (root: ParentNode) =>
  root.querySelectorAll<HTMLElement>(".count[data-to]:not([data-watched])").forEach((el) => {
    el.dataset.watched = "";
    counting.observe(el);
  });
if (!reduce.matches) {
  watchCounts(document);
  // Live tiles arrive later as server islands.
  new MutationObserver(() => watchCounts(document)).observe(document.body, { childList: true, subtree: true });
}

// Reveals (see home.css): turn the reveal animations on, and where the browser
// can't trigger them natively from CSS, play each tile's once it scrolls into view.
if (!reduce.matches) {
  document.documentElement.classList.add("reveal");
  if (!CSS.supports("timeline-trigger", "--t view()")) {
    const revealing = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          revealing.unobserve(entry.target);
        }
      },
      // Roughly a quarter of the way in, matching the native trigger.
      { threshold: 0, rootMargin: "0px 0px -20% 0px" },
    );
    const watchReveals = () =>
      document.querySelectorAll(".bento > .tile:not([data-reveal]), .shead:not([data-reveal])").forEach((el) => {
        el.setAttribute("data-reveal", "");
        revealing.observe(el);
      });
    watchReveals();
    // Live tiles arrive later as server islands.
    new MutationObserver(watchReveals).observe(document.body, { childList: true, subtree: true });
  }
}

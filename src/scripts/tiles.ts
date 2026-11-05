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

// Archive: show a random old post, and another each time the button is pressed.
interface ArchivePick {
  year: number;
  title: string;
  href: string;
}
const showPick = (tile: Element, animate: boolean) => {
  const picks: ArchivePick[] = JSON.parse(tile.querySelector("[data-picks]")?.textContent ?? "[]");
  const link = tile.querySelector<HTMLAnchorElement>("[data-pick]");
  if (!link || picks.length < 2) return;
  const others = picks.filter((pick) => pick.href !== link.getAttribute("href"));
  const pick = others[Math.floor(Math.random() * others.length)];
  link.href = pick.href;
  link.querySelector(".yr")!.textContent = String(pick.year);
  link.querySelector(".pt")!.textContent = pick.title;
  if (animate && !reduce.matches) {
    link.classList.remove("is-new");
    void link.offsetWidth;
    link.classList.add("is-new");
  }
};
document.querySelectorAll("[data-archive]").forEach((tile) => showPick(tile, false));
document.addEventListener("click", (event) => {
  const button = (event.target as Element).closest?.("[data-archive] [data-shuffle]");
  if (button) showPick(button.closest("[data-archive]")!, true);
});

// Count-ups: numbers in `.count` (with data-to) tick up from 0 when they scroll
// into view. The real number is in the HTML, so without JavaScript, with reduced
// motion, or if the tile is already on screen when the page loads, it just shows.
const tick = (el: HTMLElement) => {
  const to = Number(el.dataset.to);
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 1100);
    el.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const counting = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement;
      if (!el.dataset.armed) {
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

/**
 * Small hover interactions for the homepage tiles. Uses event delegation, so it
 * also works for live tiles that arrive later as server islands.
 */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

// GitHub grid: cells near the pointer swell, like a ripple.
document.addEventListener("pointermove", (event) => {
  if (reduce.matches || event.pointerType === "touch") return;
  const tile = (event.target as Element).closest?.("[data-git]");
  document.querySelectorAll<HTMLElement>("[data-git] .grid i").forEach((cell) => {
    if (!tile) {
      cell.style.transform = "";
      return;
    }
    const box = cell.getBoundingClientRect();
    const d = Math.hypot(box.x + box.width / 2 - event.clientX, box.y + box.height / 2 - event.clientY);
    cell.style.transform = d < 70 ? `scale(${1 + (70 - d) / 110})` : "";
  });
});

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

// Archive: show a year's count when its bar is hovered or focused.
const showYear = (event: Event) => {
  const button = (event.target as Element).closest?.<HTMLButtonElement>("[data-archive] button");
  if (!button) return;
  const output = button.closest("[data-archive]")!.querySelector("output")!;
  const count = Number(button.dataset.count);
  output.innerHTML = count
    ? `${button.dataset.year}<br>${count} post${count === 1 ? "" : "s"}${button.dataset.peak !== undefined ? " (peak blog)" : ""}`
    : `${button.dataset.year}<br>a quiet year`;
};
document.addEventListener("pointerover", showYear);
document.addEventListener("focusin", showYear);
document.addEventListener("pointerout", (event) => {
  const hist = (event.target as Element).closest?.("[data-archive] .hist");
  if (!hist || hist.contains(event.relatedTarget as Node)) return;
  const tile = hist.closest<HTMLElement>("[data-archive]")!;
  tile.querySelector("output")!.innerHTML = tile.dataset.resting ?? "";
});

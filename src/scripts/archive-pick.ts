/**
 * "From the archive": swaps in a random post from the sample in [data-picks] on each
 * visit. The first pick is already in the HTML, so without JavaScript it still works.
 */
import type { ArchivePick } from "../lib/archive-picks.ts";

document.querySelectorAll("[data-from-archive]").forEach((box) => {
  const picks: ArchivePick[] = JSON.parse(box.querySelector("[data-picks]")?.textContent ?? "[]");
  const pick = picks[Math.floor(Math.random() * picks.length)];
  if (!pick) {
    return;
  }
  box.querySelectorAll<HTMLAnchorElement>("[data-pick-link]").forEach((link) => (link.href = pick.href));
  const title = box.querySelector("[data-pick]");
  if (title) title.textContent = pick.title;
  const when = box.querySelector("[data-when]");
  if (when) {
    when.setAttribute("datetime", pick.date);
    when.textContent = pick.shown;
  }
  const img = box.querySelector<HTMLImageElement>("[data-pick-img]");
  if (img && pick.image) img.src = pick.image;
  const years = new Date().getFullYear() - new Date(pick.date).getFullYear();
  const ago = box.querySelector("[data-ago]");
  if (ago) ago.textContent = years < 2 ? "Not that long ago…" : `${years} years ago…`;
});

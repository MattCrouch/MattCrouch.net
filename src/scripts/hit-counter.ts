/**
 * The homepage hit counter. Counts one visit per browser session (reloads don't
 * count), then rolls the odometer up to the total. Shows dashes if the counter
 * isn't available, e.g. before Upstash is set up.
 */
const counter = document.querySelector<HTMLElement>("[data-hits]");

const show = (count: number, animate: boolean) => {
  const digits = [...counter!.querySelectorAll("i")];
  const width = Math.max(digits.length, String(count).length);
  const render = (n: number) => {
    const text = String(n).padStart(width, "0").slice(-digits.length);
    digits.forEach((digit, i) => (digit.textContent = text[i]));
  };
  // The sticker it sits on is what takes focus, so that's where the label goes.
  counter!.closest("li")?.setAttribute("aria-label", `You are visitor number ${count.toLocaleString("en-GB")}`);
  if (!animate) {
    return render(count);
  }
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 1400));
    render(Math.round(count * (1 - (1 - t) ** 4)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

if (counter) {
  let counted = false;
  try {
    counted = sessionStorage.getItem("counted") === "1";
  } catch {}

  fetch("/api/hits", { method: counted ? "GET" : "POST" })
    .then((response) => response.json() as Promise<{ count: number | null }>)
    .then(({ count }) => {
      if (count === null) {
        return;
      }
      try {
        sessionStorage.setItem("counted", "1");
      } catch {}
      show(count, !matchMedia("(prefers-reduced-motion: reduce)").matches);
    })
    .catch(() => {});
}

/**
 * <sticker-board> lets its child `.sticker` elements be dragged, thrown and
 * bounced around inside the element's bounds.
 *
 * - Without JavaScript the stickers just sit in a wrapped row.
 * - Arrow keys nudge the focused sticker (Shift for bigger steps).
 * - With reduced motion, stickers can still be dragged but don't fly.
 *
 * Attributes:
 *   bounds="selector"  confine stickers to an ancestor (defaults to the board itself)
 */

interface StickerBody {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dragging: boolean;
}

const FRICTION = 0.94;
const BOUNCE = 0.6;

class StickerBoard extends HTMLElement {
  #bodies: StickerBody[] = [];
  #frame = 0;
  #z = 3;
  #reduce = matchMedia("(prefers-reduced-motion: reduce)");
  #resize = new ResizeObserver(() => this.#place());
  #bounds: HTMLElement = this;

  connectedCallback() {
    this.#bounds = (this.getAttribute("bounds") && this.closest<HTMLElement>(this.getAttribute("bounds")!)) || this;
    const stickers = [...this.querySelectorAll<HTMLElement>(".sticker")];
    this.#bodies = stickers.map((el, i) => ({
      el,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: Number(el.dataset.tilt ?? (i % 2 ? 6 : -6)),
      dragging: false,
    }));
    this.#bodies.forEach((body) => this.#bind(body));
    // Wait for fonts so sticker sizes are right before placing them.
    document.fonts.ready.then(() => {
      this.#place();
      this.classList.add("is-live");
      this.#resize.observe(this.#bounds);
    });
  }

  disconnectedCallback() {
    this.#resize.disconnect();
    cancelAnimationFrame(this.#frame);
  }

  /** Scatter stickers over the board's own area, in board-relative spots. */
  #place() {
    const bounds = this.#bounds.getBoundingClientRect();
    const stage = this.getBoundingClientRect();
    const left = stage.left - bounds.left;
    const top = stage.top - bounds.top;
    const wide = stage.width > 380;
    const spots = wide
      ? [[0.04, 0.06], [0.38, 0], [0.72, 0.1], [0.14, 0.5], [0.46, 0.4], [0.74, 0.56], [0.3, 0.86], [0.62, 0.9], [0.92, 0.32], [0.0, 0.9]]
      : [[0, 0.02], [0.4, 0], [0.72, 0.04], [0.02, 0.34], [0.38, 0.32], [0.72, 0.38], [0.04, 0.64], [0.3, 0.64], [0.56, 0.8], [0.02, 0.9]];

    this.#bodies.forEach((body, i) => {
      const [sx, sy] = spots[i % spots.length];
      const { offsetWidth: w, offsetHeight: h } = body.el;
      body.x = Math.min(left + sx * stage.width, bounds.width - w - 12);
      body.y = Math.min(top + sy * Math.max(stage.height - 40, 180), bounds.height - h - 12);
      body.vx = body.vy = 0;
      this.#draw(body);
    });
  }

  #draw(body: StickerBody) {
    body.el.style.translate = `${body.x}px ${body.y}px`;
    body.el.style.rotate = `${body.r}deg`;
  }

  #bind(body: StickerBody) {
    const { el } = body;
    let offsetX = 0;
    let offsetY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;

    el.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      el.setPointerCapture(event.pointerId);
      body.dragging = true;
      body.vx = body.vy = 0;
      el.style.zIndex = String(++this.#z);
      el.classList.add("is-dragging");
      const bounds = this.#bounds.getBoundingClientRect();
      offsetX = event.clientX - bounds.left - body.x;
      offsetY = event.clientY - bounds.top - body.y;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = performance.now();
    });

    el.addEventListener("pointermove", (event) => {
      if (!body.dragging) return;
      const bounds = this.#bounds.getBoundingClientRect();
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      body.vx = ((event.clientX - lastX) / dt) * 16;
      body.vy = ((event.clientY - lastY) / dt) * 16;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = now;
      body.x = event.clientX - bounds.left - offsetX;
      body.y = event.clientY - bounds.top - offsetY;
      // Tilt into the direction of travel, like a sticker held by one corner.
      body.r += (body.vx * 0.6 - body.r * 0.1) * 0.5;
      this.#draw(body);
    });

    const release = () => {
      if (!body.dragging) return;
      body.dragging = false;
      el.classList.remove("is-dragging");
      if (this.#reduce.matches) body.vx = body.vy = 0;
      this.#run();
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);

    el.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 40 : 12;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      el.style.zIndex = String(++this.#z);
      body.x += move[0];
      body.y += move[1];
      this.#constrain(body);
      this.#draw(body);
    });
  }

  #constrain(body: StickerBody) {
    const W = this.#bounds.clientWidth;
    const H = this.#bounds.clientHeight;
    const { offsetWidth: w, offsetHeight: h } = body.el;
    let hit = false;
    if (body.x < 4) [body.x, body.vx, hit] = [4, Math.abs(body.vx) * BOUNCE, true];
    if (body.x > W - w - 4) [body.x, body.vx, hit] = [W - w - 4, -Math.abs(body.vx) * BOUNCE, true];
    if (body.y < 4) [body.y, body.vy, hit] = [4, Math.abs(body.vy) * BOUNCE, true];
    if (body.y > H - h - 4) [body.y, body.vy, hit] = [H - h - 4, -Math.abs(body.vy) * BOUNCE, true];
    return hit;
  }

  #run() {
    cancelAnimationFrame(this.#frame);
    let moving = false;
    for (const body of this.#bodies) {
      if (body.dragging) {
        moving = true;
        continue;
      }
      body.x += body.vx;
      body.y += body.vy;
      body.vx *= FRICTION;
      body.vy *= FRICTION;
      this.#constrain(body);
      body.r = (body.r + body.vx * 0.3) * 0.97;
      if (Math.abs(body.vx) + Math.abs(body.vy) > 0.1) moving = true;
      this.#draw(body);
    }
    if (moving) this.#frame = requestAnimationFrame(() => this.#run());
  }
}

customElements.define("sticker-board", StickerBoard);

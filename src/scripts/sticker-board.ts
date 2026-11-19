/**
 * <sticker-board> lets its child `.sticker` elements be dragged, thrown and
 * bounced around inside the element's bounds.
 *
 * - Without JavaScript the stickers just sit in a wrapped row.
 * - On touch screens, press and hold to pick one up; a swipe scrolls the page.
 * - Arrow keys nudge the focused sticker (Shift for bigger steps).
 * - With reduced motion, stickers can still be dragged but don't fly.
 * - A phone remote (src/scripts/remote) can tilt the board like a tray, fling the
 *   stickers and make them hop, through tilt(), fling() and hop(). Only while a
 *   remote is connected do the stickers bump into each other, so they pile up in
 *   a corner instead of stacking on one spot.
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

// Tuned to feel like a heavy sticker, not an air-hockey puck.
/** Share of speed kept per 60fps frame; applied per elapsed time, so 120Hz screens match. */
const FRICTION = 0.86;
/** Share of speed kept when hitting an edge. */
const BOUNCE = 0.35;
/** The throw is measured over this much recent pointer movement… */
const SAMPLE_MS = 80;
/** …capped at this speed (px per 60fps frame)… */
const MAX_SPEED = 28;
/** …and below this it just drops in place. */
const MIN_SPEED = 1.5;
/** On touch screens a sticker is picked up by pressing and holding, so swipes still scroll. */
const HOLD_MS = 250;
/** Moving further than this before the hold completes means it's a scroll, not a pick-up. */
const HOLD_SLOP = 10;
/** Pull at full tilt from the remote (px per 60fps frame, per frame). Friction caps the
    speed it builds up to at about six times this. */
const GRAVITY = 1.6;
/** With reduced motion the remote still works, at a gentle roll. */
const CALM = 0.3;
/** Stickers only bump once they overlap by this much, as their corners are empty. */
const BUMP = 0.82;

export class StickerBoard extends HTMLElement {
  #bodies: StickerBody[] = [];
  #frame = 0;
  #z = 3;
  #reduce = matchMedia("(prefers-reduced-motion: reduce)");
  #resize = new ResizeObserver(() => this.#place());
  #bounds: HTMLElement = this;
  /** Set while a phone remote is connected: the loop keeps running and stickers collide. */
  #remote = false;
  #gravity = { x: 0, y: 0 };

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
    // Stickers hidden by the CSS (some sit out on phones) take no spot.
    const shown = this.#bodies.filter((body) => body.el.offsetParent);
    const spots =
      shown.length < this.#bodies.length
        ? [[0, 0.02], [0.4, 0], [0.66, 0.06], [0.02, 0.52], [0.28, 0.86], [0.6, 0.46]]
        : stage.width > 380
          ? [[0.04, 0.06], [0.38, 0], [0.72, 0.1], [0.14, 0.5], [0.46, 0.4], [0.74, 0.56], [0.3, 0.86], [0.62, 0.9], [0.92, 0.32]]
          : [[0, 0.02], [0.4, 0], [0.72, 0.04], [0.02, 0.34], [0.38, 0.32], [0.72, 0.38], [0.04, 0.64], [0.3, 0.64], [0.5, 0.82]];

    shown.forEach((body, i) => {
      const [sx, sy] = spots[i % spots.length];
      const { offsetWidth: w, offsetHeight: h } = body.el;
      body.x = Math.min(left + sx * stage.width, bounds.width - w - 12);
      body.y = Math.min(top + sy * Math.max(stage.height - 40, 180), bounds.height - h - 12);
      body.vx = body.vy = 0;
      // Order for the CSS to stagger their arrival.
      body.el.style.setProperty("--i", String(i));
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
    // Recent pointer positions, for measuring the throw when the sticker is let go.
    let samples: { x: number; y: number; t: number }[] = [];

    const pickUp = (pointerId: number, clientX: number, clientY: number) => {
      try {
        el.setPointerCapture(pointerId);
      } catch {
        // The pointer may have gone (e.g. the touch already ended).
      }
      body.dragging = true;
      body.vx = body.vy = 0;
      el.style.zIndex = String(++this.#z);
      el.classList.add("is-dragging");
      const bounds = this.#bounds.getBoundingClientRect();
      offsetX = clientX - bounds.left - body.x;
      offsetY = clientY - bounds.top - body.y;
      samples = [{ x: clientX, y: clientY, t: performance.now() }];
    };

    // Touch: wait for a short, still press before picking up. Until then the
    // browser is free to scroll the page (touch-action: pan-y in the CSS).
    let hold: { id: number; x: number; y: number; timer: number } | null = null;
    const cancelHold = () => {
      if (hold) clearTimeout(hold.timer);
      hold = null;
    };

    el.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      if (event.pointerType !== "touch") return pickUp(event.pointerId, event.clientX, event.clientY);
      cancelHold();
      const { pointerId, clientX, clientY } = event;
      hold = {
        id: pointerId,
        x: clientX,
        y: clientY,
        timer: window.setTimeout(() => {
          const start = hold;
          hold = null;
          if (!start) return;
          pickUp(start.id, start.x, start.y);
        }, HOLD_MS),
      };
    });

    // Once a sticker is held, stop the page scrolling under the finger. This has
    // to be a non-passive touch listener: touch-action is fixed when the touch starts.
    el.addEventListener(
      "touchmove",
      (event) => {
        if (body.dragging) event.preventDefault();
      },
      { passive: false },
    );

    el.addEventListener("pointermove", (event) => {
      if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > HOLD_SLOP) cancelHold();
      if (!body.dragging) return;
      const bounds = this.#bounds.getBoundingClientRect();
      const now = performance.now();
      const last = samples.at(-1)!;
      samples.push({ x: event.clientX, y: event.clientY, t: now });
      samples = samples.filter((sample) => now - sample.t <= SAMPLE_MS);
      body.x = event.clientX - bounds.left - offsetX;
      body.y = event.clientY - bounds.top - offsetY;
      // Tilt into the direction of travel, like a sticker held by one corner.
      const vx = ((event.clientX - last.x) / Math.max(8, now - last.t)) * 16;
      body.r += (Math.max(-12, Math.min(12, vx)) * 0.6 - body.r * 0.1) * 0.5;
      this.#draw(body);
    });

    const release = () => {
      cancelHold();
      if (!body.dragging) return;
      body.dragging = false;
      el.classList.remove("is-dragging");
      // Throw speed is the average over the last SAMPLE_MS. If the pointer had
      // stopped before letting go, there's nothing recent and it just drops.
      const now = performance.now();
      const recent = samples.filter((sample) => now - sample.t <= SAMPLE_MS);
      body.vx = body.vy = 0;
      if (!this.#reduce.matches && recent.length >= 2) {
        const first = recent[0];
        const last = recent.at(-1)!;
        const dt = Math.max(16, last.t - first.t);
        let vx = ((last.x - first.x) / dt) * 16;
        let vy = ((last.y - first.y) / dt) * 16;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_SPEED) [vx, vy] = [(vx / speed) * MAX_SPEED, (vy / speed) * MAX_SPEED];
        if (speed >= MIN_SPEED) [body.vx, body.vy] = [vx, vy];
      }
      this.#last = 0;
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

  /** A phone remote has connected or gone. */
  set remote(on: boolean) {
    this.#remote = on;
    if (!on) this.#gravity = { x: 0, y: 0 };
    this.#kick();
  }
  get remote() {
    return this.#remote;
  }

  /** Tilt the board like a tray: x and y from -1 to 1, which way is downhill. */
  tilt(x: number, y: number) {
    const clamp = (n: number) => (Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0);
    this.#gravity = { x: clamp(x), y: clamp(y) };
    this.#kick();
  }

  /** Flick every sticker the same way, each a bit differently: x and y from -1 to 1. */
  fling(x: number, y: number) {
    const strength = this.#reduce.matches ? 5 : MAX_SPEED;
    for (const body of this.#loose()) {
      const share = 0.6 + Math.random() * 0.6;
      body.vx += x * strength * share;
      body.vy += y * strength * share;
      this.#cap(body, strength);
    }
    this.#kick();
  }

  /** Make the stickers jump off the board and land a little way off. */
  hop() {
    const calm = this.#reduce.matches;
    this.#loose().forEach((body, i) => {
      const lift = calm ? 1.05 : 1.3;
      body.el.classList.add("is-hopping");
      const hop = body.el.animate(
        [{ scale: 1 }, { scale: lift, offset: 0.45 }, { scale: calm ? 1 : 0.95, offset: 0.85 }, { scale: 1 }],
        { duration: calm ? 300 : 560, delay: calm ? 0 : i * 35, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" },
      );
      hop.finished.then(
        () => body.el.classList.remove("is-hopping"),
        () => body.el.classList.remove("is-hopping"),
      );
      if (calm) return;
      body.vx += (Math.random() - 0.5) * 8;
      body.vy += (Math.random() - 0.5) * 8;
      body.r += (Math.random() - 0.5) * 24;
    });
    this.#kick();
  }

  /** Stickers that aren't held and aren't hidden by the CSS. */
  #loose() {
    return this.#bodies.filter((body) => !body.dragging && body.el.offsetParent);
  }

  #cap(body: StickerBody, max: number) {
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > max) [body.vx, body.vy] = [(body.vx / speed) * max, (body.vy / speed) * max];
  }

  /** Start the loop if it isn't already going. */
  #kick() {
    if (this.#last) return;
    this.#run();
  }

  /** Push overlapping stickers apart along whichever way they overlap least. */
  #collide() {
    const shown = this.#bodies.filter((body) => body.el.offsetParent);
    const sizes = shown.map((body) => [body.el.offsetWidth, body.el.offsetHeight]);
    for (let i = 0; i < shown.length; i++) {
      for (let j = i + 1; j < shown.length; j++) {
        const [a, b] = [shown[i], shown[j]];
        const [[aw, ah], [bw, bh]] = [sizes[i], sizes[j]];
        const dx = b.x + bw / 2 - (a.x + aw / 2);
        const dy = b.y + bh / 2 - (a.y + ah / 2);
        const ox = ((aw + bw) / 2) * BUMP - Math.abs(dx);
        const oy = ((ah + bh) / 2) * BUMP - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        // A held sticker doesn't budge; the other one gets all of the push.
        const aShare = a.dragging ? 0 : b.dragging ? 1 : 0.5;
        const bShare = 1 - aShare;
        if (ox < oy) {
          const sign = Math.sign(dx) || 1;
          a.x -= ox * aShare * sign;
          b.x += ox * bShare * sign;
          const closing = (b.vx - a.vx) * sign;
          if (closing < 0) [a.vx, b.vx] = [a.vx + closing * sign * bShare, b.vx - closing * sign * aShare];
        } else {
          const sign = Math.sign(dy) || 1;
          a.y -= oy * aShare * sign;
          b.y += oy * bShare * sign;
          const closing = (b.vy - a.vy) * sign;
          if (closing < 0) [a.vy, b.vy] = [a.vy + closing * sign * bShare, b.vy - closing * sign * aShare];
        }
      }
    }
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

  #last = 0;

  #run(now = performance.now()) {
    cancelAnimationFrame(this.#frame);
    // Step by elapsed time (in 60fps frames), so throws travel the same on any refresh rate.
    const steps = this.#last ? Math.min(3, (now - this.#last) / (1000 / 60)) : 1;
    this.#last = now;
    const keep = FRICTION ** steps;
    // While a remote is connected the board is always live, as the phone may tilt it at any moment.
    let moving = this.#remote;
    const pull = GRAVITY * (this.#reduce.matches ? CALM : 1) * steps;
    if (this.#remote) this.#collide();
    for (const body of this.#bodies) {
      if (body.dragging) {
        moving = true;
        continue;
      }
      if (this.#remote) {
        body.vx += this.#gravity.x * pull;
        body.vy += this.#gravity.y * pull;
      }
      body.x += body.vx * steps;
      body.y += body.vy * steps;
      body.vx *= keep;
      body.vy *= keep;
      this.#constrain(body);
      body.r = (body.r + body.vx * 0.25 * steps) * 0.97 ** steps;
      // Rolling about on the tray shouldn't spin them upside down.
      if (this.#remote) body.r = Math.max(-30, Math.min(30, body.r));
      if (Math.abs(body.vx) + Math.abs(body.vy) > 0.15) {
        moving = true;
      } else {
        body.vx = body.vy = 0;
      }
      this.#draw(body);
    }
    if (moving) this.#frame = requestAnimationFrame((time) => this.#run(time));
    else this.#last = 0;
  }
}

customElements.define("sticker-board", StickerBoard);

declare global {
  interface HTMLElementTagNameMap {
    "sticker-board": StickerBoard;
  }
}

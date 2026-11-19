/**
 * <sticker-board> lets its child `.sticker` elements be dragged, thrown and
 * bounced around inside the element's bounds.
 *
 * - Without JavaScript the stickers just sit in a wrapped row.
 * - On touch screens, press and hold to pick one up; a swipe scrolls the page.
 * - Arrow keys nudge the focused sticker (Shift for bigger steps).
 * - With reduced motion, stickers can still be dragged but don't fly.
 * - Where Document Picture-in-Picture is supported (Chrome and Edge on desktop),
 *   dragging a sticker off the edge of the window, flinging it hard off the page
 *   or pressing Enter takes it with you in a small floating window (see sticker-tray.ts).
 *
 * Attributes:
 *   bounds="selector"  confine stickers to an ancestor (defaults to the board itself)
 */

import { canTake, StickerTray } from "./sticker-tray.ts";

interface StickerBody {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dragging: boolean;
  /** In the floating window. */
  away: boolean;
  /** On its way there: off the edge, or flying, while the window opens. */
  leaving: boolean;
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
/** Letting go this close to the edge of the window (or beyond it) takes the sticker with you. */
const EDGE = 8;
/** A throw at least this fast (px per 60fps frame)… */
const FLING_SPEED = 45;
/** …that would carry it off the window within this many frames takes it with you too. */
const FLING_FRAMES = 8;

class StickerBoard extends HTMLElement {
  #bodies: StickerBody[] = [];
  #frame = 0;
  #z = 3;
  #reduce = matchMedia("(prefers-reduced-motion: reduce)");
  #resize = new ResizeObserver(() => this.#place());
  #bounds: HTMLElement = this;
  #tray = canTake ? new StickerTray((el) => this.#welcome(el)) : null;
  #prompt: HTMLButtonElement | null = null;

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
      away: false,
      leaving: false,
    }));
    if (this.#tray) {
      const hint = this.querySelector("#sticker-hint");
      if (hint) hint.textContent = "Use the arrow keys to move this sticker, or Enter to take it with you in a floating window.";
    }
    this.#bodies.forEach((body) => this.#bind(body));
    if (this.#tray) document.addEventListener("pointerdown", this.#dismissOutside, { capture: true });
    // Wait for fonts so sticker sizes are right before placing them.
    document.fonts.ready.then(() => {
      this.#place();
      this.classList.add("is-live");
      this.#resize.observe(this.#bounds);
    });
  }

  disconnectedCallback() {
    this.#resize.disconnect();
    document.removeEventListener("pointerdown", this.#dismissOutside, { capture: true });
    cancelAnimationFrame(this.#frame);
  }

  /** Scatter stickers over the board's own area, in board-relative spots. */
  #place() {
    const bounds = this.#bounds.getBoundingClientRect();
    const stage = this.getBoundingClientRect();
    const left = stage.left - bounds.left;
    const top = stage.top - bounds.top;
    // Stickers hidden by the CSS (some sit out on phones) take no spot.
    const here = this.#bodies.filter((body) => !body.away && !body.leaving);
    const shown = here.filter((body) => body.el.offsetParent);
    const spots =
      shown.length < here.length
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
      if (body.away || body.leaving) return;
      this.#dismiss();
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
      if (event.button !== 0 || body.away) return;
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
      // Shrink a little at the edge of the window, to show letting go will take it.
      if (this.#tray) el.classList.toggle("is-leaving", this.#atEdge(event.clientX, event.clientY));
      this.#draw(body);
    });

    const release = (event: PointerEvent) => {
      cancelHold();
      if (!body.dragging) return;
      body.dragging = false;
      el.classList.remove("is-dragging", "is-leaving");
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
        // A hard fling off the page keeps its full speed and flies out while the window opens.
        const flung =
          this.#tray &&
          event.type === "pointerup" &&
          speed >= FLING_SPEED &&
          this.#atEdge(last.x + vx * FLING_FRAMES, last.y + vy * FLING_FRAMES);
        if (flung) {
          [body.vx, body.vy] = [vx, vy];
          this.#take(body);
        } else {
          if (speed > MAX_SPEED) [vx, vy] = [(vx / speed) * MAX_SPEED, (vy / speed) * MAX_SPEED];
          if (speed >= MIN_SPEED) [body.vx, body.vy] = [vx, vy];
        }
      }
      if (this.#tray && !body.leaving && event.type === "pointerup" && this.#atEdge(event.clientX, event.clientY)) {
        body.vx = body.vy = 0;
        this.#take(body);
      }
      this.#last = 0;
      this.#run();
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);

    el.addEventListener("keydown", (event) => {
      if (body.away) return;
      if (event.key === "Enter" && this.#tray) {
        event.preventDefault();
        // Keep the keyboard on the board: move on to the next sticker still here.
        const here = this.#bodies.filter((other) => other === body || (!other.away && other.el.offsetParent));
        const next = here[here.indexOf(body) + 1] ?? here.at(-2);
        this.#take(body, next?.el);
        return;
      }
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

  #last = 0;

  #run(now = performance.now()) {
    cancelAnimationFrame(this.#frame);
    // Step by elapsed time (in 60fps frames), so throws travel the same on any refresh rate.
    const steps = this.#last ? Math.min(3, (now - this.#last) / (1000 / 60)) : 1;
    this.#last = now;
    const keep = FRICTION ** steps;
    let moving = false;
    for (const body of this.#bodies) {
      if (body.away) continue;
      if (body.dragging) {
        moving = true;
        continue;
      }
      body.x += body.vx * steps;
      body.y += body.vy * steps;
      body.vx *= keep;
      body.vy *= keep;
      // One on its way out can leave the board.
      if (!body.leaving) this.#constrain(body);
      body.r = (body.r + body.vx * 0.25 * steps) * 0.97 ** steps;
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

  #atEdge(x: number, y: number) {
    return x <= EDGE || y <= EDGE || x >= innerWidth - EDGE || y >= innerHeight - EDGE;
  }

  /** Send a sticker to the floating window. If it won't open, offer a button that will. */
  async #take(body: StickerBody, focusNext?: HTMLElement) {
    if (!this.#tray || body.away || body.leaving) return;
    this.#dismiss();
    body.leaving = true;
    const hadFocus = body.el.matches(":focus");
    try {
      // The window needs a recent click or key press. A long drag can outlast it.
      if (navigator.userActivation && !navigator.userActivation.isActive) throw new Error("No user activation");
      await this.#tray.take(body.el);
      body.away = true;
      body.el.style.removeProperty("--i");
      if (hadFocus) focusNext?.focus();
    } catch {
      this.#offer(body, hadFocus);
    } finally {
      body.leaving = false;
      if (!body.away) {
        body.vx = body.vy = 0;
        this.#constrain(body);
        this.#draw(body);
      }
    }
  }

  /** A "take it with you" button by the sticker, for when the window couldn't open by itself. */
  #offer(body: StickerBody, focus: boolean) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "take-prompt";
    button.textContent = "Click to take it with you";
    button.style.zIndex = String(++this.#z);
    button.addEventListener("click", () => this.#take(body));
    button.addEventListener("keydown", (event) => event.key === "Escape" && (this.#dismiss(), body.el.focus()));
    this.append(button);
    // Just below the sticker, kept on the board.
    this.#constrain(body);
    const x = Math.max(4, Math.min(body.x, this.#bounds.clientWidth - button.offsetWidth - 4));
    const below = body.y + body.el.offsetHeight + 10;
    const y = below + button.offsetHeight < this.#bounds.clientHeight - 4 ? below : body.y - button.offsetHeight - 10;
    button.style.translate = `${x}px ${y}px`;
    this.#prompt = button;
    if (focus) button.focus();
  }

  #dismiss() {
    this.#prompt?.remove();
    this.#prompt = null;
  }

  // Pressing anywhere else puts the prompt away.
  #dismissOutside = (event: Event) => {
    if (this.#prompt && event.target !== this.#prompt) this.#dismiss();
  };

  /** A sticker back from the floating window lands where it left, and sticks on again. */
  #welcome(el: HTMLElement) {
    const body = this.#bodies.find((other) => other.el === el);
    if (!body) return;
    const list = this.querySelector("ul")!;
    const after = this.#bodies.slice(this.#bodies.indexOf(body) + 1).find((other) => other.el.parentNode === list);
    list.insertBefore(el, after?.el ?? null);
    body.away = false;
    body.vx = body.vy = 0;
    el.style.zIndex = String(++this.#z);
    this.#constrain(body);
    this.#draw(body);
  }
}

customElements.define("sticker-board", StickerBoard);

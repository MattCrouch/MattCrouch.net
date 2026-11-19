/**
 * A small always-on-top window (Document Picture-in-Picture) that holds the
 * stickers you take off the homepage, so they float over whatever else you're
 * looking at. Only one such window can be open, so every sticker you take joins
 * the same one.
 *
 * - Drag a sticker around inside it; drag one out of the window to put it back.
 * - Arrow keys move the focused sticker; Enter puts it back.
 * - "Put it back" returns the lot, and so does closing the window.
 *
 * Chrome and Edge on desktop only. Elsewhere `canTake` is false and nothing here runs.
 */

interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

const pip = (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;

export const canTake = Boolean(pip);

/** Room left along the bottom for the "Put it back" button. */
const FOOT = 52;

/**
 * Copy the page's styles into the window so stickers look the same there.
 * Width-based media queries are left out: the window is phone-sized, and the
 * phone layout would shrink the stickers and hide some of them.
 */
const copyStyles = (to: Document) => {
  const narrow = /max-width|width\s*<|<=?\s*width/;
  for (const sheet of document.styleSheets) {
    try {
      const css = [...sheet.cssRules]
        .filter((rule) => !(rule instanceof CSSMediaRule && narrow.test(rule.conditionText)))
        .map((rule) => rule.cssText)
        .join("\n");
      const style = to.createElement("style");
      style.textContent = css;
      to.head.append(style);
    } catch {
      // A sheet from another origin can't be read, so link to it instead.
      if (!sheet.href) continue;
      const link = to.createElement("link");
      link.rel = "stylesheet";
      link.href = sheet.href;
      to.head.append(link);
    }
  }
};

export class StickerTray {
  #win: Window | null = null;
  #opening: Promise<Window> | null = null;
  #spots = new Map<HTMLElement, { x: number; y: number }>();
  #z = 3;
  #home: (el: HTMLElement) => void;

  /** `home` puts a sticker back on the page; the tray has already let go of it. */
  constructor(home: (el: HTMLElement) => void) {
    this.#home = home;
  }

  /**
   * Move a sticker into the window, opening it first if need be. Opening needs a
   * recent click, tap or key press, and rejects (NotAllowedError) without one.
   */
  async take(el: HTMLElement) {
    const win = this.#win ?? (await (this.#opening ??= this.#open().finally(() => (this.#opening = null))));
    const list = win.document.querySelector("ul")!;
    list.append(el);
    // Of a few random spots, the one furthest from the stickers already there.
    const room = { w: Math.max(0, win.innerWidth - el.offsetWidth), h: Math.max(0, win.innerHeight - FOOT - el.offsetHeight) };
    const others = [...this.#spots].map(([other, at]) => ({ x: at.x + other.offsetWidth / 2, y: at.y + other.offsetHeight / 2 }));
    let spot = { x: room.w / 2, y: room.h / 2 };
    let best = -1;
    for (let i = 0; i < 12 && others.length; i++) {
      const at = { x: Math.random() * room.w, y: Math.random() * room.h };
      const centre = { x: at.x + el.offsetWidth / 2, y: at.y + el.offsetHeight / 2 };
      const gap = Math.min(...others.map((other) => Math.hypot(other.x - centre.x, other.y - centre.y)));
      if (gap > best) [spot, best] = [at, gap];
    }
    this.#spots.set(el, spot);
    el.style.zIndex = String(++this.#z);
    this.#draw(el);
    this.#label();
  }

  async #open() {
    const win = await pip!.requestWindow({ width: 360, height: 280 });
    const doc = win.document;
    doc.documentElement.lang = "en-GB";
    doc.title = "Stickers";
    const base = doc.createElement("base");
    base.href = location.href;
    doc.head.append(base);
    copyStyles(doc);

    doc.body.className = "sticker-tray";
    doc.body.innerHTML = `
      <p id="sticker-hint" class="visually-hidden">Use the arrow keys to move this sticker, or Enter to put it back.</p>
      <ul role="list" aria-label="Stickers you took with you"></ul>
      <button type="button" class="tray-put-back">Put it back</button>`;
    const list = doc.querySelector("ul")!;
    doc.querySelector("button")!.addEventListener("click", () => [...this.#spots.keys()].forEach((el) => this.#putBack(el)));

    this.#bindDrag(win, list);

    list.addEventListener("keydown", (event) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>(".sticker");
      const spot = el && this.#spots.get(el);
      if (!el || !spot) return;
      if (event.key === "Enter") {
        event.preventDefault();
        const stickers = [...this.#spots.keys()];
        const next = stickers[stickers.indexOf(el) + 1] ?? stickers.at(-2);
        this.#putBack(el);
        next?.focus();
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
      spot.x += move[0];
      spot.y += move[1];
      el.style.zIndex = String(++this.#z);
      this.#draw(el);
    });

    // Resizing the window spreads the stickers out or packs them in to match.
    let size = { w: win.innerWidth, h: win.innerHeight };
    win.addEventListener("resize", () => {
      const sx = win.innerWidth / size.w;
      const sy = win.innerHeight / size.h;
      size = { w: win.innerWidth, h: win.innerHeight };
      this.#spots.forEach((spot, el) => {
        spot.x *= sx;
        spot.y *= sy;
        this.#draw(el);
      });
    });

    // Closing the window (or the page going away) sends every sticker home.
    win.addEventListener("pagehide", () => {
      this.#win = null;
      [...this.#spots.keys()].forEach((el) => this.#putBack(el, false));
    });

    this.#win = win;
    return win;
  }

  #bindDrag(win: Window, list: HTMLElement) {
    let drag: { el: HTMLElement; id: number; dx: number; dy: number } | null = null;

    list.addEventListener("pointerdown", (event) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>(".sticker");
      const spot = el && this.#spots.get(el);
      if (!el || !spot || event.button !== 0) return;
      el.setPointerCapture(event.pointerId);
      drag = { el, id: event.pointerId, dx: event.clientX - spot.x, dy: event.clientY - spot.y };
      el.style.zIndex = String(++this.#z);
      el.classList.add("is-dragging");
    });

    list.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const spot = this.#spots.get(drag.el)!;
      spot.x = event.clientX - drag.dx;
      spot.y = event.clientY - drag.dy;
      // Dragging past the edge of the window shows it's on its way back.
      drag.el.classList.toggle("is-leaving", this.#outside(win, event));
      drag.el.style.translate = `${spot.x}px ${spot.y}px`;
    });

    const drop = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { el } = drag;
      drag = null;
      el.classList.remove("is-dragging", "is-leaving");
      if (event.type === "pointerup" && this.#outside(win, event)) this.#putBack(el);
      else this.#draw(el);
    };
    list.addEventListener("pointerup", drop);
    list.addEventListener("pointercancel", drop);
  }

  #outside(win: Window, { clientX: x, clientY: y }: PointerEvent) {
    return x < 0 || y < 0 || x > win.innerWidth || y > win.innerHeight;
  }

  /** Place a sticker at its spot, kept inside the window. */
  #draw(el: HTMLElement) {
    const spot = this.#spots.get(el);
    const win = this.#win;
    if (!spot || !win) return;
    spot.x = Math.max(4, Math.min(spot.x, win.innerWidth - el.offsetWidth - 4));
    spot.y = Math.max(4, Math.min(spot.y, win.innerHeight - el.offsetHeight - 4));
    el.style.translate = `${spot.x}px ${spot.y}px`;
  }

  #label() {
    const button = this.#win?.document.querySelector("button");
    if (button) button.textContent = this.#spots.size > 1 ? "Put them back" : "Put it back";
  }

  #putBack(el: HTMLElement, close = true) {
    if (!this.#spots.delete(el)) return;
    this.#home(el);
    this.#label();
    if (close && !this.#spots.size) this.#win?.close();
  }
}

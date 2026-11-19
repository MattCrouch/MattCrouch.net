/**
 * Pull the pin. A pin in the homepage hero is holding the page together: pull it
 * (drag it out, click it, press Enter or Space, or shake a phone) and the page's
 * pieces fall into a pile at the bottom of the screen, where they can be picked
 * up and thrown. Put it back (the button, the pin itself, or Escape) and every
 * piece flies back to its place.
 *
 * - Pieces never leave the DOM or the layout. They're only moved with translate,
 *   rotate and scale, so the reading order, links and focus stay as they are.
 * - Without JavaScript there's no pin. With reduced motion, pieces drop straight
 *   down without spinning or bouncing, and go back without overshooting.
 * - A small hand-rolled loop: gravity, walls, a floor and box stacking. Each
 *   piece collides as its (rotated) bounding box, which is close enough for a pile.
 */

// A module, so its names don't clash with the other page scripts.
export {};

/** What falls. None of these sit inside another. */
const PIECES = [
  ".hero .nav .mark",
  ".hero .nav li",
  ".hero h1 .word",
  ".hero .intro",
  ".hero .hello a",
  ".hero .note",
  ".hero .sticker > span",
  "[data-pin]",
  "#content .shead > *",
  ".bento > .tile",
].join(",");

/** Gravity, in px per 60fps frame, per frame. */
const G = 0.7;
const MAX_FALL = 36;
/** Share of speed kept when bouncing off the floor, a wall or another piece. */
const BOUNCE = 0.3;
/** Share of sideways speed kept per frame while resting on something. */
const GRIP = 0.82;
/** Collision passes per frame: more makes stacks steadier. */
const PASSES = 4;
/** How far the pin has to be tugged before it comes out. */
const POP = 56;
/** Moving further than this while pressing means a drag, not a click. */
const SLOP = 6;
/** Throws are measured over this much recent pointer movement, capped at MAX_THROW. */
const SAMPLE_MS = 80;
const MAX_THROW = 40;
const MIN_THROW = 1.5;

interface Body {
  el: HTMLElement;
  /** Centre on screen, in viewport px. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Rotation and spin, in degrees. */
  a: number;
  va: number;
  /** Unscaled size. */
  w: number;
  h: number;
  /** Scale now, and the scale it shrinks to so the whole page fits in one pile. */
  s: number;
  fit: number;
  /** Centre of its place in the layout, on screen, and the translate last written. */
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  /** The tilt it settles at. */
  rest: number;
  /** Rotation of the sticker it belongs to, held at zero while the page is down. */
  tilt: number;
  wakeAt: number;
  still: number;
  asleep: boolean;
  held: boolean;
  grounded: boolean;
  saved: { position: string; zIndex: string; parentZ: string | null };
}

type Sample = { x: number; y: number; t: number };

const root = document.documentElement;
const spot = document.querySelector<HTMLElement>("[data-pin-spot]");
const pin = document.querySelector<HTMLElement>("[data-pin]");
const button = document.querySelector<HTMLButtonElement>("[data-pin-button]");
const back = document.querySelector<HTMLButtonElement>("[data-pin-back]");
const shake = document.querySelector<HTMLButtonElement>("[data-pin-shake]");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

let state: "intact" | "pulled" | "restoring" = "intact";
let bodies: Body[] = [];
const byEl = new WeakMap<Element, Body>();
let frame = 0;
let last = 0;
let z = 20;
let held: { b: Body; id: number; ox: number; oy: number; startX: number; startY: number; samples: Sample[] } | null =
  null;
/** Set by a drag, so the click that ends it doesn't also follow a link or press a button. */
let suppressClick = false;

const random = (spread: number) => (Math.random() - 0.5) * spread;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const degrees = (value: string) => parseFloat(value) || 0;
const parent = (el: Element) => (el.parentElement?.matches(".sticker") ? el.parentElement : null);

/** Half the width and height of a body's bounding box, as it's rotated and scaled now. */
const extent = (b: Body): [number, number] => {
  const r = (b.a * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  const w = b.w * b.s;
  const h = b.h * b.s;
  return [(w * c + h * s) / 2, (w * s + h * c) / 2];
};
const lightness = (b: Body) => (b.held || b.asleep ? 0 : 1 / (b.w * b.h * b.s * b.s));
const wake = (b: Body) => {
  b.asleep = false;
  b.still = 0;
};

/** A new body for an element, read before the page goes loose (which flattens stickers). */
function create(el: HTMLElement): Body {
  const sticker = parent(el);
  const tilt = sticker ? degrees(getComputedStyle(sticker).rotate) : 0;
  // The pin may be part-way out already, mid-tug.
  const [tx = 0, ty = 0] = el.style.translate.split(" ").map((v) => parseFloat(v) || 0);
  const b: Body = {
    el,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    a: degrees(getComputedStyle(el).rotate) + tilt,
    va: 0,
    w: 0,
    h: 0,
    s: 1,
    fit: 1,
    lx: 0,
    ly: 0,
    tx,
    ty,
    rest: 0,
    tilt,
    wakeAt: 0,
    still: 0,
    asleep: false,
    held: false,
    grounded: false,
    saved: { position: el.style.position, zIndex: el.style.zIndex, parentZ: sticker ? sticker.style.zIndex : null },
  };
  byEl.set(el, b);
  return b;
}

/** Ready a body to move: on top of the page, sized, and measured. */
function loosen(b: Body) {
  const { el } = b;
  el.dataset.piece = "";
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  raise(b);
  b.w = el.offsetWidth;
  b.h = el.offsetHeight;
  measure(b);
  if (!reduce.matches) {
    b.rest = random(10);
    // Big pieces spin slower.
    b.va = random(14) / Math.max(1, Math.sqrt((b.w * b.h) / 8000));
    b.vx = random(3);
  }
}

function raise(b: Body) {
  b.el.style.zIndex = String(++z);
  const sticker = parent(b.el);
  if (sticker) sticker.style.zIndex = String(z);
}

/** Where its place in the layout is now: it moves when the page scrolls, resizes or reflows. */
function measure(b: Body) {
  const r = b.el.getBoundingClientRect();
  b.lx = r.left + r.width / 2 - b.tx;
  b.ly = r.top + r.height / 2 - b.ty;
}

function draw(b: Body) {
  b.tx = b.x - b.lx;
  b.ty = b.y - b.ly;
  // Important, so they win over the pieces' own animations and hover effects.
  const style = b.el.style;
  style.setProperty("translate", `${b.tx}px ${b.ty}px`, "important");
  style.setProperty("rotate", `${b.a}deg`, "important");
  style.setProperty("scale", String(b.s), "important");
}

/**
 * Shrink pieces so the page fits in a pile on the bottom part of the screen. A
 * pile of boxes is mostly gaps, so the pieces' own area only gets about a third
 * of the screen. Words, links and stickers keep more of their size; the tiles
 * take the squeeze.
 */
function fit(list: Body[], W: number, H: number) {
  const budget = W * H * 0.3;
  const big = (b: Body) => b.el.matches(".tile");
  let small = 0;
  let large = 0;
  for (const b of list) {
    if (big(b)) large += b.w * b.h;
    else small += b.w * b.h;
  }
  const smallFit = Math.min(1, Math.sqrt((budget * 0.5) / Math.max(1, small)));
  const room = budget - small * smallFit ** 2;
  const largeFit = clamp(Math.sqrt(room / Math.max(1, large)), 0.25, 1);
  for (const b of list) b.fit = Math.min(big(b) ? largeFit : smallFit, (W * 0.9) / b.w);
}

/** Pieces already on screen fall where they are, the nearest to the pin first. The rest rain in from above. */
function drop(list: Body[], now: number, W: number, H: number, from: { x: number; y: number }, queue = 0) {
  for (const b of list) {
    b.x = b.lx + b.tx;
    b.y = b.ly + b.ty;
    const [, hy] = extent(b);
    if (b.y + hy > 0 && b.y - hy < H) {
      b.wakeAt = now + Math.min(500, Math.hypot(b.x - from.x, b.y - from.y) * 0.5);
    } else {
      b.s = b.fit;
      const [hx, hy] = extent(b);
      // Anywhere across the top, or a column of tiles would land as one tower.
      b.x = hx + Math.random() * Math.max(0, W - hx * 2);
      b.y = -hy - 20;
      b.wakeAt = now + 400 + queue++ * 140;
    }
  }
}

function pull(how: "click" | "drag" | "shake", event?: PointerEvent) {
  if (state !== "intact" || !pin || !button || !back) return;
  state = "pulled";
  const now = performance.now();
  bodies = [...document.querySelectorAll<HTMLElement>(PIECES)].filter((el) => el.offsetWidth && el.offsetHeight).map(create);
  const scrollbar = root.clientWidth;
  root.classList.add("pin-pulled", "pin-loose");
  root.style.setProperty("--pin-gutter", `${root.clientWidth - scrollbar}px`);
  const W = root.clientWidth;
  const H = root.clientHeight;
  bodies.forEach(loosen);
  fit(bodies, W, H);
  const pinBody = byEl.get(pin)!;
  drop(bodies, now, W, H, { x: pinBody.lx + pinBody.tx, y: pinBody.ly + pinBody.ty });
  // The pin itself comes out first, with a pop.
  pinBody.wakeAt = now;
  if (how !== "drag" && !reduce.matches) {
    pinBody.vy = -12;
    pinBody.vx = random(8);
    pinBody.va = 16;
  }
  bodies.forEach(draw);
  button.setAttribute("aria-label", "Put the pin back");
  back.hidden = false;
  back.focus({ preventScroll: true });
  if (how === "drag" && event) grab(pinBody, event);
  kick();
}

function putBack(instant = false) {
  if (state !== "pulled" || !button || !back) return;
  state = "restoring";
  cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
  if (held) {
    held.b.el.classList.remove("is-held");
    held = null;
  }
  const refocus = document.activeElement === back;
  root.classList.remove("pin-pulled");
  root.style.removeProperty("--pin-gutter");
  back.hidden = true;
  button.setAttribute("aria-label", "Pull the pin");
  if (refocus) button.focus({ preventScroll: true });

  // FLIP: each piece's place in the layout, measured afresh (things may have
  // moved, or arrived, since it fell), then a flight from the pile back to it.
  const list = bodies.filter((b) => b.el.isConnected);
  for (const b of list) {
    for (const prop of ["translate", "rotate", "scale"]) b.el.style.removeProperty(prop);
  }
  const rects = list.map((b) => b.el.getBoundingClientRect());
  const duration = instant ? 0 : reduce.matches ? 250 : 800;
  const flights = duration
    ? list.map((b, i) => {
        const r = rects[i];
        // Its own rotation, plus its sticker's, which comes back when the page does.
        const to = degrees(getComputedStyle(b.el).rotate) + b.tilt;
        const from = to + ((((b.a - to) % 360) + 540) % 360) - 180;
        return b.el.animate(
          [
            {
              translate: `${b.x - (r.left + r.width / 2)}px ${b.y - (r.top + r.height / 2)}px`,
              rotate: `${from}deg`,
              scale: String(b.s),
            },
            { translate: "0px 0px", rotate: `${to}deg`, scale: "1" },
          ],
          {
            duration,
            delay: reduce.matches ? 0 : Math.min(i * 18, 500),
            easing: reduce.matches ? "ease-out" : "cubic-bezier(0.3, 1.35, 0.5, 1)",
            fill: "both",
          },
        );
      })
    : [];
  const done = () => {
    root.classList.remove("pin-loose");
    for (const flight of flights) flight.cancel();
    for (const b of list) {
      b.el.style.position = b.saved.position;
      b.el.style.zIndex = b.saved.zIndex;
      delete b.el.dataset.piece;
      const sticker = parent(b.el);
      if (sticker && b.saved.parentZ !== null) sticker.style.zIndex = b.saved.parentZ;
    }
    bodies = [];
    state = "intact";
  };
  if (flights.length) Promise.all(flights.map((f) => f.finished)).then(done, done);
  else done();
}

function kick() {
  if (!frame) frame = requestAnimationFrame(run);
}

function run(time: number) {
  frame = 0;
  if (state !== "pulled") return;
  // Step by elapsed time (in 60fps frames), so it falls the same on any refresh rate.
  const steps = last ? Math.min(2, (time - last) / (1000 / 60)) : 1;
  last = time;
  const W = root.clientWidth;
  const H = root.clientHeight;
  bodies.forEach(measure);

  let busy = false;
  const live: Body[] = [];
  for (const b of bodies) {
    if (time < b.wakeAt) {
      busy = true;
      continue;
    }
    live.push(b);
    if (b.held) busy = true;
    if (b.held || b.asleep) continue;
    busy = true;
    b.vy = Math.min(b.vy + G * steps, MAX_FALL);
    b.x += b.vx * steps;
    b.y += b.vy * steps;
    b.s += (b.fit - b.s) * Math.min(1, 0.12 * steps);
    if (Math.abs(b.fit - b.s) < 0.002) b.s = b.fit;
    b.grounded = false;
  }

  for (let pass = 0; pass < PASSES; pass++) {
    collide(live);
    for (const b of live) contain(b, W, H);
  }

  for (const b of live) {
    if (b.held || b.asleep) continue;
    if (!reduce.matches) {
      if (b.grounded) {
        // Settle flat: on a side, the right way up or upside down, give or take a tilt.
        const target = Math.round((b.a - b.rest) / 90) * 90 + b.rest;
        b.va = b.va * 0.6 + (target - b.a) * 0.12;
      }
      b.a += b.va * steps;
    }
    b.vx *= (b.grounded ? GRIP : 0.995) ** steps;
    const resting = Math.abs(b.vx) < 0.3 && Math.abs(b.vy) < 0.8 && Math.abs(b.va) < 0.3;
    if (b.grounded && resting) {
      if (++b.still > 20) {
        b.asleep = true;
        b.vx = b.vy = b.va = 0;
        b.s = b.fit;
      }
    } else {
      b.still = 0;
    }
  }

  bodies.forEach(draw);
  if (busy) kick();
  else last = 0;
}

/** Push overlapping pieces apart, lighter ones further, and trade their speeds. */
function collide(list: Body[]) {
  for (let i = 0; i < list.length; i++) {
    const A = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const B = list[j];
      const ia = lightness(A);
      const ib = lightness(B);
      if (ia + ib === 0) continue;
      const [ax, ay] = extent(A);
      const [bx, by] = extent(B);
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const px = ax + bx - Math.abs(dx);
      if (px <= 0) continue;
      const py = ay + by - Math.abs(dy);
      if (py <= 0) continue;
      const share = 1 / (ia + ib);
      if (py < px) {
        const sign = dy < 0 ? -1 : 1;
        A.y -= sign * py * ia * share;
        B.y += sign * py * ib * share;
        const [top, under] = sign > 0 ? [A, B] : [B, A];
        top.grounded = true;
        meet(top, under, "vy", "vx");
        // Balanced with its middle over the edge: it tips off.
        const overhang = top.x - under.x;
        if (!top.held && Math.abs(overhang) > (sign > 0 ? bx : ax)) {
          wake(top);
          top.vx += Math.sign(overhang) * 0.25;
          if (!reduce.matches) top.va += Math.sign(overhang) * 0.4;
        }
      } else {
        const sign = dx < 0 ? -1 : 1;
        A.x -= sign * px * ia * share;
        B.x += sign * px * ib * share;
        const [left, right] = sign > 0 ? [A, B] : [B, A];
        meet(left, right, "vx", "vy");
      }
    }
  }
}

/** Two pieces touching along an axis: if they're closing in, they share one speed (plus a little bounce). */
function meet(first: Body, second: Body, along: "vx" | "vy", across: "vx" | "vy") {
  const closing = first[along] - second[along];
  if (closing <= 0) return;
  if (closing > 3) {
    if (second.asleep) wake(second);
    if (first.asleep) wake(first);
  }
  const i1 = lightness(first);
  const i2 = lightness(second);
  if (i1 + i2 === 0) return;
  const shared = (first[along] * i2 + second[along] * i1) / (i1 + i2);
  const bounce = reduce.matches || closing < 3 ? 0 : closing * BOUNCE;
  if (i1) first[along] = shared - bounce * (i1 / (i1 + i2));
  if (i2) second[along] = shared + bounce * (i2 / (i1 + i2));
  // Friction: what's resting on something slides along with it.
  const slide = (first[across] * i2 + second[across] * i1) / (i1 + i2);
  if (i1) first[across] += (slide - first[across]) * 0.3;
  if (i2) second[across] += (slide - second[across]) * 0.3;
}

/** Keep a piece on screen: walls either side and the floor below. It can be thrown off the top. */
function contain(b: Body, W: number, H: number) {
  if (b.asleep) return;
  const [hx, hy] = extent(b);
  const bounce = reduce.matches ? 0 : BOUNCE;
  if (b.x - hx < 0) {
    b.x = Math.min(hx, W / 2);
    if (b.vx < 0) b.vx = -b.vx * bounce;
  } else if (b.x + hx > W) {
    b.x = Math.max(W - hx, W / 2);
    if (b.vx > 0) b.vx = -b.vx * bounce;
  }
  if (b.y + hy > H) {
    b.y = H - hy;
    if (b.vy > 0) b.vy = b.vy < 3 ? 0 : -b.vy * bounce;
    b.grounded = true;
  }
}

/** Pick up a piece. Everything wakes, so what was resting on it can fall. */
function grab(b: Body, event: PointerEvent) {
  try {
    b.el.setPointerCapture(event.pointerId);
  } catch {
    // The pointer may have gone already.
  }
  bodies.forEach(wake);
  b.held = true;
  b.wakeAt = 0;
  b.vx = b.vy = b.va = 0;
  b.el.classList.add("is-held");
  raise(b);
  const { clientX: x, clientY: y } = event;
  held = { b, id: event.pointerId, ox: x - b.x, oy: y - b.y, startX: x, startY: y, samples: [{ x, y, t: performance.now() }] };
  kick();
}

function move(event: PointerEvent) {
  if (!held || event.pointerId !== held.id) return;
  const { b } = held;
  const now = performance.now();
  held.samples.push({ x: event.clientX, y: event.clientY, t: now });
  held.samples = held.samples.filter((sample) => now - sample.t <= SAMPLE_MS);
  if (Math.hypot(event.clientX - held.startX, event.clientY - held.startY) > SLOP) suppressClick = true;
  const x = event.clientX - held.ox;
  const y = event.clientY - held.oy;
  // Its speed while held is what it pushes other pieces with.
  b.vx = x - b.x;
  b.vy = y - b.y;
  b.x = x;
  b.y = y;
  // Swing into the direction of travel, like something held by one corner.
  if (!reduce.matches) b.a += clamp(b.vx, -10, 10) * 0.2;
  kick();
}

function release(event: PointerEvent) {
  if (!held || event.pointerId !== held.id) return;
  const { b, samples } = held;
  held = null;
  b.held = false;
  b.el.classList.remove("is-held");
  b.vx = b.vy = 0;
  const now = performance.now();
  const recent = samples.filter((sample) => now - sample.t <= SAMPLE_MS);
  if (!reduce.matches && recent.length >= 2) {
    const first = recent[0];
    const end = recent.at(-1)!;
    const dt = Math.max(16, end.t - first.t);
    let vx = ((end.x - first.x) / dt) * 16;
    let vy = ((end.y - first.y) / dt) * 16;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_THROW) [vx, vy] = [(vx / speed) * MAX_THROW, (vy / speed) * MAX_THROW];
    if (speed >= MIN_THROW) {
      [b.vx, b.vy] = [vx, vy];
      b.va = vx * 0.6;
    }
  }
  kick();
}

/** Find the piece an event happened in. */
const pieceAt = (target: EventTarget | null) => {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    const b = byEl.get(el);
    if (b && state === "pulled" && bodies.includes(b)) return b;
  }
  return null;
};

/**
 * Live tiles are server islands, so they can arrive after the pin is pulled. One
 * that replaces a placeholder in the pile takes the placeholder's spot; anything
 * else new falls in from above.
 */
function arrive(records: MutationRecord[]) {
  if (state !== "pulled") return;
  const now = performance.now();
  const gone = bodies.filter((b) => !b.el.isConnected);
  const W = root.clientWidth;
  const H = root.clientHeight;
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (!(node instanceof HTMLElement) || !node.matches(".bento > .tile") || byEl.has(node)) continue;
      const kind = [...node.classList].find((name) => name.startsWith("t-"));
      const old = gone.find((b) => kind && b.el.classList.contains(kind));
      const b = create(node);
      loosen(b);
      if (old) {
        gone.splice(gone.indexOf(old), 1);
        Object.assign(b, { x: old.x, y: old.y, vx: old.vx, vy: old.vy, a: old.a, va: old.va, s: old.s, fit: old.fit, rest: old.rest });
        b.el.style.zIndex = old.el.style.zIndex;
      } else {
        b.fit = bodies.find((other) => other.el.matches(".tile"))?.fit ?? 0.5;
        drop([b], now, W, H, { x: W / 2, y: 0 });
      }
      bodies.push(b);
      draw(b);
    }
  }
  bodies = bodies.filter((b) => b.el.isConnected);
  kick();
}

/** Shaking a phone pulls the pin, or tosses the pile about once it's down. */
function listenForShakes() {
  let previous: { x: number; y: number; z: number; t: number } | null = null;
  let jolts: number[] = [];
  let calm = 0;
  addEventListener("devicemotion", (event) => {
    const g = event.accelerationIncludingGravity;
    if (!g || g.x === null) return;
    const now = performance.now();
    const current = { x: g.x ?? 0, y: g.y ?? 0, z: g.z ?? 0, t: now };
    if (!previous || now - previous.t >= 100) {
      if (previous) {
        const jolt = Math.abs(current.x - previous.x) + Math.abs(current.y - previous.y) + Math.abs(current.z - previous.z);
        jolts = jolts.filter((t) => now - t < 1000);
        if (jolt > 30 && now > calm) jolts.push(now);
        if (jolts.length >= 2) {
          jolts = [];
          calm = now + 1000;
          shaken();
        }
      }
      previous = current;
    }
  });
}

function shaken() {
  if (state === "intact") return pull("shake");
  if (state !== "pulled" || reduce.matches) return;
  for (const b of bodies) {
    wake(b);
    b.vx += random(24);
    b.vy -= 6 + Math.random() * 10;
    b.va += random(20);
  }
  kick();
}

if (spot && pin && button && back) {
  // Wait for fonts, as the stickers do, so everything is its real size.
  document.fonts.ready.then(() => {
    spot.hidden = false;
  });

  button.addEventListener("click", () => {
    if (state === "intact") pull("click");
    else if (state === "pulled") putBack();
  });
  back.addEventListener("click", () => putBack());

  // Tugging the pin: it gives a little, then comes out. Let go early and it springs back.
  let tug: { id: number; x: number; y: number } | null = null;
  const letGo = () => {
    if (!tug) return;
    tug = null;
    pin.classList.remove("is-tugged");
    pin.style.translate = pin.style.rotate = "";
  };
  button.addEventListener("pointerdown", (event) => {
    if (state !== "intact" || event.button !== 0) return;
    tug = { id: event.pointerId, x: event.clientX, y: event.clientY };
    pin.classList.add("is-tugged");
    try {
      button.setPointerCapture(event.pointerId);
    } catch {
      // The pointer may have gone already.
    }
  });
  button.addEventListener("pointermove", (event) => {
    if (!tug || event.pointerId !== tug.id) return;
    const dx = event.clientX - tug.x;
    const dy = event.clientY - tug.y;
    const distance = Math.hypot(dx, dy);
    if (distance > SLOP) suppressClick = true;
    if (distance > POP) {
      tug = null;
      pin.classList.remove("is-tugged");
      pull("drag", event);
      return;
    }
    pin.style.translate = `${dx * 0.45}px ${dy * 0.45}px`;
    pin.style.rotate = `${dx * 0.15}deg`;
  });
  button.addEventListener("pointerup", letGo);
  button.addEventListener("pointercancel", letGo);

  // While the page is down, presses on pieces pick them up, before the stickers'
  // own dragging (or anything else) sees them.
  document.addEventListener(
    "pointerdown",
    (event) => {
      suppressClick = false;
      if (state !== "pulled" || held || event.button !== 0) return;
      const b = pieceAt(event.target);
      if (!b) return;
      event.stopPropagation();
      grab(b, event);
    },
    true,
  );
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  // Links and images would otherwise be dragged by the browser instead.
  document.addEventListener("dragstart", (event) => {
    if (state === "pulled" && pieceAt(event.target)) event.preventDefault();
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (state !== "pulled") return;
      if (event.key === "Escape") {
        event.preventDefault();
        putBack();
      } else if (event.key.startsWith("Arrow") && event.target instanceof Element && event.target.closest(".sticker")) {
        // Stickers move with the arrow keys; while they're in the pile, they stay put.
        event.stopPropagation();
      }
    },
    true,
  );

  addEventListener("scroll", () => state === "pulled" && kick(), { passive: true });
  addEventListener("resize", () => {
    if (state !== "pulled") return;
    bodies.forEach(wake);
    kick();
  });
  addEventListener("beforeprint", () => putBack(true));

  const bento = document.querySelector(".bento");
  if (bento) new MutationObserver(arrive).observe(bento, { childList: true });

  if (shake && "DeviceMotionEvent" in window && matchMedia("(pointer: coarse)").matches) {
    shake.hidden = false;
    // iOS asks permission for motion, and only from a tap, so shaking is offered rather than assumed.
    shake.addEventListener(
      "click",
      async () => {
        const motion = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<PermissionState> };
        try {
          if (motion.requestPermission && (await motion.requestPermission()) !== "granted") throw new Error("denied");
        } catch {
          shake.hidden = true;
          return;
        }
        listenForShakes();
        shake.textContent = "go on, shake it";
        shake.disabled = true;
      },
      { once: true },
    );
  }
}

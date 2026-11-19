/**
 * The computer's half of the phone inspector, loaded once a phone has connected
 * (see desktop.ts). The phone says which way it's pointing; this moves a crosshair
 * over the page, highlights whatever is under it like devtools does, and sends the
 * phone that element's HTML, its CSS rules and any note about it.
 */
// Inlined and added on start: Astro's build drops CSS imported by a lazily loaded script.
import css from "./inspector.css?inline";
import { inspectorNotes } from "#data/inspector-notes.ts";
import type { DesktopMessage, Inspected, PhoneMessage } from "./signal.ts";

/** Turning the phone this many degrees sweeps the crosshair across the whole window. */
const SWEEP_DEG = 40;
/** A finger dragged on the phone's trackpad moves the crosshair this much further. */
const NUDGE_GAIN = 1.6;
/** How often a held element's changing attributes are sent (a thrown sticker, say). */
const LIVE_MS = 100;

/** The crosshair snaps to the nearest of these, so it lands on whole things, not single letters. */
const SNAP = [
  "[data-remote]",
  ".sticker",
  ".hl",
  "a",
  "button",
  "img",
  "h1",
  "h2",
  "h3",
  "p",
  "li",
  "nav",
  ".tile",
  "sticker-board",
  "header",
  "footer",
  "main",
].join(",");

/** Rules too general to be interesting. */
const SKIP_SELECTOR = /^(\*|html|body|:root|::?selection|\*::?(before|after))$/;
/** Astro's scoping attributes, which mean nothing to anyone reading. */
const SCOPE = /\[data-astro-cid-[\w-]+\]|:where\(\.astro-[\w-]+\)/g;

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const labelOf = (el: Element) => {
  const classes = [...el.classList].filter((name) => !name.startsWith("astro-")).slice(0, 2);
  return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : "") + classes.map((name) => `.${name}`).join("");
};

const attrsOf = (el: Element): [string, string][] =>
  [...el.attributes]
    .filter((attr) => !attr.name.startsWith("data-astro-cid"))
    .slice(0, 7)
    .map((attr) => [attr.name, clip(attr.value, 70)]);

/** Elements whose text is a fair name for them. A header's text is half the page. */
const NAMED_BY_TEXT = /^(A|BUTTON|H1|H2|H3|P|LI|SPAN)$/;

const nameOf = (el: Element) => {
  const text = NAMED_BY_TEXT.test(el.tagName) || !el.children.length ? el.textContent : "";
  const name =
    el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("title") || text?.replace(/\s+/g, " ").trim();
  return clip(name || labelOf(el), 40);
};

const childrenOf = (el: Element) => {
  const kids = [...el.children].filter((kid) => kid.tagName !== "SCRIPT" && kid.tagName !== "STYLE");
  if (!kids.length) {
    const text = el.textContent?.replace(/\s+/g, " ").trim();
    return text ? [`"${clip(text, 60)}"`] : [];
  }
  const lines = kids.slice(0, 4).map(labelOf);
  if (kids.length > 4) lines.push(`…and ${kids.length - 4} more`);
  return lines;
};

const crumbsOf = (el: Element) => {
  const crumbs: string[] = [];
  for (let up = el.parentElement; up && up !== document.body && crumbs.length < 4; up = up.parentElement) {
    crumbs.unshift(labelOf(up));
  }
  return crumbs;
};

/** The page's own CSS rules that apply to the element, most recent first. */
const stylesOf = (el: Element): Inspected["styles"] => {
  const found: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        try {
          if (el.matches(rule.selectorText)) found.push(rule);
        } catch {}
      } else if (rule instanceof CSSMediaRule) {
        if (matchMedia(rule.conditionText).matches) walk(rule.cssRules);
      } else if (rule instanceof CSSSupportsRule || (window.CSSLayerBlockRule && rule instanceof CSSLayerBlockRule)) {
        walk((rule as CSSGroupingRule).cssRules);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules);
    } catch {
      // Stylesheets from other sites can't be read. There aren't any here, but just in case.
    }
  }
  return found
    .map((rule) => {
      // Of a list like "a, button", show only the parts that match.
      const selector = rule.selectorText
        .split(/,(?![^(]*\))/)
        .map((part) => part.trim())
        .filter((part) => {
          try {
            return el.matches(part);
          } catch {
            return false;
          }
        })
        .map((part) => part.replace(SCOPE, ""))
        .join(", ");
      const decls = rule.style.cssText
        .split(/;(?![^(]*\))/)
        .map((decl) => decl.trim())
        .filter(Boolean)
        .map((decl): [string, string] => {
          const colon = decl.indexOf(":");
          return [decl.slice(0, colon).trim(), clip(decl.slice(colon + 1).trim(), 48)];
        });
      return { selector, decls: decls.slice(0, 6), more: Math.max(0, decls.length - 6) };
    })
    .filter((rule) => rule.selector && !SKIP_SELECTOR.test(rule.selector) && rule.decls.length)
    .reverse()
    .slice(0, 3);
};

const noteFor = (el: Element) => {
  for (const { selector, note } of inspectorNotes) {
    try {
      if (el.closest(selector)) return note;
    } catch {}
  }
  return null;
};

/** What the phone's sliders have done to each element, so coming back to one shows its values. */
const fiddled = new WeakMap<Element, { rotate: number; scale: number }>();

const inspect = (el: Element): Inspected => {
  const rect = el.getBoundingClientRect();
  const { rotate, scale } = fiddled.get(el) ?? { rotate: 0, scale: 1 };
  return {
    name: nameOf(el),
    label: labelOf(el),
    size: `${Math.round(rect.width)} × ${Math.round(rect.height)}`,
    crumbs: crumbsOf(el),
    tag: el.tagName.toLowerCase(),
    attrs: attrsOf(el),
    children: childrenOf(el),
    styles: stylesOf(el),
    note: noteFor(el),
    rotate,
    scale,
  };
};

/** Find what's under a point, ignoring our own overlay, snapped to something whole. */
const targetAt = (x: number, y: number) => {
  let el = document.elementFromPoint(x, y);
  if (!el || el === document.documentElement || el === document.body) return null;
  // Inside an SVG, the drawing is the interesting bit, not one path of it.
  const svg = el.closest("svg");
  if (svg?.parentElement) el = svg.parentElement;
  return el.closest(SNAP) ?? el;
};

export const startInspector = (send: (message: DesktopMessage) => void) => {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  const overlay = document.createElement("div");
  overlay.className = "inspector";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `<div class="inspector-box"></div><div class="inspector-tag"><b></b><span></span></div><div class="inspector-aim"></div>`;
  document.body.append(overlay);
  const box = overlay.querySelector<HTMLElement>(".inspector-box")!;
  const tag = overlay.querySelector<HTMLElement>(".inspector-tag")!;
  const aim = overlay.querySelector<HTMLElement>(".inspector-aim")!;

  let angles = { yaw: 0, pitch: 0 };
  let nudge = { x: 0, y: 0 };
  let point = { x: innerWidth / 2, y: innerHeight / 2 };
  let target: Element | null = null;
  let held = false;
  // Nothing is picked until the phone has actually moved, so its instructions get a look in.
  let moved = false;
  let lastAttrs = "";
  let lastLive = 0;
  let frame = 0;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (!held) {
      const perDeg = innerWidth / SWEEP_DEG;
      // Ease towards where the phone points, which smooths out a shaky hand.
      const x = Math.max(0, Math.min(innerWidth - 1, innerWidth / 2 + angles.yaw * perDeg + nudge.x));
      const y = Math.max(0, Math.min(innerHeight - 1, innerHeight / 2 - angles.pitch * perDeg + nudge.y));
      point = { x: point.x + (x - point.x) * 0.35, y: point.y + (y - point.y) * 0.35 };
      aim.style.translate = `${point.x}px ${point.y}px`;
      const next = moved ? targetAt(point.x, point.y) : null;
      if (next !== target) {
        target = next;
        lastAttrs = target ? JSON.stringify(attrsOf(target)) : "";
        send({ t: "el", el: target ? inspect(target) : null });
      }
    }
    overlay.classList.toggle("is-held", held);
    if (!target || !target.isConnected) {
      box.hidden = tag.hidden = true;
      return;
    }
    const rect = target.getBoundingClientRect();
    box.hidden = tag.hidden = false;
    box.style.translate = `${rect.left}px ${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
    tag.querySelector("b")!.textContent = labelOf(target);
    tag.querySelector("span")!.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
    const above = rect.top > 40;
    tag.style.translate = `${Math.max(4, Math.min(innerWidth - tag.offsetWidth - 4, rect.left))}px ${above ? rect.top - tag.offsetHeight - 8 : rect.bottom + 8}px`;
    // Keep the phone's copy of the attributes in step: a sticker's translate changes as it flies.
    if (now - lastLive > LIVE_MS) {
      lastLive = now;
      const attrs = attrsOf(target);
      const text = JSON.stringify(attrs);
      if (text !== lastAttrs) {
        lastAttrs = text;
        send({ t: "live", attrs });
      }
    }
  };
  frame = requestAnimationFrame(draw);

  const handle = (message: PhoneMessage) => {
    if (message.t === "aim") {
      angles = { yaw: Number(message.yaw) || 0, pitch: Number(message.pitch) || 0 };
      moved ||= Math.abs(angles.yaw) + Math.abs(angles.pitch) > 1.5;
    } else if (message.t === "nudge") {
      nudge = {
        x: Math.max(-innerWidth, Math.min(innerWidth, nudge.x + (Number(message.dx) || 0) * NUDGE_GAIN)),
        y: Math.max(-innerHeight, Math.min(innerHeight, nudge.y + (Number(message.dy) || 0) * NUDGE_GAIN)),
      };
      moved = true;
    } else if (message.t === "centre") {
      angles = { yaw: 0, pitch: 0 };
      nudge = { x: 0, y: 0 };
    } else if (message.t === "hold") {
      held = Boolean(message.on);
    } else if (message.t === "set" && target instanceof HTMLElement) {
      // Only in this browser, and only until the page is reloaded. This is the one place
      // that uses transform: it adds to an element's own rotate and translate instead of
      // replacing them, so a fiddled sticker can still be thrown about.
      const now = fiddled.get(target) ?? { rotate: 0, scale: 1 };
      const rotate = Number.isFinite(message.rotate) ? Math.max(-180, Math.min(180, message.rotate!)) : now.rotate;
      const scale = Number.isFinite(message.scale) ? Math.max(0.25, Math.min(3, message.scale!)) : now.scale;
      fiddled.set(target, { rotate, scale });
      target.style.transform = rotate || scale !== 1 ? `rotate(${rotate}deg) scale(${scale})` : "";
    }
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    overlay.remove();
    style.remove();
  };

  return { handle, stop };
};

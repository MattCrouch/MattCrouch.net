/**
 * The phone's end of the phone inspector (/remote#<code>). After a tap (which iOS
 * needs before it shares motion sensors), it connects to the computer that showed the
 * code, sends it which way the phone is pointing, and shows what's under the crosshair.
 */
import {
  ICE,
  forget,
  gathered,
  isCode,
  post,
  read,
  sleep,
  type DesktopMessage,
  type Inspected,
  type PhoneMessage,
} from "./signal.ts";

/** Aim updates per second. */
const RATE = 30;
/** How long to wait for the computer to answer once the offer is posted. */
const ANSWER_MS = 30_000;
const CONNECT_MS = 15_000;

type State = "start" | "nocode" | "connecting" | "connected" | "ended" | "failed";

const root = document.querySelector<HTMLElement>(".remote")!;
const code = location.hash.slice(1);

const announce = (text: string) => {
  root.querySelector("[data-announce]")!.textContent = text;
};

const setState = (state: State, message?: string) => {
  root.dataset.state = state;
  if (message) announce(message);
};

const fail = (reason: string) => {
  root.querySelector("[data-reason]")!.textContent = reason;
  setState("failed", reason);
};

/**
 * iOS asks for permission, and only from a tap. Some other browsers have the same call
 * but answer "prompt" and send readings anyway, so only a clear no counts as no.
 * Whether readings really arrive is checked once connected.
 */
const askForMotion = async () => {
  if (!("DeviceOrientationEvent" in window)) return false;
  const ask = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<PermissionState> }).requestPermission;
  if (typeof ask !== "function") return true;
  try {
    return (await ask.call(DeviceOrientationEvent)) !== "denied";
  } catch {
    return false;
  }
};

/** Keep the screen awake while inspecting, where the browser allows it. */
let wakeLock: WakeLockSentinel | null = null;
const stayAwake = async () => {
  try {
    wakeLock = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    wakeLock = null;
  }
};

const buzz = (ms: number) => navigator.vibrate?.(ms);

/** A text node, or a span with a class, for building code without innerHTML. */
const bit = (text: string, className?: string) => {
  if (!className) return document.createTextNode(text);
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
};

/** "span.cut" back into something that reads like HTML. */
const childLine = (label: string) => {
  if (label.startsWith('"')) return [bit(label.slice(1, -1))];
  if (label.startsWith("…")) return [bit(label, "mt")];
  const [tag, ...classes] = label.split(".");
  const open = [bit(`<${tag}`, "tg")];
  if (classes.length) open.push(bit(" class="), bit(`"${classes.join(" ")}"`, "vl"));
  return [...open, bit(">", "tg"), bit("…", "mt"), bit(`</${tag}>`, "tg")];
};

const renderHtml = (pre: HTMLElement, el: Inspected, fresh = new Set<string>()) => {
  const nodes: Node[] = [bit(`<${el.tag}`, "tg")];
  el.attrs.forEach(([name, value], i) => {
    nodes.push(bit(i === 0 ? " " : "\n  "), bit(`${name}=`), bit(`"${value}"`, fresh.has(name) ? "vl fresh" : "vl"));
  });
  nodes.push(bit(">", "tg"));
  for (const child of el.children) nodes.push(bit("\n  "), ...childLine(child));
  nodes.push(bit(el.children.length ? "\n" : ""), bit(`</${el.tag}>`, "tg"));
  pre.replaceChildren(...nodes);
};

const renderStyles = (pre: HTMLElement, el: Inspected) => {
  const nodes: Node[] = [];
  el.styles.forEach(({ selector, decls, more }, i) => {
    if (i) nodes.push(bit("\n"));
    nodes.push(bit(selector, "sl"), bit(" {"));
    for (const [prop, value] of decls) nodes.push(bit(`\n  ${prop}: `), bit(value, "vl"), bit(";"));
    if (more) nodes.push(bit(`\n  …${more} more`, "mt"));
    nodes.push(bit("\n}"));
  });
  pre.replaceChildren(...nodes);
};

const inspectFrom = (pc: RTCPeerConnection, aimChannel: RTCDataChannel, events: RTCDataChannel, canAim: boolean) => {
  const send = (channel: RTCDataChannel, message: PhoneMessage) => {
    if (channel.readyState === "open") channel.send(JSON.stringify(message));
  };
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const empty = $("[data-empty]");
  const found = $("[data-found]");
  const noSensor = $("[data-no-sensor]");
  const badge = $("[data-badge]");
  const html = $("[data-html]");
  const holdButton = $("[data-action='hold']");
  const sliders = {
    rotate: $<HTMLInputElement>("[data-set='rotate']"),
    scale: $<HTMLInputElement>("[data-set='scale']"),
  };
  const outputs = { rotate: $("[data-out='rotate']"), scale: $("[data-out='scale']") };
  const showValues = () => {
    outputs.rotate.textContent = `${sliders.rotate.value}°`;
    outputs.scale.textContent = Number(sliders.scale.value).toFixed(2).replace(/\.?0+$/, "");
  };
  noSensor.hidden = canAim;

  // What the computer has told us about. Kept so live updates can redraw the HTML.
  let current: Inspected | null = null;
  let badgeTimer = 0;
  const show = (el: Inspected | null) => {
    current = el;
    empty.hidden = Boolean(el);
    found.hidden = !el;
    if (!el) return;
    $("[data-name]").textContent = el.name;
    $("[data-crumbs]").textContent = [...el.crumbs, el.label].join(" › ");
    renderHtml(html, el);
    renderStyles($("[data-styles]"), el);
    $("[data-styles-card]").hidden = !el.styles.length;
    const note = $("[data-note]");
    note.hidden = !el.note;
    note.textContent = el.note ?? "";
    sliders.rotate.value = String(Math.round(el.rotate));
    sliders.scale.value = String(el.scale);
    showValues();
    announce(`Inspecting ${el.name}`);
  };
  const update = (attrs: [string, string][]) => {
    if (!current) return;
    const before = new Map(current.attrs);
    const fresh = new Set(attrs.filter(([name, value]) => before.get(name) !== value).map(([name]) => name));
    current = { ...current, attrs };
    renderHtml(html, current, fresh);
    badge.classList.add("is-live");
    clearTimeout(badgeTimer);
    badgeTimer = window.setTimeout(() => badge.classList.remove("is-live"), 400);
  };

  // Aim: how far the phone has turned since it was centred. Turning right lowers alpha
  // (it counts anticlockwise); raising the top of the phone raises beta.
  let reading: { alpha: number; beta: number } | null = null;
  let zero: { alpha: number; beta: number } | null = null;
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.alpha === null || event.beta === null) return;
    reading = { alpha: event.alpha, beta: event.beta };
    zero ??= reading;
  };
  if (canAim) addEventListener("deviceorientation", onOrientation);
  // Laptops and some browsers have the event but no sensor behind it.
  const sensorCheck = setTimeout(() => (noSensor.hidden = reading !== null), 2000);

  const wrap = (degrees: number) => ((degrees + 540) % 360) - 180;
  let last = "";
  const tick = setInterval(() => {
    if (!reading || !zero) return;
    const yaw = Math.round(wrap(zero.alpha - reading.alpha) * 10) / 10;
    const pitch = Math.round((reading.beta - zero.beta) * 10) / 10;
    const text = `${yaw},${pitch}`;
    // Only send changes, plus the odd repeat in case one went missing (this channel doesn't retry).
    if (text === last && Math.random() > 0.1) return;
    last = text;
    send(aimChannel, { t: "aim", yaw, pitch });
  }, 1000 / RATE);

  // The trackpad: drag to nudge the crosshair, for fine control or phones without a gyroscope.
  const pad = $("[data-pad]");
  let drag: { id: number; x: number; y: number } | null = null;
  pad.addEventListener("pointerdown", (event) => {
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    try {
      pad.setPointerCapture(event.pointerId);
    } catch {
      // The pointer may already have gone.
    }
    pad.classList.add("is-pressed");
  });
  pad.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    send(events, { t: "nudge", dx: event.clientX - drag.x, dy: event.clientY - drag.y });
    drag = { ...drag, x: event.clientX, y: event.clientY };
  });
  const lift = () => {
    drag = null;
    pad.classList.remove("is-pressed");
  };
  pad.addEventListener("pointerup", lift);
  pad.addEventListener("pointercancel", lift);

  // Sliders: send at most once a frame while dragging.
  let pending = 0;
  for (const input of Object.values(sliders)) {
    input.addEventListener("input", () => {
      showValues();
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() =>
        send(events, { t: "set", rotate: Number(sliders.rotate.value), scale: Number(sliders.scale.value) }),
      );
    });
  }

  const stop = (state: State, message: string) => {
    clearInterval(tick);
    clearTimeout(sensorCheck);
    removeEventListener("deviceorientation", onOrientation);
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    pc.close();
    setState(state, message);
  };

  root.addEventListener("click", (event) => {
    const action = (event.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "centre") {
      zero = reading;
      send(events, { t: "centre" });
      buzz(8);
    } else if (action === "hold") {
      const on = holdButton.getAttribute("aria-pressed") !== "true";
      holdButton.setAttribute("aria-pressed", String(on));
      holdButton.textContent = on ? "Holding" : "Hold it";
      send(events, { t: "hold", on });
      buzz(8);
    } else if (action === "disconnect") {
      send(events, { t: "bye" });
      // Give the goodbye a moment to leave before closing.
      setTimeout(() => stop("ended", "Disconnected"), 150);
    }
  });
  events.addEventListener("message", (event) => {
    let message: DesktopMessage;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.t === "el") show(message.el);
    else if (message.t === "live") update(message.attrs);
    else if (message.t === "bye") stop("ended", "Your computer disconnected");
  });
  events.addEventListener("close", () => root.dataset.state === "connected" && stop("ended", "Disconnected"));
  pc.addEventListener("connectionstatechange", () => {
    if (pc.connectionState === "failed" && root.dataset.state === "connected") stop("ended", "Lost the connection");
  });
  addEventListener("pagehide", () => send(events, { t: "bye" }));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && root.dataset.state === "connected") stayAwake();
  });

  stayAwake();
  setState("connected", "Connected. Point your phone at your computer.");
};

const connect = async (canAim: boolean) => {
  setState("connecting", "Connecting");
  const pc = new RTCPeerConnection(ICE);
  // Aim goes on a channel that never waits for a lost update: a newer one is on its way.
  const aimChannel = pc.createDataChannel("aim", { ordered: false, maxRetransmits: 0 });
  const events = pc.createDataChannel("events");
  const opened = new Promise<boolean>((resolve) => {
    events.addEventListener("open", () => resolve(true), { once: true });
    setTimeout(() => resolve(false), CONNECT_MS);
  });

  try {
    await pc.setLocalDescription(await pc.createOffer());
    await post(code, "offer", await gathered(pc));
  } catch (error) {
    pc.close();
    const status = (error as Error).message;
    if (status === "409") return fail("That code's already been used. Scan a fresh one on your computer.");
    if (status === "429") return fail("That's a lot of goes. Have a breather and try again in a few minutes.");
    return fail("Couldn't reach the website. Check your connection and scan the code again.");
  }

  let answer: string | null = null;
  const until = Date.now() + ANSWER_MS;
  while (!answer && Date.now() < until) {
    await sleep(1000);
    try {
      answer = (await read(code)).answer;
    } catch {}
  }
  if (!answer) {
    pc.close();
    forget(code);
    return fail("Your computer didn't answer. Make sure the homepage is still open, then scan a new code.");
  }

  try {
    await pc.setRemoteDescription({ type: "answer", sdp: answer });
  } catch {
    pc.close();
    return fail("Couldn't connect to your computer. Scan a new code to try again.");
  }
  // Both sides have what they need, so the code can go.
  forget(code);
  // Out of the address bar too, so a reload doesn't try a used code.
  history.replaceState(null, "", location.pathname);

  if (!(await opened)) {
    pc.close();
    return fail("Couldn't connect directly to your computer. Putting both on the same Wi-Fi often helps.");
  }
  inspectFrom(pc, aimChannel, events, canAim);
};

if (!isCode(code) || !("RTCPeerConnection" in window)) {
  setState("nocode");
} else {
  root.querySelector("[data-action='start']")!.addEventListener("click", async () => {
    // Ask straight away, while it still counts as part of the tap.
    const canAim = await askForMotion();
    connect(canAim);
  });
}

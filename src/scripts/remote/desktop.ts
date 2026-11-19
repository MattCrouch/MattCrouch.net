/**
 * The computer's end of the phone inspector. Loaded on idle by Hero.astro, and only
 * on desktop-type screens. Shows a QR code for a fresh pairing code, waits for a
 * phone to scan it, then loads the inspector (inspector.ts) and hands it the phone.
 *
 * If pairing isn't available (no Redis, or the API is down), it does nothing and
 * the invite stays hidden.
 */
import { generate } from "lean-qr/nano";
import { CODE_LIFE_MS, ICE, gathered, newCode, post, read, sleep, type DesktopMessage, type PhoneMessage } from "./signal.ts";

/** How often to check whether a phone has scanned the code. */
const POLL_MS = 2000;
/** How long to wait for the direct connection once the phone has answered. */
const CONNECT_MS = 20_000;

type State = "waiting" | "connecting" | "connected" | "stale" | "ended" | "failed";

const root = document.querySelector<HTMLElement>("[data-remote]");

/** Each new code bumps this, so an older session's loops know to stop. */
let generation = 0;
let inView = true;
let hangUp: (() => void) | null = null;
/** Sends to the connected phone, once there is one. */
let send: (message: DesktopMessage) => void = () => {};

const setState = (state: State) => {
  const hadFocus = root!.contains(document.activeElement);
  root!.dataset.state = state;
  // A button that was just pressed may have gone with the old state: keep focus in the invite.
  if (hadFocus) root!.querySelector<HTMLElement>(`[data-show~="${state}"] button`)?.focus();
};

/** The QR code as an SVG: one path, a square per dark module, sized by the CSS. */
const drawQr = (text: string) => {
  const qr = generate(text);
  let d = "";
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) if (qr.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  }
  root!.querySelector("[data-qr]")!.innerHTML =
    `<svg viewBox="0 0 ${qr.size} ${qr.size}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
};

/** Wait for a phone's offer, checking only while the invite can actually be seen. */
const waitForOffer = async (code: string, mine: number) => {
  const until = Date.now() + CODE_LIFE_MS;
  while (Date.now() < until) {
    await sleep(POLL_MS);
    if (mine !== generation) return null;
    if (document.hidden || !inView || !root!.offsetParent) continue;
    try {
      const { offer } = await read(code);
      if (offer) return offer;
    } catch (error) {
      // Pairing has gone away (e.g. Redis is down): stop asking.
      if ((error as Error).message === "503") return null;
    }
  }
  return null;
};

const connect = async (code: string, offer: string, mine: number) => {
  setState("connecting");
  const pc = new RTCPeerConnection(ICE);
  let live = false;
  let timer = 0;
  let inspector: { handle: (message: PhoneMessage) => void; stop: () => void } | null = null;

  const end = (state: State) => {
    if (hangUp !== finish) return;
    hangUp = null;
    send = () => {};
    clearTimeout(timer);
    inspector?.stop();
    inspector = null;
    pc.close();
    if (mine === generation) setState(state);
  };
  const finish = () => end(live ? "ended" : "failed");
  hangUp = finish;

  const handle = (event: MessageEvent) => {
    let message: PhoneMessage;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.t === "bye") finish();
    else inspector?.handle(message);
  };

  pc.addEventListener("datachannel", ({ channel }) => {
    channel.addEventListener("message", handle);
    if (channel.label !== "events") return;
    // The reliable channel decides whether we're connected: it carries the goodbye too.
    channel.addEventListener("open", async () => {
      live = true;
      clearTimeout(timer);
      setState("connected");
      const { startInspector } = await import("./inspector.ts");
      // They may have disconnected while it loaded.
      if (hangUp === finish) inspector = startInspector((message) => send(message));
    });
    channel.addEventListener("close", finish);
    send = (message) => channel.readyState === "open" && channel.send(JSON.stringify(message));
  });
  pc.addEventListener("connectionstatechange", () => {
    if (pc.connectionState === "failed" || pc.connectionState === "closed") finish();
  });

  try {
    await pc.setRemoteDescription({ type: "offer", sdp: offer });
    await pc.setLocalDescription(await pc.createAnswer());
    await post(code, "answer", await gathered(pc));
    timer = window.setTimeout(finish, CONNECT_MS);
  } catch {
    finish();
  }
};

const start = async () => {
  const mine = ++generation;
  const code = newCode();
  // One check before showing anything: no point offering a code nobody can use.
  try {
    await read(code);
  } catch {
    root!.hidden = true;
    return;
  }
  if (mine !== generation) return;
  drawQr(new URL(`/remote#${code}`, location.origin).href);
  setState("waiting");
  root!.hidden = false;
  const offer = await waitForOffer(code, mine);
  if (mine !== generation) return;
  if (!offer) return setState("stale");
  await connect(code, offer, mine);
};

if (root && "RTCPeerConnection" in window) {
  new IntersectionObserver(([entry]) => (inView = entry.isIntersecting)).observe(root);

  // "Disconnect" while connected, "New code" once one has run out or a session has finished.
  root.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "disconnect") {
      send({ t: "bye" });
      hangUp?.();
    } else if (button.dataset.action === "again") {
      hangUp?.();
      start();
    }
  });

  start();
}

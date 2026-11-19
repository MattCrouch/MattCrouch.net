/**
 * The phone's end of the phone remote (/remote#<code>). After a tap (which iOS needs
 * before it shares motion sensors), it connects to the computer that showed the code
 * and sends it tilt, swipes and taps.
 */
import { ICE, forget, gathered, isCode, post, read, sleep, type RemoteMessage } from "./signal.ts";

/** Tilting this far from where the phone started counts as all the way. */
const FULL_TILT_DEG = 30;
/** Small wobbles of the hand don't roll anything. */
const DEAD_ZONE_DEG = 3;
/** Tilt updates per second. */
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
 * Whether readings really arrive is checked once playing.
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

/** Keep the screen awake while playing, where the browser allows it. */
let wakeLock: WakeLockSentinel | null = null;
const stayAwake = async () => {
  try {
    wakeLock = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    wakeLock = null;
  }
};

const buzz = (ms: number) => navigator.vibrate?.(ms);

const play = (pc: RTCPeerConnection, tiltChannel: RTCDataChannel, events: RTCDataChannel, canTilt: boolean) => {
  const send = (channel: RTCDataChannel, message: RemoteMessage) => {
    if (channel.readyState === "open") channel.send(JSON.stringify(message));
  };
  const pad = root.querySelector<HTMLElement>("[data-pad]")!;
  const bubble = root.querySelector<HTMLElement>("[data-bubble]")!;
  const noTilt = root.querySelector<HTMLElement>("[data-no-tilt]")!;
  noTilt.hidden = canTilt;

  // Tilt: measured from however the phone was held when the game started, so it works
  // sitting up or lying down. "Level it" sets a new starting point.
  let reading: { beta: number; gamma: number } | null = null;
  let zero: { beta: number; gamma: number } | null = null;
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return;
    reading = { beta: event.beta, gamma: event.gamma };
    zero ??= reading;
  };
  if (canTilt) addEventListener("deviceorientation", onOrientation);
  // Laptops and some browsers have the event but no sensor behind it.
  const sensorCheck = setTimeout(() => (noTilt.hidden = reading !== null), 2000);

  const axis = (degrees: number) => {
    const size = Math.abs(degrees);
    if (size < DEAD_ZONE_DEG) return 0;
    return (Math.sign(degrees) * Math.min(1, (size - DEAD_ZONE_DEG) / (FULL_TILT_DEG - DEAD_ZONE_DEG))) || 0;
  };
  let last = "";
  const tick = setInterval(() => {
    if (!reading || !zero) return;
    // Raising the top of the phone rolls things down; dipping the right side rolls them right.
    let x = axis(reading.gamma - zero.gamma);
    let y = axis(reading.beta - zero.beta);
    // Turned sideways, the phone's axes are turned too.
    const turn = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
    [x, y] = [x * Math.cos(turn) + y * Math.sin(turn), -x * Math.sin(turn) + y * Math.cos(turn)];
    const message = { t: "tilt", x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 } as const;
    bubble.style.translate = `${message.x * 30}px ${message.y * 30}px`;
    // Only send changes, plus the odd repeat in case one went missing (this channel doesn't retry).
    const text = JSON.stringify(message);
    if (text === last && Math.random() > 0.1) return;
    last = text;
    send(tiltChannel, message);
  }, 1000 / RATE);

  // Tap to hop, swipe to fling.
  let press: { id: number; x: number; y: number; t: number } | null = null;
  pad.addEventListener("pointerdown", (event) => {
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now() };
    pad.classList.add("is-pressed");
  });
  const release = (event: PointerEvent) => {
    pad.classList.remove("is-pressed");
    if (!press || press.id !== event.pointerId) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    const distance = Math.hypot(dx, dy);
    const ms = Math.max(1, performance.now() - press.t);
    press = null;
    if (event.type === "pointercancel") return;
    if (distance < 14) {
      send(events, { t: "hop" });
      buzz(12);
      return;
    }
    // A quick flick goes further than a slow drag (px per ms; about 2 is a hard flick).
    const strength = Math.min(1, distance / ms / 2);
    if (strength < 0.1) return;
    send(events, { t: "fling", x: (dx / distance) * strength, y: (dy / distance) * strength });
    buzz(20);
  };
  pad.addEventListener("pointerup", release);
  pad.addEventListener("pointercancel", release);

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
    if (action === "level") {
      zero = reading;
      buzz(8);
    } else if (action === "disconnect") {
      send(events, { t: "bye" });
      // Give the goodbye a moment to leave before closing.
      setTimeout(() => stop("ended", "Disconnected"), 150);
    }
  });
  events.addEventListener("message", (event) => {
    try {
      if ((JSON.parse(event.data) as RemoteMessage).t === "bye") stop("ended", "Your computer disconnected");
    } catch {}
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
  setState("connected", "Connected");
};

const connect = async (canTilt: boolean) => {
  setState("connecting", "Connecting");
  const pc = new RTCPeerConnection(ICE);
  // Tilt goes on a channel that never waits for a lost update: a newer one is on its way.
  const tiltChannel = pc.createDataChannel("tilt", { ordered: false, maxRetransmits: 0 });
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
  play(pc, tiltChannel, events, canTilt);
};

if (!isCode(code) || !("RTCPeerConnection" in window)) {
  setState("nocode");
} else {
  root.querySelector("[data-action='start']")!.addEventListener("click", async () => {
    // Ask straight away, while it still counts as part of the tap.
    const canTilt = await askForMotion();
    connect(canTilt);
  });
}

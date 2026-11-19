/**
 * The handshake shared by both ends of the phone inspector. The phone makes a WebRTC
 * offer, the computer answers, and /api/pair/<code> passes the two between them.
 * After that, everything goes over a data channel straight between the devices.
 */

/** Public STUN servers, so each device can find its own public address. No media or
    data goes through them. Without TURN, some networks (strict office firewalls, some
    mobile networks) can't connect directly; being on the same Wi-Fi usually helps. */
export const ICE: RTCConfiguration = {
  iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }],
};

/** How long a code lasts: matches the TTL in src/pages/api/pair/[code].ts. */
export const CODE_LIFE_MS = 5 * 60 * 1000;

/** What the phone sends. Aim is how far the phone has turned since it was centred, in degrees. */
export type PhoneMessage =
  | { t: "aim"; yaw: number; pitch: number }
  | { t: "nudge"; dx: number; dy: number }
  | { t: "centre" }
  | { t: "hold"; on: boolean }
  | { t: "set"; rotate?: number; scale?: number }
  | { t: "bye" };

/** What the computer sends back about the element under the crosshair. */
export type Inspected = {
  /** What a person would call it: its label, alt text or text. */
  name: string;
  /** Tag and classes, as devtools shows them: li.sticker */
  label: string;
  size: string;
  crumbs: string[];
  tag: string;
  attrs: [string, string][];
  /** One line per child: its label, or its text in quotes. */
  children: string[];
  styles: { selector: string; decls: [string, string][]; more: number }[];
  note: string | null;
  rotate: number;
  scale: number;
};

export type DesktopMessage =
  | { t: "el"; el: Inspected | null }
  /** The same element, with attributes that have changed (a sticker being thrown, say). */
  | { t: "live"; attrs: [string, string][] }
  | { t: "bye" };

export type Pairing = { offer: string | null; answer: string | null };

/** A fresh random code: 96 bits, so it can't be guessed while it's live. */
export const newCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_");
};

export const isCode = (code: string) => /^[A-Za-z0-9_-]{16,32}$/.test(code);

const url = (code: string) => `/api/pair/${encodeURIComponent(code)}`;

/** Read the code's handshake so far. Throws with the status if pairing isn't available. */
export const read = async (code: string): Promise<Pairing> => {
  const response = await fetch(url(code), { cache: "no-store" });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
};

export const post = async (code: string, role: "offer" | "answer", sdp: string) => {
  const response = await fetch(url(code), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, sdp }),
  });
  if (!response.ok) throw new Error(String(response.status));
};

export const forget = (code: string) => fetch(url(code), { method: "DELETE", keepalive: true }).catch(() => {});

/**
 * Wait for ICE gathering to finish (or give up after a moment and use what's there),
 * so the whole offer or answer goes in one post rather than trickling candidates.
 */
export const gathered = (pc: RTCPeerConnection, timeout = 2500) =>
  new Promise<string>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve(pc.localDescription!.sdp);
    };
    const check = () => pc.iceGatheringState === "complete" && done();
    const timer = setTimeout(done, timeout);
    pc.addEventListener("icegatheringstatechange", check);
    check();
  });

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

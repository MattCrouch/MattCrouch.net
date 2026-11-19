import type { APIContext, APIRoute } from "astro";
import { redis } from "#lib/live/redis.ts";

// Pairing for the phone inspector (src/scripts/remote). Vercel functions can't hold a
// WebSocket, so this only passes the WebRTC handshake between the two devices; once
// they're connected, motion goes straight from the phone to the computer.
//
// The computer makes up a random code and shows it in a QR code. The phone posts its
// offer under that code, the computer polls until it sees it and posts an answer,
// the phone polls for that, and then deletes the lot. Nothing here identifies anyone:
// the code is random, and everything under it expires after a few minutes.
export const prerender = false;

const TTL_SECONDS = 5 * 60;
/** Handshakes a single address can post per window, which is plenty for a few goes. */
const POST_LIMIT = 30;
const POST_WINDOW_SECONDS = 10 * 60;
/** A whole offer or answer, ICE candidates included, is a few kilobytes. */
const MAX_SDP = 12_000;
const CODE = /^[A-Za-z0-9_-]{16,32}$/;

type Pairing = { offer?: string; answer?: string };

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const respond = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers });

const hash = async (text: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Buffer.from(digest).toString("base64url");
};

// Astro throws if the adapter can't tell; Vercel always sets x-real-ip.
const address = (context: APIContext) => {
  try {
    return context.clientAddress;
  } catch {
    return context.request.headers.get("x-real-ip") ?? "unknown";
  }
};

const keyFor = (context: APIContext) => {
  const code = context.params.code ?? "";
  return CODE.test(code) ? `pair:${code}` : null;
};

/** Read what's been posted so far. 503 means pairing isn't set up, so the QR code stays hidden. */
export const GET: APIRoute = async (context) => {
  const key = keyFor(context);
  if (!key) return respond({ error: "bad code" }, 400);
  const store = redis();
  if (!store) return respond({ error: "unavailable" }, 503);
  try {
    const pairing = (await store.hgetall<Pairing>(key)) ?? {};
    return respond({ offer: pairing.offer ?? null, answer: pairing.answer ?? null });
  } catch {
    return respond({ error: "unavailable" }, 503);
  }
};

/** Post the phone's offer, or the computer's answer to it. Each can only be posted once. */
export const POST: APIRoute = async (context) => {
  const key = keyFor(context);
  if (!key) return respond({ error: "bad code" }, 400);
  const store = redis();
  if (!store) return respond({ error: "unavailable" }, 503);

  let body: { role?: unknown; sdp?: unknown };
  try {
    body = await context.request.json();
  } catch {
    return respond({ error: "bad body" }, 400);
  }
  const { role, sdp } = body;
  if ((role !== "offer" && role !== "answer") || typeof sdp !== "string" || sdp.length > MAX_SDP || !sdp.startsWith("v=0")) {
    return respond({ error: "bad body" }, 400);
  }

  try {
    // Addresses are stored hashed, and only for the length of the window.
    const limit = `pair:rate:${await hash(address(context))}`;
    const posts = await store.incr(limit);
    if (posts === 1) await store.expire(limit, POST_WINDOW_SECONDS);
    if (posts > POST_LIMIT) return respond({ error: "slow down" }, 429);

    // An answer only makes sense once there's an offer to answer.
    if (role === "answer" && !(await store.hexists(key, "offer"))) return respond({ error: "gone" }, 410);
    // First come, first served: a second phone scanning the same code can't take over.
    const [set] = await store.pipeline().hsetnx(key, role, sdp).expire(key, TTL_SECONDS).exec<[number, number]>();
    if (!set) return respond({ error: "taken" }, 409);
    return respond({ ok: true });
  } catch {
    return respond({ error: "unavailable" }, 503);
  }
};

/** The phone tidies up once it has the answer. */
export const DELETE: APIRoute = async (context) => {
  const key = keyFor(context);
  if (!key) return respond({ error: "bad code" }, 400);
  const store = redis();
  if (!store) return respond({ error: "unavailable" }, 503);
  try {
    await store.del(key);
    return respond({ ok: true });
  } catch {
    return respond({ error: "unavailable" }, 503);
  }
};

import type { APIContext, APIRoute } from "astro";
import { redis } from "#lib/live/redis.ts";

// The homepage hit counter: POST counts a visit, GET just reads the total.
// Never cached, so every visit gets its own number.
export const prerender = false;

const KEY = "site:hits";
// One counted visit per address per window. The page already counts once per browser session;
// this stops a script looping POSTs to wind the number up. People sharing an address (an office,
// some mobile networks) arriving within the same window count as one visit.
const WINDOW_SECONDS = 15 * 60;
const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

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

const respond = (count: number | null) => new Response(JSON.stringify({ count }), { headers });

export const GET: APIRoute = async () => {
  const store = redis();
  if (!store) {
    return respond(null);
  }
  try {
    return respond(Number((await store.get<number>(KEY)) ?? 0));
  } catch {
    return respond(null);
  }
};

export const POST: APIRoute = async (context) => {
  // Local development shares the real counter, so it only reads it.
  if (import.meta.env.DEV) {
    return GET(context);
  }
  const store = redis();
  if (!store) {
    return respond(null);
  }
  try {
    // Addresses are stored hashed, and only for the length of the window.
    const seen = `site:hits:seen:${await hash(address(context))}`;
    const first = await store.set(seen, 1, { nx: true, ex: WINDOW_SECONDS });
    if (!first) {
      return GET(context);
    }
    return respond(await store.incr(KEY));
  } catch {
    return respond(null);
  }
};

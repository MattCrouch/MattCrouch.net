import type { APIRoute } from "astro";
import { redis } from "#lib/live/redis.ts";

// The homepage hit counter: POST counts a visit, GET just reads the total.
// Never cached, so every visit gets its own number.
export const prerender = false;

const KEY = "site:hits";
const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

const respond = (count: number | null) => new Response(JSON.stringify({ count }), { headers });

export const GET: APIRoute = async () => {
  const store = redis();
  if (!store) return respond(null);
  try {
    return respond(Number((await store.get<number>(KEY)) ?? 0));
  } catch {
    return respond(null);
  }
};

export const POST: APIRoute = async (context) => {
  // Local development shares the real counter, so it only reads it.
  if (import.meta.env.DEV) return GET(context);
  const store = redis();
  if (!store) return respond(null);
  try {
    return respond(await store.incr(KEY));
  } catch {
    return respond(null);
  }
};

// One-off: copy the Strava OAuth tokens from the old Supabase "API tokens" table
// into Upstash Redis, which the new site uses instead.
//
// 1. Add Upstash Redis to the Vercel project (Vercel Marketplace), then `vercel env pull .env.local`
//    so UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are available locally.
// 2. node --env-file=.env.local scripts/seed-strava-token.mjs
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (still in .env.local from the old site).

import { Redis } from "@upstash/redis";

const { NEXT_PUBLIC_SUPABASE_URL: supabaseUrl, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

if (!supabaseUrl || !serviceKey || !url || !token) {
  console.error("Missing env vars. Need NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN.");
  process.exit(1);
}

const response = await fetch(
  `${supabaseUrl}/rest/v1/${encodeURIComponent("API tokens")}?api_name=eq.strava&select=token_name,token,expires_at`,
  { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
);
if (!response.ok) {
  console.error(`Supabase request failed: ${response.status} ${await response.text()}`);
  process.exit(1);
}

const rows = await response.json();
const refresh = rows.find((row) => row.token_name === "refresh_token")?.token;
const access = rows.find((row) => row.token_name === "access_token");
if (!refresh) {
  console.error("No Strava refresh token found in Supabase.");
  process.exit(1);
}

const redis = new Redis({ url, token });
await redis.mset({
  "strava:refresh_token": refresh,
  ...(access && {
    "strava:access_token": access.token,
    "strava:expires_at": Math.floor(new Date(access.expires_at).getTime() / 1000),
  }),
});
console.log("Seeded Strava tokens into Upstash. The site will refresh them from here on.");

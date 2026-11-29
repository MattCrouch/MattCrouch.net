// One-off: sign in to Spotify and save a refresh token to Redis for the music tile.
// Run it again if the tile stops working because the token was revoked.
//
// 1. Create an app at https://developer.spotify.com/dashboard, with the Web API ticked and this
//    redirect URI: http://127.0.0.1:8888/callback
// 2. Put its client ID and secret in .env.local (and on Vercel) as SPOTIFY_CLIENT_ID and
//    SPOTIFY_CLIENT_SECRET. The Redis variables need to be there too.
// 3. node --env-file=.env.local scripts/spotify-sign-in.mjs, then open the link it prints.

import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";

const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

if (!clientId || !clientSecret || !url || !token) {
  console.error("Missing env vars. Need SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and the Upstash Redis URL and token.");
  process.exit(1);
}

const PORT = 8888;
const redirectUri = `http://127.0.0.1:${PORT}/callback`;
const state = randomBytes(16).toString("hex");

const authorise = new URL("https://accounts.spotify.com/authorize");
authorise.search = new URLSearchParams({
  client_id: clientId,
  response_type: "code",
  redirect_uri: redirectUri,
  scope: "user-read-currently-playing user-read-recently-played",
  state,
}).toString();

const server = createServer(async (req, res) => {
  const params = new URL(req.url, redirectUri).searchParams;
  if (!req.url.startsWith("/callback")) {
    return res.writeHead(404).end();
  }

  const fail = (message) => {
    res.writeHead(400, { "Content-Type": "text/plain" }).end(message);
    console.error(message);
    server.close();
    process.exitCode = 1;
  };
  if (params.get("state") !== state) {
    return fail("State didn't match, so the sign-in was ignored. Try again.");
  }
  if (!params.get("code")) {
    return fail(`Spotify said: ${params.get("error") ?? "no code"}`);
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}` },
    body: new URLSearchParams({ grant_type: "authorization_code", code: params.get("code"), redirect_uri: redirectUri }),
  });
  if (!response.ok) {
    return fail(`Token request failed: ${response.status} ${await response.text()}`);
  }
  const tokens = await response.json();

  await new Redis({ url, token }).mset({
    "spotify:access_token": tokens.access_token,
    "spotify:expires_at": Date.now() + tokens.expires_in * 1000,
    "spotify:refresh_token": tokens.refresh_token,
  });
  res.writeHead(200, { "Content-Type": "text/plain" }).end("Signed in. You can close this tab.");
  console.log("Saved the Spotify tokens to Redis.");
  server.close();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Open this link to sign in to Spotify:\n\n${authorise}\n`);
});

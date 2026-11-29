import { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET } from "astro:env/server";
import type { Redis } from "@upstash/redis";
import { redis } from "./redis.ts";
import { TIMEOUT_MS, logFailure } from "./cache.ts";

const KEYS = {
  access: "spotify:access_token",
  expires: "spotify:expires_at",
  refresh: "spotify:refresh_token",
} as const;

export interface Track {
  name: string;
  artist: string;
  art: string | null;
  url: string;
  /** True while the track is playing right now. */
  nowPlaying: boolean;
  playedAt: Date | null;
}

interface SpotifyTrack {
  type: string;
  name: string;
  artists: { name: string }[];
  album: { images: { url: string; width: number | null }[] };
  external_urls: { spotify: string };
}

/**
 * Spotify access tokens last an hour. The refresh token comes from scripts/spotify-sign-in.mjs,
 * and Spotify sometimes sends a new one when refreshing, so it's stored back when it does.
 */
const getAccessToken = async (store: Redis, signal: AbortSignal) => {
  const [access, expires, refresh] = await store.mget<[string | null, number | null, string | null]>(
    KEYS.access,
    KEYS.expires,
    KEYS.refresh,
  );
  if (access && expires && expires > Date.now() + 60_000) {
    return access;
  }
  if (!refresh || !SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    logFailure("music", "no refresh token or client credentials; run scripts/spotify-sign-in.mjs");
    return null;
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    signal,
    headers: { Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}` },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
  });
  if (!response.ok) {
    // 400 invalid_grant means the refresh token was revoked: run scripts/spotify-sign-in.mjs.
    logFailure("music", `token refresh failed: ${response.status}`);
    return null;
  }
  const token = await response.json();
  // Don't overwrite the stored refresh token with an unexpected response.
  if (typeof token.access_token !== "string" || typeof token.expires_in !== "number") {
    logFailure("music", "token refresh returned no access token");
    return null;
  }

  await store.mset({
    [KEYS.access]: token.access_token,
    [KEYS.expires]: Date.now() + token.expires_in * 1000,
    [KEYS.refresh]: typeof token.refresh_token === "string" ? token.refresh_token : refresh,
  });
  return token.access_token;
};

const toTrack = (item: SpotifyTrack, nowPlaying: boolean, playedAt: Date | null): Track => ({
  name: item.name,
  artist: item.artists.map((a) => a.name).join(", "),
  // Largest first (640, 300, 64 px). The art shows at about 50px, so take the smallest
  // that's still sharp on high-density screens.
  art: (item.album.images.findLast((i) => (i.width ?? 0) >= 150) ?? item.album.images[0])?.url ?? null,
  url: item.external_urls.spotify,
  nowPlaying,
  playedAt,
});

export const getLatestTrack = async (): Promise<Track | null> => {
  // One deadline for every request the tile makes, Redis included, so they can't add up.
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const store = redis(signal);
  if (!store) {
    return null;
  }
  try {
    const token = await getAccessToken(store, signal);
    if (!token) {
      return null;
    }
    const get = (path: string) =>
      fetch(`https://api.spotify.com/v1/me/player/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });

    // 204 when nothing is playing. A paused track counts as not playing, and podcasts are skipped.
    const current = await get("currently-playing");
    if (current.status === 200) {
      const { is_playing, item } = await current.json();
      if (is_playing && item?.type === "track") {
        return toTrack(item, true, null);
      }
    }

    if (current.status !== 200 && current.status !== 204) logFailure("music", `currently playing: ${current.status}`);

    const recent = await get("recently-played?limit=1");
    if (!recent.ok) {
      logFailure("music", `recently played: ${recent.status}`);
      return null;
    }
    const { items } = await recent.json();
    const last = items?.[0];
    return last ? toTrack(last.track, false, new Date(last.played_at)) : null;
  } catch (error) {
    logFailure("music", error);
    return null;
  }
};

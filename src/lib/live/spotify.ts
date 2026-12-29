import { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET } from "astro:env/server";
import { getAccessToken, type OAuthService } from "./oauth.ts";
import { redis } from "./redis.ts";
import { TIMEOUT_MS, logFailure } from "./cache.ts";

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
 * Access tokens last an hour. The refresh token comes from scripts/spotify-sign-in.mjs,
 * and Spotify only sometimes sends a new one when refreshing.
 */
const SPOTIFY: OAuthService = {
  name: "spotify",
  tile: "music",
  tokenUrl: "https://accounts.spotify.com/api/token",
  refreshRequest: (refresh_token) =>
    SPOTIFY_CLIENT_ID && SPOTIFY_CLIENT_SECRET
      ? {
          headers: { Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}` },
          body: new URLSearchParams({ grant_type: "refresh_token", refresh_token }),
        }
      : null,
  expiry: ({ expires_in }) => (typeof expires_in === "number" ? Date.now() + expires_in * 1000 : null),
  expiryUnit: 1,
  alwaysRotates: false,
  setupHint: "run scripts/spotify-sign-in.mjs",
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
    const token = await getAccessToken(SPOTIFY, store, signal);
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

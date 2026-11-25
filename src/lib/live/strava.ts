import {
  STRAVA_API_CLIENT_ID,
  STRAVA_API_CLIENT_SECRET,
} from "astro:env/server";
import type { Redis } from "@upstash/redis";
import { polylineToRoute, type Route } from "../polyline.ts";
import { redis } from "./redis.ts";
import { TIMEOUT_MS } from "./cache.ts";

const KEYS = {
  access: "strava:access_token",
  expires: "strava:expires_at",
  refresh: "strava:refresh_token",
} as const;

export interface Activity {
  type: string;
  /** The name I gave it, e.g. "Poole Parkrun", or null if it kept Strava's automatic one. */
  title: string | null;
  distanceKm: number;
  /** "52:14" or "1:52:14" */
  movingTime: string;
  /** Pace per km for runs and walks, e.g. "5:07" */
  pace: string | null;
  day: string;
  url: string;
  /** The route, normalised to a 120×100 box, if the activity has a map. */
  route: Route | null;
}

/** Strava access tokens last six hours; refresh tokens rotate on every refresh, so both are stored. */
const getAccessToken = async (store: Redis) => {
  const [access, expires, refresh] = await store.mget<[string | null, number | null, string | null]>(
    KEYS.access,
    KEYS.expires,
    KEYS.refresh,
  );
  if (access && expires && expires * 1000 > Date.now() + 60_000) return access;
  if (!refresh || !STRAVA_API_CLIENT_ID || !STRAVA_API_CLIENT_SECRET) return null;

  const response = await fetch("https://www.strava.com/api/v3/oauth/token", {
    method: "POST",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: new URLSearchParams({
      client_id: STRAVA_API_CLIENT_ID,
      client_secret: STRAVA_API_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  if (!response.ok) return null;
  const token = await response.json();

  await store.mset({
    [KEYS.access]: token.access_token,
    [KEYS.expires]: token.expires_at,
    [KEYS.refresh]: token.refresh_token,
  });
  return token.access_token as string;
};

const formatDuration = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

export const getLatestActivity = async (): Promise<Activity | null> => {
  const store = redis();
  if (!store) return null;
  try {
    const token = await getAccessToken(store);
    if (!token) return null;

    const response = await fetch("https://www.strava.com/api/v3/athlete/activities?per_page=1", {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const [activity] = await response.json();
    if (!activity) return null;

    const exactKm = activity.distance / 1000;
    // Whole kilometres from 10 km up, so a long run's distance leaves the route room.
    const distanceKm = exactKm >= 10 ? Math.round(exactKm) : Math.round(exactKm * 10) / 10;
    const onFoot = ["Run", "Walk", "Hike", "TrailRun"].includes(activity.type);

    // Strava names untitled activities after the time of day, like "Morning Run".
    const name = typeof activity.name === "string" ? activity.name.trim() : "";
    const automatic = /^(Morning|Lunch|Afternoon|Evening|Night) \S+$/.test(name);

    return {
      type: activity.type,
      title: name && !automatic ? name : null,
      distanceKm,
      movingTime: formatDuration(activity.moving_time),
      pace: onFoot && exactKm > 0 ? formatDuration(activity.moving_time / exactKm) : null,
      day: new Date(activity.start_date_local).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }),
      url: `https://www.strava.com/activities/${activity.id}`,
      route: activity.map?.summary_polyline ? polylineToRoute(activity.map.summary_polyline, 120, 100) : null,
    };
  } catch {
    return null;
  }
};

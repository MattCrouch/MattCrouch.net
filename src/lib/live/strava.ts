import { Redis } from "@upstash/redis";
import {
  STRAVA_API_CLIENT_ID,
  STRAVA_API_CLIENT_SECRET,
  UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_REST_URL,
} from "astro:env/server";
import { polylineToPath } from "../polyline.ts";

export const STRAVA_PROFILE = "https://www.strava.com/athletes/28765108";

const KEYS = {
  access: "strava:access_token",
  expires: "strava:expires_at",
  refresh: "strava:refresh_token",
} as const;

const typeVerb: Record<string, string> = { Run: "Ran", Walk: "Walked", Swim: "Swam", Ride: "Rode" };

export interface Activity {
  name: string;
  type: string;
  distanceKm: number;
  /** "52:14" or "1:52:14" */
  movingTime: string;
  /** Pace per km for runs and walks, e.g. "5:07" */
  pace: string | null;
  day: string;
  url: string;
  /** SVG path data for the route, normalised to a 120×100 box, if the activity has a map. */
  route: string | null;
}

const redis = () =>
  UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN })
    : null;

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
    });
    if (!response.ok) return null;
    const [activity] = await response.json();
    if (!activity) return null;

    const distanceKm = Math.round(activity.distance / 100) / 10;
    const onFoot = ["Run", "Walk", "Hike", "TrailRun"].includes(activity.type);

    return {
      name: activity.name || `${typeVerb[activity.type] ?? ""} ${distanceKm}km`.trim(),
      type: activity.type,
      distanceKm,
      movingTime: formatDuration(activity.moving_time),
      pace: onFoot && distanceKm > 0 ? formatDuration(activity.moving_time / distanceKm) : null,
      day: new Date(activity.start_date_local).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }),
      url: `https://www.strava.com/activities/${activity.id}`,
      route: activity.map?.summary_polyline ? polylineToPath(activity.map.summary_polyline, 120, 100) : null,
    };
  } catch {
    return null;
  }
};

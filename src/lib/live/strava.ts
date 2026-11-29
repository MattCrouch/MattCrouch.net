import {
  STRAVA_API_CLIENT_ID,
  STRAVA_API_CLIENT_SECRET,
} from "astro:env/server";
import type { Redis } from "@upstash/redis";
import { polylineToRoute, type Route } from "../polyline.ts";
import { redis } from "./redis.ts";
import { TIMEOUT_MS, logFailure } from "./cache.ts";

const KEYS = {
  access: "strava:access_token",
  expires: "strava:expires_at",
  refresh: "strava:refresh_token",
} as const;

interface Measure {
  value: string;
  unit: string;
}

export interface Activity {
  /** What the heading calls it: "run", "walk", "hike", "swim", "ride" or "activity". */
  noun: string;
  /** The name I gave it, e.g. "Poole Parkrun". Otherwise, for anything that isn't a run,
      walk, hike, swim or ride, the sport ("Elliptical"), so the tile says what it was. */
  title: string | null;
  /** The big number: the distance, or the time for activities without one (a workout). */
  headline: Measure;
  /** Time taken, shown beside the pace when the headline is the distance. */
  movingTime: string | null;
  /** Per km on foot, per 100 m in the pool, km/h on a bike. */
  pace: Measure | null;
  day: string;
  url: string;
  /** The route, normalised to a 120×100 box, if the activity has a map. */
  route: Route | null;
}

/** Strava access tokens last six hours; refresh tokens rotate on every refresh, so both are stored. */
const getAccessToken = async (store: Redis, signal: AbortSignal) => {
  const [access, expires, refresh] = await store.mget<[string | null, number | null, string | null]>(
    KEYS.access,
    KEYS.expires,
    KEYS.refresh,
  );
  if (access && expires && expires * 1000 > Date.now() + 60_000) {
    return access;
  }
  if (!refresh || !STRAVA_API_CLIENT_ID || !STRAVA_API_CLIENT_SECRET) {
    logFailure("run", "no refresh token or client credentials in Redis/env");
    return null;
  }

  const response = await fetch("https://www.strava.com/api/v3/oauth/token", {
    method: "POST",
    signal,
    body: new URLSearchParams({
      client_id: STRAVA_API_CLIENT_ID,
      client_secret: STRAVA_API_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  if (!response.ok) {
    logFailure("run", `token refresh failed: ${response.status}`);
    return null;
  }
  const token = await response.json();
  // Don't overwrite the stored refresh token with an unexpected response.
  if (
    typeof token.access_token !== "string" ||
    typeof token.refresh_token !== "string" ||
    typeof token.expires_at !== "number"
  ) {
    logFailure("run", "token refresh returned no tokens");
    return null;
  }

  await store.mset({
    [KEYS.access]: token.access_token,
    [KEYS.expires]: token.expires_at,
    [KEYS.refresh]: token.refresh_token,
  });
  return token.access_token;
};

const formatDuration = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

/** Strava's sport types, grouped by what the heading calls them. */
const NOUNS: Record<string, string> = {
  Run: "run",
  TrailRun: "run",
  VirtualRun: "run",
  Walk: "walk",
  Hike: "hike",
  Swim: "swim",
  Ride: "ride",
  GravelRide: "ride",
  MountainBikeRide: "ride",
  EBikeRide: "ride",
  EMountainBikeRide: "ride",
  VirtualRide: "ride",
};

/** "WeightTraining" → "Weight training" */
const sportName = (sport: string) =>
  sport.replace(/(?<=[a-z])(?=[A-Z])/g, " ").replace(/ \w/g, (c) => c.toLowerCase());

/**
 * Whether a name is one Strava made up: the time of day and then the sport, like
 * "Morning Run", "Evening Weight Training" or (for yoga, oddly) "Morning Activity".
 */
const isAutomaticName = (name: string, sport: string, type: string) => {
  const rest = /^(?:Morning|Lunch|Afternoon|Evening|Night) (.+)$/.exec(name)?.[1];
  if (!rest) {
    return false;
  }
  const known = [sportName(sport), sportName(type), "activity"].map((n) => n.toLowerCase());
  return !rest.includes(" ") || known.includes(rest.toLowerCase());
};

/** Time as the headline, for activities without a distance: "45 min", or "1:52 hrs". */
const durationHeadline = (seconds: number): Measure => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 100) {
    return { value: String(minutes), unit: "min" };
  }
  return { value: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`, unit: "hrs" };
};

export const getLatestActivity = async (): Promise<Activity | null> => {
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

    // A few, so an "Only me" activity can be skipped. Everyone and Followers ones are fine to show.
    const response = await fetch("https://www.strava.com/api/v3/athlete/activities?per_page=10", {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (!response.ok) {
      // 402 or 403 here can mean the Strava subscription lapsed.
      logFailure("run", `activities: ${response.status}`);
      return null;
    }
    const activities = await response.json();
    const activity = activities.find(
      (a: { visibility?: string; private?: boolean }) => a.visibility !== "only_me" && !a.private,
    );
    if (!activity) {
      return null;
    }

    const sport: string = activity.sport_type ?? activity.type ?? "";
    const noun = NOUNS[sport] ?? "activity";
    const metres: number = activity.distance ?? 0;
    const km = metres / 1000;
    const seconds: number = activity.moving_time ?? 0;
    // Workouts, yoga and the like have no distance. Under 50 m counts as none too,
    // in case a phone's GPS drifted during a gym session.
    const hasDistance = metres >= 50;

    let headline: Measure;
    let pace: Measure | null = null;
    if (!hasDistance) {
      headline = durationHeadline(seconds);
    } else if (noun === "swim") {
      headline = { value: Math.round(metres).toLocaleString("en-GB"), unit: "m" };
      pace = { value: formatDuration(seconds / (metres / 100)), unit: "/100m" };
    } else {
      // Whole kilometres from 10 km up, so a long run's distance leaves the route room.
      headline = { value: String(km >= 10 ? Math.round(km) : Math.round(km * 10) / 10), unit: "km" };
      if (noun === "ride") pace = { value: (km / (seconds / 3600)).toFixed(1), unit: "km/h" };
      else if (noun !== "activity") pace = { value: formatDuration(seconds / km), unit: "/km" };
    }
    if (!seconds) pace = null;

    const name = typeof activity.name === "string" ? activity.name.trim() : "";
    const own = name && !isAutomaticName(name, sport, activity.type ?? "") ? name : null;

    return {
      noun,
      title: own ?? (noun === "activity" && sport ? sportName(sport) : null),
      headline,
      movingTime: hasDistance && seconds ? formatDuration(seconds) : null,
      pace,
      day: new Date(activity.start_date_local).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }),
      url: `https://www.strava.com/activities/${activity.id}`,
      route: activity.map?.summary_polyline ? polylineToRoute(activity.map.summary_polyline, 120, 100) : null,
    };
  } catch (error) {
    logFailure("run", error);
    return null;
  }
};

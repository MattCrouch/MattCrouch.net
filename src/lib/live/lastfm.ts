import { LAST_FM_API_KEY } from "astro:env/server";

const USER = "stupler";
export const LASTFM_PROFILE = `https://www.last.fm/user/${USER}`;

export interface Track {
  name: string;
  artist: string;
  album: string | null;
  art: string | null;
  url: string;
  /** True while the track is playing right now. */
  nowPlaying: boolean;
  playedAt: Date | null;
}

interface LastFmImage {
  size: string;
  "#text": string;
}

export const getLatestTrack = async (): Promise<Track | null> => {
  if (!LAST_FM_API_KEY) return null;
  try {
    const params = new URLSearchParams({
      method: "user.getrecenttracks",
      user: USER,
      api_key: LAST_FM_API_KEY,
      format: "json",
      limit: "1",
    });
    const response = await fetch(`https://ws.audioscrobbler.com/2.0/?${params}`);
    if (!response.ok) return null;
    const { recenttracks } = await response.json();
    const track = recenttracks?.track?.[0];
    if (!track) return null;

    const images: LastFmImage[] = track.image ?? [];
    const art = images.find((i) => i.size === "extralarge")?.["#text"] || images.at(-1)?.["#text"] || null;

    return {
      name: track.name,
      artist: track.artist?.["#text"] ?? "",
      album: track.album?.["#text"] || null,
      // Last.fm returns a grey star placeholder when there's no art.
      art: art && !art.includes("2a96cbd8b46e442fc41c2b86b821562f") ? art : null,
      url: track.url ?? LASTFM_PROFILE,
      nowPlaying: track["@attr"]?.nowplaying === "true",
      playedAt: track.date?.uts ? new Date(Number(track.date.uts) * 1000) : null,
    };
  } catch {
    return null;
  }
};

import { Result } from "@/types/socials";

const API_KEY = process.env.LAST_FM_API_KEY!;

const getLastFm = async (): Promise<Result> => {
  try {
    const result = await fetch(
      `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=stupler&api_key=${API_KEY}&format=json&limit=1`,
    );

    const {
      recenttracks: { track },
    } = await result.json();

    const title = `Played ${track[0].name} by ${track[0].artist["#text"]}`;

    return {
      path: "https://www.last.fm/user/stupler/library",
      title,
    };
  } catch {
    return {
      path: "https://www.last.fm/user/stupler/library",
      title: "Played Drop Dead Cynical by Amaranthe",
    };
  }
};

export default getLastFm;

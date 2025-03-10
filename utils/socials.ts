import { promises } from "fs";
import { getPaginatedPostData } from "@/utils/posts";

interface Result {
  path: string;
  title: string;
}

interface GetSocialsResult {
  blog: Result[];
  lastfm: Result;
  github: Result;
  strava: Result;
}

const getBlogPosts = async (): Promise<Result[]> => {
  const posts = await getPaginatedPostData(1);

  return posts.slice(0, 3).map((post) => ({
    path: post.path,
    title: post.title,
  }));
};

export const getSocials = async (): Promise<GetSocialsResult> => {
  const [blog] = await Promise.all([getBlogPosts()]);

  return {
    blog,
    lastfm: {
      path: "https://www.last.fm/user/stupler/library",
      title: "Played Drop Dead Cynical by Amaranthe",
    },
    github: {
      path: "https://github.com/MattCrouch",
      title: "Pushed to a private repository",
    },
    strava: {
      path: "https://www.strava.com/activities/13642259558",
      title: "Ran 10.85km on Sunday",
    },
  };
};

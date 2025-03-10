import { promises } from "fs";
import { getPaginatedPostData } from "@/utils/posts";

interface Result {
  path: string;
  title: string;
}

interface GetSocialsResult {
  blog: Result[];
  github: Result;
  lastfm: Result;
  strava: Result;
}

const getBlogPosts = async (): Promise<Result[]> => {
  const posts = await getPaginatedPostData(1);

  return posts.slice(0, 3).map((post) => ({
    path: post.path,
    title: post.title,
  }));
};

const getGithub = async (): Promise<Result> => {
  return {
    path: "https://github.com/MattCrouch",
    title: "Pushed to a private repository",
  };
};

const getLastFm = async (): Promise<Result> => {
  return {
    path: "https://www.last.fm/user/stupler/library",
    title: "Played Drop Dead Cynical by Amaranthe",
  };
};

const getStrava = async (): Promise<Result> => {
  return {
    path: "https://www.strava.com/activities/13642259558",
    title: "Ran 10.85km on Sunday",
  };
};

export const getSocials = async (): Promise<GetSocialsResult> => {
  const [blog, github, lastfm, strava] = await Promise.all([
    getBlogPosts(),
    getGithub(),
    getLastFm(),
    getStrava(),
  ]);

  return {
    blog,
    lastfm,
    github,
    strava,
  };
};

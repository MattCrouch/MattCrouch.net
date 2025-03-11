import getLastFm from "@/utils/lastfm";
import { getPaginatedPostData } from "@/utils/posts";
import { Result } from "@/types/socials";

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

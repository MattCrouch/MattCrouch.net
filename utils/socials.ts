import getGithub from "@/utils/github";
import getLastFm from "@/utils/lastfm";
import { getPaginatedPostData } from "@/utils/posts";
import { Result } from "@/types/socials";

interface GetSocialsResult {
  blog: Result[];
  github: Result | null;
  lastfm: Result | null;
  strava: Result | null;
}

const getBlogPosts = async (): Promise<Result[]> => {
  const posts = await getPaginatedPostData(1);

  return posts.slice(0, 3).map((post) => ({
    path: post.path,
    title: post.title,
  }));
};

export const getSocials = async (): Promise<GetSocialsResult> => {
  const [blog, github, lastfm] = await Promise.all([
    getBlogPosts(),
    getGithub(),
    getLastFm(),
  ]);

  return {
    blog,
    lastfm,
    github,
    // Strava requests disabled - app was marked Inactive, evaluating alternatives
    strava: null,
  };
};

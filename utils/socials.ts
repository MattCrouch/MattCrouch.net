import { promises } from "fs";
import { getPaginatedPostData } from "@/utils/posts";

const getBlogPosts = async () => {
  const posts = await getPaginatedPostData(1);

  return posts.slice(0, 3).map((post) => ({
    path: post.path,
    title: post.title,
  }));
};

export const getSocials = async () => {
  const [blog] = await Promise.all([getBlogPosts()]);

  const socials = {
    blog,
    lastfm: [],
    github: [],
    strava: [],
  };

  return socials;
};

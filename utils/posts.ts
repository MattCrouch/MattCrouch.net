import { readFileSync } from "fs";
import { globSync } from "glob";
import matter from "gray-matter";
import { join } from "path";

export const getAllPostPaths = () => {
  const files = globSync("_posts/*/*/*");

  return files.map((filePath) => {
    const [year, month, slug] = filePath.split("/").slice(1);

    return {
      params: {
        year,
        month,
        slug,
      },
    };
  });
};

export const getPostData = (year: string, month: string, slug: string) => {
  const file = readFileSync(
    join(process.cwd(), "_posts", year, month, slug, "index.md"),
    "utf-8"
  );

  const { data, content } = matter(file);

  // TODO: Parse the content

  // console.log(data, content);

  return {
    meta: {
      slug,
      title: data.title,
      date: data.date.toISOString(),
      // featuredImage: data.featuredImage,
      // tags: data.tags,
    },
  };
};

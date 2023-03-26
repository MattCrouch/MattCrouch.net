import { promises } from "fs";
import { glob } from "glob";
import matter from "gray-matter";
import { remark } from "remark";
import html from "remark-html";
import { join } from "path";

const { readFile } = promises;

export const getAllPostPaths = async () => {
  const files = await glob("_posts/*/*/*");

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

export const getPostData = async (
  year: string,
  month: string,
  slug: string
) => {
  const file = await readFile(
    join(process.cwd(), "_posts", year, month, slug, "index.md"),
    "utf-8"
  );

  const { data, content } = matter(file);

  const parsedContent = await remark().use(html).process(content);
  const htmlContent = parsedContent.toString();

  return {
    content: htmlContent,
    meta: {
      date: data.date.toISOString(),
      slug,
      title: data.title,
      // featuredImage: data.featuredImage,
      // tags: data.tags,
    },
  };
};

import { promises } from "fs";
import { glob } from "glob";
import matter from "gray-matter";
import { join } from "path";
import { remark } from "remark";
import html from "remark-html";

const { readFile } = promises;

export const getSortedPostsData = async () => {
  const files = await glob("_posts/*/*/*");

  const posts = await Promise.all(
    files.map(async (filePath) => {
      const [year, month, slug] = filePath.split("/").slice(1);

      const file = await readFile(
        join(process.cwd(), "_posts", year, month, slug, "index.md"),
        "utf-8"
      );

      const { data, content } = matter(file);

      // const parsedContent = await remark().use(html).process(content);
      // const htmlContent = parsedContent.toString();

      return {
        date: data.date.toISOString(),
        // featuredImage,
        path: `/blog/${year}/${month}/${slug}`,
        summary: "TODO: Summary",
        // tags,
        title: data.title,
      };
    })
  );

  // Sort into date order
  posts.sort((a, b) => {
    const aDate = new Date(a.date);
    const bDate = new Date(b.date);

    if (aDate < bDate) {
      return 1;
    }

    return -1;
  });

  return posts;
};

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

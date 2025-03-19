import { promises } from "fs";
import { glob } from "glob";
import matter, { GrayMatterFile, GrayMatterOption } from "gray-matter";
import { join } from "path";
import { remark } from "remark";
import html from "remark-html";

export const MAX_PER_PAGE = 10;

const { readFile } = promises;

export const getSortedPostsData = async () => {
  const files = await glob("_posts/*/*/*");

  const posts = await Promise.all(
    files.map(async (filePath) => {
      const [year, month, slug] = filePath.split("/").slice(1);

      const file = await readFile(
        join(process.cwd(), "_posts", year, month, slug, "index.md"),
        "utf-8",
      );

      const { data, excerpt } = matter(file, {
        excerpt: true,
      });

      return {
        date: data.date.toISOString(),
        featuredImage: data.featuredImage || null,
        path: `/blog/${year}/${month}/${slug}`,
        summary: excerpt,
        tags: data.tags,
        title: data.title,
      };
    }),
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

export const getPaginatedPostData = async (pageNumber: number) => {
  const allPosts = await getSortedPostsData();

  return allPosts.slice(
    (pageNumber - 1) * MAX_PER_PAGE,
    pageNumber * MAX_PER_PAGE,
  );
};

export const getTotalPageCount = async () => {
  return Math.ceil((await getAllPostPaths()).length / MAX_PER_PAGE);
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
  slug: string,
) => {
  const file = await readFile(
    join(process.cwd(), "_posts", year, month, slug, "index.md"),
    "utf-8",
  );

  const { content, data, excerpt } = matter(file, {
    // TODO: Tidy up and share definition
    excerpt: (file: any) => {
      file.excerpt = file.content
        .split("\n")
        .filter((line: string) => !!line)[0];

      return file.excerpt;
    },
  });

  const parsedContent = await remark().use(html).process(content);
  const htmlContent = parsedContent.toString();
  return {
    content: htmlContent,
    meta: {
      date: data.date.toISOString(),
      featuredImage: data.featuredImage || null,
      path: `/blog/${year}/${month}/${slug}`,
      slug,
      summary: excerpt,
      tags: data.tags,
      title: data.title,
    },
  };
};

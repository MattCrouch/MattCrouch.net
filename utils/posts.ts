import { promises } from "fs";
import { glob } from "glob";
import matter from "gray-matter";
import removeMd from "remove-markdown";
import { join } from "path";
import { remark } from "remark";
import remarkRehype from "remark-rehype";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import rehypePrism from "rehype-prism-plus";

export const MAX_PER_PAGE = 10;

const { readFile } = promises;

const getPostFromMarkdown = (file: string) =>
  matter(file, {
    excerpt: (file: any) => {
      file.excerpt = removeMd(
        file.content.split("\n").filter((line: string) => !!line)[0],
      );

      return file.excerpt;
    },
  });

export const getSortedPostsData = async () => {
  const files = await glob("_posts/*/*/*");

  const posts = await Promise.all(
    files.map(async (filePath) => {
      const [year, month, slug] = filePath.split("/").slice(1);

      const file = await readFile(
        join(process.cwd(), "_posts", year, month, slug, "index.md"),
        "utf-8",
      );

      const { data, excerpt } = getPostFromMarkdown(file);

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

  const { content, data, excerpt } = getPostFromMarkdown(file);

  // Allow the minimal Prism classes needed for syntax highlighting while keeping HTML sanitization enabled.
  const prismSchema = {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      code: [
        ...(defaultSchema.attributes?.code || []),
        ["className", /^language-/],
      ],
      pre: [
        ...(defaultSchema.attributes?.pre || []),
        ["className", /^language-/],
      ],
      span: [
        ...(defaultSchema.attributes?.span || []),
        ["className", /^[\\w-]+$/],
      ],
    },
  };

  const parsedContent = await remark()
    .use(remarkRehype)
    .use(rehypePrism, { ignoreMissing: true })
    .use(rehypeSanitize, prismSchema)
    .use(rehypeStringify)
    .process(content);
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

import { promises } from "fs";
import { glob } from "glob";
import matter from "gray-matter";
import removeMd from "remove-markdown";
import { join } from "path";
import { remark } from "remark";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypePrism from "rehype-prism-plus";
import { normalizeTag, slugifyTag } from "@/utils/tags";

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

export const getAllTags = async () => {
  const allPosts = await getSortedPostsData();
  const tagSet = new Set<string>();

  allPosts.forEach((post) => {
    if (!post.tags) {
      return;
    }

    post.tags.forEach((tag: string) => tagSet.add(tag));
  });

  return Array.from(tagSet).sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
};

export const getTagSlugMap = async () => {
  const tags = await getAllTags();
  const slugMap = new Map<string, string>();

  tags.forEach((tag) => {
    const slug = slugifyTag(tag);
    const existing = slugMap.get(slug);

    if (existing) {
      slugMap.set(slug, [existing, tag].sort((a, b) => a.localeCompare(b))[0]);
      return;
    }

    slugMap.set(slug, tag);
  });

  return slugMap;
};

export const getTagFromSlug = async (slug: string) => {
  const slugMap = await getTagSlugMap();

  return slugMap.get(slug) || null;
};

export const getPostsByTag = async (tag: string) => {
  const allPosts = await getSortedPostsData();
  const normalizedTag = normalizeTag(tag);

  return allPosts.filter((post) =>
    post.tags?.some((postTag: string) => normalizeTag(postTag) === normalizedTag),
  );
};

export const getPaginatedPostsByTag = async (
  tag: string,
  pageNumber: number,
) => {
  const taggedPosts = await getPostsByTag(tag);

  return taggedPosts.slice(
    (pageNumber - 1) * MAX_PER_PAGE,
    pageNumber * MAX_PER_PAGE,
  );
};

export const getTagPageCount = async (tag: string) => {
  return Math.ceil((await getPostsByTag(tag)).length / MAX_PER_PAGE);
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

  const parsedContent = await remark()
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypePrism)
    .use(rehypeStringify, { allowDangerousHtml: true })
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

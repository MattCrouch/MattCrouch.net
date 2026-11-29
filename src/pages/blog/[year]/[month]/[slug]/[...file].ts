import type { APIRoute, GetStaticPaths } from "astro";
import { readFile } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { linkedFiles } from "#lib/markdown/linked-files.ts";
import { getPosts, postParams } from "#lib/posts.ts";

/** Files that posts link to or play (rather than show as images), published next to the post. */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts.flatMap((post) =>
    linkedFiles(post.body ?? "").map((file) => ({
      params: { ...postParams(post), file },
      props: { path: join(dirname(post.filePath!), file) },
    })),
  );
}) satisfies GetStaticPaths;

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".vtt": "text/vtt",
};

export const GET: APIRoute = async ({ props }) =>
  new Response(await readFile(props.path), {
    headers: { "Content-Type": TYPES[extname(props.path).toLowerCase()] ?? "application/octet-stream" },
  });

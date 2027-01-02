import type { APIRoute, GetStaticPaths } from "astro";
import { getPosts, type Post } from "#lib/posts.ts";
import { featuredImageData, renderCard } from "#lib/og.ts";

/**
 * Share cards for link previews (og:image): one PNG per post at /og/YYYY/MM/slug.png,
 * plus /og/default.png for every other page. Rendered once at build time.
 */
export const prerender = true;

export const getStaticPaths = (async () => [
  { params: { slug: "default" }, props: { post: null } },
  ...(await getPosts()).map((post) => ({ params: { slug: post.id }, props: { post } })),
]) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post | null }> = async ({ props: { post }, url }) => {
  const png = post
    ? await renderCard({
        title: post.data.title,
        eyebrow: post.data.date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
        image: await featuredImageData(post.data.featuredImage),
        requestUrl: url,
      })
    : await renderCard({ title: "Hi, I'm Matt.", eyebrow: "mattcrouch.net", requestUrl: url });

  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};

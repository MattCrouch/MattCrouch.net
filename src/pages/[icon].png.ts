import type { APIRoute, GetStaticPaths } from "astro";
import { ICONS, iconPng } from "#lib/icon.ts";

// /apple-touch-icon.png, /icon-192.png and the rest, drawn at build time.
export const getStaticPaths = (() => Object.keys(ICONS).map((icon) => ({ params: { icon } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(new Uint8Array(await iconPng(ICONS[params.icon!])), {
    headers: { "Content-Type": "image/png" },
  });

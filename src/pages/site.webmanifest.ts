import type { APIRoute } from "astro";

// Names and icons for when the site is added to a home screen. It's a blog, not an app,
// so "browser" display: it opens in a normal browser tab with the address bar.
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        name: "Matt Crouch",
        short_name: "Matt Crouch",
        start_url: "/",
        display: "browser",
        background_color: "#f5f6fa",
        theme_color: "#ff9fd0",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      null,
      2,
    ),
    { headers: { "Content-Type": "application/manifest+json" } },
  );

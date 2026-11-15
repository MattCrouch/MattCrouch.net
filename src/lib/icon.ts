import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

// The PNG app icons: the favicon's "mc." sticker (public/favicon.svg), drawn at a given size.
// The SVG names a system font, which resvg doesn't have, so the sticker is rebuilt here with
// Bricolage, the way the share cards are (src/lib/og.ts).

const require = createRequire(import.meta.url);
let font: Buffer | undefined;
const loadFont = async () =>
  (font ??= await readFile(
    require.resolve("@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff"),
  ));

// Mirrors the light theme in src/styles/tokens.css.
const COLOURS = { pink: "#ff9fd0", ink: "#17182c", lemon: "#fff07a", paper: "#f5f6fa", white: "#ffffff" };

interface IconOptions {
  size: number;
  /** How much of the canvas the sticker takes, before it's tilted. */
  scale: number;
  /** A solid page behind the sticker. iOS fills a transparent icon with black, so its icon needs one. */
  background?: string;
}

export const iconPng = async ({ size, scale, background }: IconOptions) => {
  // The favicon is drawn on a 64-unit grid with a 58-unit sticker; k turns its units into pixels.
  const k = (size * scale) / 58;
  const tree = {
    type: "div",
    props: {
      style: {
        display: "flex",
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        background: background ?? "transparent",
      },
      children: {
        type: "div",
        props: {
          style: {
            display: "flex",
            position: "relative",
            width: 58 * k,
            height: 58 * k,
            borderRadius: 16 * k,
            border: `${4 * k}px solid ${COLOURS.white}`,
            background: COLOURS.pink,
            transform: "rotate(-6deg)",
          },
          children: [
            {
              type: "div",
              props: {
                style: {
                  position: "absolute",
                  left: 9 * k,
                  top: 29 * k,
                  width: 38 * k,
                  height: 10 * k,
                  borderRadius: 3 * k,
                  background: COLOURS.lemon,
                },
              },
            },
            {
              type: "div",
              props: {
                style: {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 11 * k,
                  display: "flex",
                  justifyContent: "center",
                  fontFamily: "Bricolage",
                  fontWeight: 800,
                  fontSize: 30 * k,
                  letterSpacing: -1.5 * k,
                  lineHeight: 1,
                  color: COLOURS.ink,
                },
                children: "mc.",
              },
            },
          ],
        },
      },
    },
  };
  const svg = await satori(tree, {
    width: size,
    height: size,
    fonts: [{ name: "Bricolage", data: await loadFont(), weight: 800 }],
  });
  return new Resvg(svg).render().asPng();
};

/** Every icon the site serves, by file name (without .png). */
export const ICONS: Record<string, IconOptions> = {
  // iOS home screen and Safari's fallback. iOS rounds the corners itself.
  "apple-touch-icon": { size: 180, scale: 0.72, background: COLOURS.paper },
  // Android and installed-app icons, from site.webmanifest.
  "icon-192": { size: 192, scale: 0.8 },
  "icon-512": { size: 512, scale: 0.8 },
  // Android crops "maskable" icons to a circle or squircle, keeping the middle 80%,
  // so the sticker is smaller and sits on a solid page.
  "icon-maskable-512": { size: 512, scale: 0.56, background: COLOURS.paper },
};

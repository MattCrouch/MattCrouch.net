import type { ImageMetadata } from "astro";
import { experimental_getFontFileURL, fontData, type CssVariable } from "astro:assets";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import sharp from "sharp";
import { COLOURS } from "./palette.ts";

const loadFont = async (name: string, cssVariable: CssVariable, weight: 500 | 800, requestUrl: URL) => {
  const file = fontData[cssVariable]?.find((font) => font.weight === String(weight))?.src[0];
  if (!file) {
    throw new Error(`No ${name} ${weight} for the share cards. Could the build reach Google Fonts?`);
  }
  const response = await fetch(experimental_getFontFileURL(file.url, requestUrl));
  if (!response.ok) {
    throw new Error(`Couldn't load ${name} ${weight} for the share cards (${response.status}).`);
  }
  return { name, data: await response.arrayBuffer(), weight };
};

let fonts: Awaited<ReturnType<typeof loadFonts>> | undefined;
const loadFonts = (requestUrl: URL) =>
  Promise.all([
    loadFont("Bricolage", "--font-card-display", 800, requestUrl),
    loadFont("Bricolage", "--font-card-display", 500, requestUrl),
    loadFont("Caveat", "--font-card-hand", 500, requestUrl),
  ]);

// Satori takes a React-like element tree; this keeps it readable without JSX.
type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string | null | false)[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.filter(Boolean) },
});

/**
 * A post's featured image (as resolved by the content schema) as a small JPEG data URI.
 *
 * Satori needs the pixels, so this reads the source file. Astro keeps its path on the
 * image as `fsPath`: undocumented, but present at build time, which is when cards are made.
 * If a future Astro drops it, cards still render, just without the photo.
 */
export const featuredImageData = async (image: ImageMetadata | undefined) => {
  const file = (image as (ImageMetadata & { fsPath?: string }) | undefined)?.fsPath;
  if (!file) {
    return null;
  }
  try {
    const jpeg = await sharp(file)
      .resize(520, 360, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
};

interface Card {
  title: string;
  eyebrow?: string;
  image?: string | null;
  requestUrl: URL;
}

export const renderCard = async ({ title, eyebrow = "mattcrouch.net", image, requestUrl }: Card) => {
  fonts ??= await loadFonts(requestUrl);
  const size = title.length > 60 ? 64 : title.length > 34 ? 78 : 96;

  const tree = h(
    "div",
    // Satori adds padding outside the box, so content is positioned inside instead.
    { width: 1200, height: 630, background: COLOURS.pink, color: COLOURS.ink, fontFamily: "Bricolage", position: "relative" },
    h(
      "div",
      { position: "absolute", left: 72, top: 64, bottom: 64, width: image ? 620 : 820, flexDirection: "column", justifyContent: "space-between" },
      h("div", { fontSize: 28, fontWeight: 500, letterSpacing: 1 }, eyebrow),
      h("div", { fontSize: size, fontWeight: 800, lineHeight: 0.95, letterSpacing: -3 }, title),
      h(
        "div",
        { alignItems: "center", gap: 18 },
        h("div", { fontSize: 30, fontWeight: 800, letterSpacing: -1 }, "Matt Crouch"),
        h("div", { fontFamily: "Caveat", fontSize: 38, transform: "rotate(-3deg)" }, "front end developer"),
      ),
    ),
    image
      ? h(
          "div",
          { position: "absolute", right: 64, top: 120, transform: "rotate(3deg)", background: "#ffffff", padding: 14, borderRadius: 6, boxShadow: "0 18px 30px rgba(23,24,44,0.25)" },
          { type: "img", props: { src: image, width: 400, height: 277, style: { borderRadius: 3, objectFit: "cover" } } },
          h("div", { position: "absolute", top: -16, left: 40, width: 120, height: 34, background: COLOURS.lemon, opacity: 0.9, transform: "rotate(-7deg)" }),
          h("div", { position: "absolute", top: -14, right: 36, width: 110, height: 34, background: COLOURS.sky, opacity: 0.9, transform: "rotate(6deg)" }),
        )
      : h(
          "div",
          {
            position: "absolute",
            right: 90,
            top: 90,
            width: 190,
            height: 190,
            borderRadius: 999,
            background: COLOURS.lemon,
            border: "8px solid #ffffff",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 64,
            fontWeight: 800,
            letterSpacing: -2,
            transform: "rotate(-8deg)",
          },
          "mc.",
        ),
  );

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
};

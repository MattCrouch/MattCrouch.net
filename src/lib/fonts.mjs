// @ts-check
// Font faces for Astro's fonts API (see `fonts` in astro.config.mjs).
//
// The files come straight from the Fontsource packages already installed, rather
// than the Fontsource provider, because that provider serves "standard" variable
// files with every axis (Bricolage would gain a width axis we never use and grow
// from 75 KB to 131 KB). Bricolage keeps its optical-size ("opsz") cut, which matters
// from 13px tags up to the huge hero heading. Newsreader uses the weight-only cut, less
// than half the size: it only appears at body sizes, close to that cut's built-in 16px.
//
// Only Latin and Latin Extended are included: the site is in English, so the
// Vietnamese and Cyrillic files would never be requested.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/** The subsets to ship. Latin must stay first: the layout preloads the first face. */
export const SUBSETS = /** @type {const} */ (["latin", "latin-ext"]);

/**
 * @typedef {{ src: [string]; weight: string; style: "normal" | "italic"; unicodeRange: [string, ...string[]] }} Face
 */

/**
 * @param {string} pkg e.g. "@fontsource-variable/newsreader"
 * @param {(subset: string) => string} file the file name for a subset, inside the package's files/ folder
 * @param {{ weight: string; style: "normal" | "italic" }} face
 * @returns {[Face, ...Face[]]} one face per subset, Latin first
 */
export const fontsourceFaces = (pkg, file, { weight, style }) => {
  /** @type {Record<string, string>} */
  const ranges = JSON.parse(readFileSync(require.resolve(`${pkg}/unicode.json`), "utf8"));
  const faces = SUBSETS.map((subset) => ({
    src: /** @type {[string]} */ ([`${pkg}/files/${file(subset)}`]),
    weight,
    style,
    unicodeRange: /** @type {[string, ...string[]]} */ (ranges[subset].split(",")),
  }));
  return /** @type {[Face, ...Face[]]} */ (faces);
};

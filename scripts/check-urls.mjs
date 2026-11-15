// Checks that every URL the old Next.js site served still exists in the Astro build.
// The list in scripts/data/legacy-urls.txt came from the old site's prerender manifest.
//
// Run after `npm run build`: npm run check:urls

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve(".vercel/output/static");
if (!existsSync(OUT)) {
  console.error("No build output found. Run `npm run build` first.");
  process.exit(1);
}

const urls = readFileSync("scripts/data/legacy-urls.txt", "utf8").split("\n").filter(Boolean);

// /blog/foo can be served from blog/foo/index.html or blog/foo.html.
const exists = (url) => {
  const rel = url.replace(/^\//, "");
  return [path.join(rel, "index.html"), `${rel}.html`].some((file) => existsSync(path.join(OUT, file)));
};

const missing = urls.filter((url) => !exists(url));

if (missing.length) {
  console.error(`${missing.length} of ${urls.length} legacy URLs are missing:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log(`All ${urls.length} legacy URLs are present.`);

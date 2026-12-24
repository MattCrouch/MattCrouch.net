// Checks that every internal link in the built pages leads to something in the build.
// Links to mattcrouch.net count as internal, and links in code samples are ignored.
//
// Run after `npm run build`: npm run check:links

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve(".vercel/output/static");
if (!existsSync(OUT)) {
  console.error("No build output found. Run `npm run build` first.");
  process.exit(1);
}

const ORIGIN = "https://mattcrouch.net";
const INTERNAL_HOSTS = ["mattcrouch.net", "www.mattcrouch.net"];
const NOT_CONTENT = /<!--[\s\S]*?-->|<(pre|code|script|style|template)\b[\s\S]*?<\/\1\s*>/gi;
const LINK = /<a\s(?:[^>"']|"[^"]*"|'[^']*')*?(?<=\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

const isFile = (file) => existsSync(file) && statSync(file).isFile();

const pages = readdirSync(OUT, { recursive: true }).filter((file) => file.endsWith(".html"));

// blog/foo/index.html and blog/foo.html are both served at /blog/foo.
const pageUrl = (file) => `/${file.split(path.sep).join("/").replace(/(^|\/)index\.html$|\.html$/, "")}`;

const decodeEntities = (text) =>
  text
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

const linksIn = (html) =>
  [...html.replace(NOT_CONTENT, "").matchAll(LINK)].map(([, double, single, bare]) =>
    decodeEntities(double ?? single ?? bare),
  );

const decodePath = (pathname) => {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
};

// Vercel redirects /foo/ to /foo whether or not /foo exists, so check where the redirect ends up.
const exists = (pathname) => {
  const rel = decodePath(pathname).replace(/^\/+|\/+$/g, "");
  return [rel, path.join(rel, "index.html"), `${rel}.html`].some((file) => isFile(path.join(OUT, file)));
};

const resolve = (link, page) => (URL.canParse(link, ORIGIN + page) ? new URL(link, ORIGIN + page) : null);

// A link that can't be parsed goes nowhere, so treat it as internal and let it fail.
const isInternal = (url) => !url || (/^https?:$/.test(url.protocol) && INTERNAL_HOSTS.includes(url.hostname));

let checked = 0;
const broken = pages.flatMap((file) => {
  const page = pageUrl(file);
  const links = [...new Set(linksIn(readFileSync(path.join(OUT, file), "utf8")))]
    .map((link) => ({ link, url: resolve(link, page) }))
    .filter(({ url }) => isInternal(url));
  checked += links.length;
  return links.filter(({ url }) => !url || !exists(url.pathname)).map(({ link }) => `${page} -> ${link}`);
});

if (broken.length) {
  console.error(`${broken.length} broken internal links:\n  ${broken.join("\n  ")}`);
  process.exit(1);
}
console.log(`No broken internal links: checked ${checked} on ${pages.length} pages.`);

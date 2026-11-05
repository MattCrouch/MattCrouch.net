// One-off migration: move posts from _posts/ into src/content/posts/ and
// colocate each post's images from public/assets/ beside its index.md,
// rewriting /assets/... references to relative ./ paths.
//
// Run once from the repo root: node scripts/migrate-posts.mjs
// Prints a report of anything it couldn't resolve.

import { promises as fs, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OLD_POSTS = path.join(ROOT, "_posts");
const NEW_POSTS = path.join(ROOT, "src/content/posts");
const ASSETS = path.join(ROOT, "public/assets");
// Files that aren't images stay public at their old URLs.
const KEEP_PUBLIC = new Set([".swf"]);

const report = { moved: 0, files: 0, rewritten: 0, missing: [], foreign: [], rawHtml: [], keptPublic: [] };

const walk = async (dir) => {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name !== ".DS_Store") out.push(full);
  }
  return out;
};

// Rewrite text line by line, leaving fenced code blocks untouched.
const rewrite = (markdown, postKey, postAssetDir) => {
  const assetRef = /(?:https?:\/\/(?:www\.)?mattcrouch\.net)?\/assets\/(\d{4})\/(\d{2})\/([^/\s)"'\]]+)\/([^\s)"'\]]+)/g;
  let inFence = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line.replace(assetRef, (match, y, m, slug, file) => {
        const key = `${y}/${m}/${slug}`;
        if (key !== postKey) {
          report.foreign.push(`${postKey}: ${match}`);
          return match;
        }
        if (KEEP_PUBLIC.has(path.extname(file).toLowerCase())) return match;
        if (!existsSync(path.join(postAssetDir, file))) {
          report.missing.push(`${postKey}: ${match}`);
          return match;
        }
        report.rewritten++;
        return `./${file}`;
      });
    })
    .join("\n");
};

const posts = (await walk(OLD_POSTS)).filter((f) => f.endsWith("/index.md"));

for (const file of posts) {
  const postKey = path.relative(OLD_POSTS, path.dirname(file));
  const assetDir = path.join(ASSETS, postKey);
  const destDir = path.join(NEW_POSTS, postKey);
  await fs.mkdir(destDir, { recursive: true });

  let text = await fs.readFile(file, "utf8");
  // One post used `image:` where every other uses `featuredImage:`.
  text = text.replace(/^image:/m, "featuredImage:");
  text = rewrite(text, postKey, assetDir);

  if (/<img[^>]+src="\.\//.test(text)) report.rawHtml.push(postKey);

  await fs.writeFile(path.join(destDir, "index.md"), text);
  await fs.rm(file);
  report.moved++;

  for (const asset of await walk(assetDir)) {
    const rel = path.relative(assetDir, asset);
    if (KEEP_PUBLIC.has(path.extname(asset).toLowerCase())) {
      report.keptPublic.push(`${postKey}/${rel}`);
      continue;
    }
    const dest = path.join(destDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.rename(asset, dest);
    report.files++;
  }
}

// Tidy now-empty folders.
const prune = async (dir) => {
  if (!existsSync(dir)) return;
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) await prune(path.join(dir, entry.name));
    else if (entry.name === ".DS_Store") await fs.rm(path.join(dir, entry.name));
  }
  if ((await fs.readdir(dir)).length === 0) await fs.rmdir(dir);
};
await prune(OLD_POSTS);
await prune(ASSETS);

console.log(`Moved ${report.moved} posts and ${report.files} files; rewrote ${report.rewritten} references.`);
for (const [label, list] of [
  ["Missing files (reference left as-is)", report.missing],
  ["References to another post's folder (left as-is)", report.foreign],
  ["Raw HTML <img> pointing at a relative file (won't be optimised)", report.rawHtml],
  ["Kept in public/assets", report.keptPublic],
]) {
  if (list.length) console.log(`\n${label}:\n  ${list.join("\n  ")}`);
}

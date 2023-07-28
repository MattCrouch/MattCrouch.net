import { promises } from "fs";
import { glob } from "glob";
import path from "path";

const files = await glob("_posts/*/*/*/*");

for (const fullPath of files) {
  if (fullPath.endsWith(".md")) {
    continue;
  }

  const [year, month, slug, fileName] = fullPath.split("/").slice(1);

  // console.log(year, month, slug, fileName);

  const newPath = path.join(
    process.cwd(),
    "public",
    "assets",
    year,
    month,
    slug,
    fileName
  );
  console.log(newPath);

  await promises.rename(fullPath, newPath);

  // console.log(fullPath);
}

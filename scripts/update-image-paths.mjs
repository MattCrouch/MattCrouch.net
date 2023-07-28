import { promises } from "fs";
import { glob } from "glob";
import path from "path";

const files = await glob("_posts/*/*/*/*.md");

for (const fullPath of files) {
  const [year, month, slug, fileName] = fullPath.split("/").slice(1);

  const content = (await promises.readFile(fullPath)).toString();

  // const IMAGE_REGEX = /^(!\[.*\]\()(.*)(\))$/gm;
  const IMAGE_REGEX = /([/|.|\w|-])*\.(?:jpg|gif|png)/g;
  const updatedContent = content.replace(IMAGE_REGEX, (match) => {
    return `/assets/${year}/${month}/${slug}/${match}`;
  });

  await promises.writeFile(fullPath, updatedContent);

  console.log(updatedContent);
}

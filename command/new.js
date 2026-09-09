import fs from "node:fs";
import { requireSympo } from "../utils/project.js";

export const newPost = (args) => {
  requireSympo();

  const title = args[0];

  if (!title) {
    console.error("Usage: sympo new <title>");
    process.exit(1);
  }

  const filename = `./_posts/${title}.md`;
  const dateNow = new Date().toISOString();
  const frontmatter = `---\ntitle: ${title}\ntags: ['unknown']\ndate: ${dateNow}\ndescription: 文章概述\ncategory: 未分类\n---`;

  try {
    fs.writeFileSync(filename, frontmatter, { flag: "wx" });

    if (args.includes("--assets")) {
      fs.mkdirSync(`./_posts/${title}`, { recursive: true });
    }
    console.log(`Created: ${filename}`);
  } catch (err) {
    console.log(`File already exists: ${filename}`);
    process.exit(1);
  }
};

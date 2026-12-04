import fs from "node:fs";
import YAML from "yaml";
import { requireSympo } from "../utils/project.js";

export const newPost = (args) => {
  requireSympo();

  const title = args.find((arg) => !arg.startsWith("-"));
  const withAssets = args.includes("--assets");

  if (!title) {
    console.error("Usage: sympo new <title> [--assets]");
    process.exit(1);
  }

  if (/[\\/]/.test(title) || title === "." || title === "..") {
    console.error("Title cannot contain path separators.");
    process.exit(1);
  }

  const filename = `./_posts/${title}.md`;
  const frontmatter = `---\n${YAML.stringify({
    title,
    tags: ["unknown"],
    date: new Date().toISOString(),
    description: "文章概述",
    category: "未分类",
  })}---\n`;

  try {
    fs.mkdirSync("./_posts", { recursive: true });
    fs.writeFileSync(filename, frontmatter, { flag: "wx" });

    if (withAssets) {
      fs.mkdirSync(`./_posts/${title}`, { recursive: true });
    }

    console.log(`Created: ${filename}`);
  } catch (err) {
    console.log(`File already exists: ${filename}`);
    process.exit(1);
  }
};

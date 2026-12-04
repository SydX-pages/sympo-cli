import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const PACKAGE_NAME = "@sydx/sympo";
export const MARKER_FILE = ".sympo.json";

// 从发布后的 @sydx/sympo 包里原样拷贝的目录/文件。
// 新增顶层模板文件时，记得同时更新 sympo/package.json 的 files 字段。
export const TEMPLATE_ENTRIES = [
  "src",
  "public",
  "_posts",
  "astro.config.mjs",
  "tsconfig.json",
];

// update 只管理框架文件；_posts 和 public 属于用户内容，不自动覆盖。
export const UPDATE_ENTRIES = ["src", "astro.config.mjs", "tsconfig.json"];

export const GITIGNORE = `# build output
dist/
# generated types
.astro/

# dependencies
node_modules/

# logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# environment variables
.env
.env.production
_config.yaml

# sympo update merge artifacts
.sympo/

# macOS-specific files
.DS_Store

# jetbrains setting folder
.idea/

`;

export const toProjectName = (dir) => {
  const name = path
    .basename(dir)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-");

  return name || "sympo-blog";
};

export const writeIfMissing = (file, content) => {
  if (fs.existsSync(file)) {
    console.log(`Skipped existing ${path.basename(file)}`);
    return;
  }

  fs.writeFileSync(file, content);
};

export const hashFile = (file) =>
  crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const walkFiles = (dir, base = dir) => {
  const files = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...walkFiles(full, base));
    } else if (entry.isFile()) {
      files.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }

  return files;
};

export const buildManifest = (root, entries) => {
  const manifest = {};

  for (const entry of entries) {
    const full = path.join(root, entry);

    if (!fs.existsSync(full)) {
      continue;
    }

    if (fs.statSync(full).isFile()) {
      manifest[entry] = hashFile(full);
      continue;
    }

    for (const rel of walkFiles(full)) {
      const key = `${entry}/${rel}`;
      manifest[key] = hashFile(path.join(root, key));
    }
  }

  return manifest;
};

export const compareVersions = (a, b) => {
  const normalize = (version) =>
    version
      .split("-")[0]
      .split(".")
      .map((part) => Number.parseInt(part, 10) || 0);

  const left = normalize(a);
  const right = normalize(b);

  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);

    if (diff !== 0) {
      return diff;
    }
  }

  return 0;
};

export const readMarker = (dir = ".") => {
  const file = path.join(dir, MARKER_FILE);

  if (!fs.existsSync(file)) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};

export const writeMarker = (dir, marker) => {
  fs.writeFileSync(
    path.join(dir, MARKER_FILE),
    `${JSON.stringify(marker, null, 2)}\n`,
  );
};

import fs from "node:fs";
import path from "node:path";

export const isSympoProject = (dir = ".") =>
  fs.existsSync(path.join(dir, "_config.yaml")) &&
  fs.existsSync(path.join(dir, "astro.config.mjs")) &&
  fs.existsSync(path.join(dir, "src"));

export const requireSympo = () => {
  if (!isSympoProject()) {
    console.error(
      "This is not a Sympo project. Please run `sympo init` first.",
    );
    process.exit(1);
  }
};

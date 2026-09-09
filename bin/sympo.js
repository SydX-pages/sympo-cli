#!/usr/bin/env node

import fs from "node:fs";
import { execSync } from "node:child_process";
import YAML from "yaml";
import { fileURLToPath } from "node:url";
import path from "node:path";

const args = process.argv.slice(2);
const command = args[0];

const isSympoProject = (dir = ".") =>
  fs.existsSync(path.join(dir, "_config.yaml")) &&
  fs.existsSync(path.join(dir, "astro.config.mjs")) &&
  fs.existsSync(path.join(dir, "src"));

const requireSympo = () => {
  console.error("This is not a Sympo project. Please run `sympo init` first.");
  process.exit(1);
};

switch (command) {
  case "init": {
    const target = args[1] ?? ".";
    const targetDir = path.resolve(target);
    const tempDir = fs.mkdtempSync(path.join(os.mkdir(), "sympo-"));
    fs.mkdirSync(targetDir, { recursive: true });
    console.log("Initializing...");

    try {
      if (args.includes("-verbose")) {
        execSync("npm install @sydx/sympo -verbose", {
          cwd: tempDir,
          stdio: "inherit",
        });
      } else {
        execSync("npm install @sydx/sympo", {
          cwd: tempDir,
          stdio: "inherit",
        });

        const templateDir = path.join(
          tempDir,
          "node_modules",
          "@sydx",
          "sympo",
        );

        fs.cpSync(templateDir, targetDir, { recursive: true, force: false });
        execSync("npm install", { cwd: targetDir, stdio: "inherit" });
        console.log("Sympo initialized.");
      }
    } catch (err) {
      console.error("Failed to install @sydx/sympo.");
      process.exit(1);
    }

    if (!fs.existsSync(templateDir)) {
      console.error(
        "Cannot find @sydx/sympo. Try run `sympo init` or `npm install`",
      );
      process.exit(1);
    } else {
    }
    break;
  }
  case "new": {
    const title = args[1];
    const filename = `./_posts/${title}.md`;
    const dateNow = new Date().toISOString();
    const frontmatter = `---\ntitle: ${title}\ntags: ['unknown']\ndate: ${dateNow}\ndescription: 文章概述\ncategory: 未分类\n---`;

    const configText = fs.readFileSync("./_config.yaml", "utf8");
    const config = YAML.parse(configText);

    try {
      fs.writeFileSync(filename, frontmatter, { flag: "wx" });

      if (args.includes("--assets")) {
        fs.mkdirSync(`./_posts/${title}`, { recursive: true });
      }
      console.log(`Created: ${filename}`);
    } catch (err) {
      console.log(`File already exists: ${filename}`);
    }
    break;
  }

  case "build": {
    try {
      execSync("npm run build", { stdio: "inherit" });
      console.log("Build completed.");
    } catch (err) {
      console.log("Build failed");
    }
    break;
  }

  case "server":
    execSync("npm run dev", { stdio: "inherit" });
    break;

  case "deploy": {
    const server = config.server;
    const username = config.username;
    const remote = config.remote;

    try {
      execSync(`scp -r ./dist ${username}@${server}:${remote}`, {
        stdio: "inherit",
      });
      console.log(
        `Deploy ./dist to ${username}@${server}:${remote} completed.`,
      );
    } catch (err) {
      console.log("Deploy failed");
    }
    break;
  }
  default:
    const help = ` Sympo - A simple static blog tool\n\nUsage:\n\tsympo <command>\n\nCommands:\n\tnew <title>\tCreate a new post\n\tbuild\tBuild the blog\n\tserver\tStart the development server\n\tdeploy\tDeploy the blog to the server\n\nOptions:\n\t-h, --help\tShow this help message `;
    console.log(help);
    break;
}

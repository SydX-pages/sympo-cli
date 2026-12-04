#!/usr/bin/env node

import fs from "node:fs";
import { build } from "../command/build.js";
import { deploy } from "../command/deploy.js";
import { init } from "../command/init.js";
import { newPost } from "../command/new.js";
import { server } from "../command/server.js";
import { update } from "../command/update.js";

const pkg = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

const HELP = ` Sympo - A simple static blog tool

Usage:
  sympo <command> [options]

Commands:
  init [target]   Initialize a new blog (default: current directory)
  new <title>     Create a new post
  build           Build the blog
  server          Start the development server
  deploy          Deploy the blog to the server
  update          Update the framework to the latest version

Options:
  -h, --help      Show this help message
  -v, --version   Show the CLI version

Run \`sympo <command> --help\` for command-specific options.`;

const COMMAND_HELP = {
  init: `Usage: sympo init [target] [options]

Initialize a new Sympo blog. If _config.yaml does not exist, it asks for the
site title and optional deployment settings, then writes them to the config.

Options:
  --yes, -y       Use default answers and skip prompts
  --verbose       Show npm install output`,
  new: `Usage: sympo new <title> [options]

Create a new post under _posts/.

Options:
  --assets        Also create a directory for post assets`,
  build: `Usage: sympo build

Build the static site into dist/.`,
  server: `Usage: sympo server [astro options]

Start the Astro development server. Extra arguments are passed to Astro.`,
  deploy: `Usage: sympo deploy [options]

Deploy dist/ to the server configured in _config.yaml.

Options:
  --build         Run \`sympo build\` before deploying`,
  update: `Usage: sympo update [options]

Check the latest @sydx/sympo version and update the framework files.
Locally modified files are kept; new upstream versions go to .sympo/merge/.

Options:
  --check         Only check for a new version
  --yes, -y       Update without confirmation`,
};

const main = async () => {
  const args = process.argv.slice(2);
  const command = args[0];
  const cArgs = args.slice(1);

  if (!command || command === "-h" || command === "--help") {
    console.log(HELP);
    return;
  }

  if (command === "-v" || command === "--version") {
    console.log(pkg.version);
    return;
  }

  if (cArgs.includes("-h") || cArgs.includes("--help")) {
    console.log(COMMAND_HELP[command] ?? HELP);
    return;
  }

  switch (command) {
    case "init":
      await init(cArgs);
      break;
    case "new":
      newPost(cArgs);
      break;
    case "build":
      build(cArgs);
      break;
    case "server":
      server(cArgs);
      break;
    case "deploy":
      deploy(cArgs);
      break;
    case "update":
      await update(cArgs);
      break;
    default:
      console.error(`Unknown command: ${command}\n`);
      console.log(HELP);
      process.exit(1);
  }
};

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});

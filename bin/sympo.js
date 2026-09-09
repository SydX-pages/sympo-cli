#!/usr/bin/env node

import { build } from "../command/build.js";
import { init } from "../command/init.js";
import { newPost } from "../command/new.js";
import { server } from "../command/server.js";

const args = process.argv.slice(2);
const command = args[0];
const cArgs = args.slice(1);
switch (command) {
  case "init":
    init(cArgs);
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

  case "deploy": {
    const { default: deploy } = await import("../command/deploy.js");
    deploy(cArgs);
    break;
  }
  case "-h":
  case "--help":
  case undefined:
  default:
    const help = ` Sympo - A simple static blog tool\n\nUsage:\n\tsympo <command>\n\nCommands:\n\tnew <title>\tCreate a new post\n\tbuild\tBuild the blog\n\tserver\tStart the development server\n\tdeploy\tDeploy the blog to the server\n\nOptions:\n\t-h, --help\tShow this help message `;
    console.log(help);
    break;
}

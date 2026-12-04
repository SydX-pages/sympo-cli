import fs from "node:fs";
import { execFileSync } from "node:child_process";
import YAML from "yaml";
import { requireSympo } from "../utils/project.js";
import { build } from "./build.js";

export const deploy = (args = []) => {
  requireSympo();

  if (args.includes("--build")) {
    build();
  }

  let config;

  try {
    config = YAML.parse(fs.readFileSync("./_config.yaml", "utf8"));
  } catch (err) {
    console.error(`Failed to read _config.yaml: ${err.message}`);
    process.exit(1);
  }

  const { server, username, remote } = config ?? {};

  if (!server || !username || !remote) {
    console.error("_config.yaml must define server, username and remote.");
    process.exit(1);
  }

  if (!fs.existsSync("./dist")) {
    console.error(
      "dist/ not found. Run `sympo build` first, or use `sympo deploy --build`.",
    );
    process.exit(1);
  }

  try {
    execFileSync("scp", ["-r", "./dist", `${username}@${server}:${remote}`], {
      stdio: "inherit",
    });
    console.log(`Deploy ./dist to ${username}@${server}:${remote} completed.`);
  } catch (err) {
    console.error(`Deploy failed: ${err.message}`);
    process.exit(1);
  }
};

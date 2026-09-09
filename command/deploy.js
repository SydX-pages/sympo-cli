import YAML from "yaml";
import { requireSympo } from "../utils/project.js";
import fs from "node:fs";
import { execSync } from "node:child_process";

export const deploy = (args) => {
  requireSympo();

  const configText = fs.readFileSync("./_config.yaml", "utf8");
  const config = YAML.parse(configText);
  const { server, username, remote } = config;

  try {
    execSync(`scp -r ./dist ${username}@${server}:${remote}`, {
      stdio: "inherit",
    });
    console.log(`Deploy ./dist to ${username}@${server}:${remote} completed.`);
  } catch (err) {
    console.log("Deploy failed");
    process.exit(1);
  }
};

import { execSync } from "node:child_process";
import { requireSympo } from "../utils/project.js";

export const build = (args = []) => {
  requireSympo();

  const command = args.length
    ? `npm run build -- ${args.join(" ")}`
    : "npm run build";

  try {
    execSync(command, { stdio: "inherit" });
    console.log("Build completed.");
  } catch (err) {
    console.error(`Build failed: ${err.message}`);
    process.exit(1);
  }
};

import { requireSympo } from "../utils/project.js";
import { execSync } from "node:child_process";

export const build = () => {
  requireSympo();

  try {
    execSync("npm run build", { stdio: "inherit" });
    console.log("Build completed.");
  } catch (err) {
    console.log("Build failed");
    process.exit(1);
  }
};

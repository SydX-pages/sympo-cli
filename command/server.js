import { requireSympo } from "../utils/project.js";
import { execSync } from "node:child_process";

export const server = () => {
  requireSympo();

  execSync("npm run dev", { stdio: "inherit" });
};

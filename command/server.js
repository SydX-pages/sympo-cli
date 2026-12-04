import { execSync } from "node:child_process";
import { requireSympo } from "../utils/project.js";

export const server = (args = []) => {
  requireSympo();

  const command = args.length
    ? `npm run dev -- ${args.join(" ")}`
    : "npm run dev";

  try {
    execSync(command, { stdio: "inherit" });
  } catch (err) {
    // Ctrl+C 会以 SIGINT 结束子进程，这不是错误
    if (err.signal === "SIGINT") {
      process.exit(0);
    }

    console.error(`Dev server failed: ${err.message}`);
    process.exit(1);
  }
};

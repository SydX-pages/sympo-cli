import fs from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import os from "node:os";

export const init = (args) => {
  const verbose = args.includes("--verbose");

  const positional = args.filter((arg) => !arg.startsWith("-"));

  const target = positional[0] ?? ".";
  const targetDir = path.resolve(target);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "sympo-"));

  fs.mkdirSync(targetDir, { recursive: true });

  console.log("Initializing...");

  try {
    execSync(
      verbose ? "npm install @sydx/sympo --verbose" : "npm install @sydx/sympo",
      { cwd: tempDir, stdio: "inherit" },
    );

    const templateDir = path.join(tempDir, "node_modules", "@sydx", "sympo");

    fs.cpSync(templateDir, targetDir, { recursive: true, force: false });

    execSync(verbose ? "npm install --verbose" : "npm install", {
      cwd: targetDir,
      stdio: "inherit",
    });

    console.log("Sympo initialized.");
  } catch (err) {
    console.error("Failed to install @sydx/sympo.");
    process.exit(1);
  } finally {
    fs.rmSync(tempDir, {
      recursive: true,
      force: true,
    });
  }
};

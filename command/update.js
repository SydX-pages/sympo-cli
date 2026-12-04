import fs from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { requireSympo } from "../utils/project.js";
import { confirm } from "../utils/prompt.js";
import {
  MARKER_FILE,
  PACKAGE_NAME,
  UPDATE_ENTRIES,
  buildManifest,
  compareVersions,
  hashFile,
  readMarker,
  writeMarker,
} from "../utils/template.js";

const copyFile = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};

export const update = async (args) => {
  requireSympo();

  const checkOnly = args.includes("--check");
  const yes = args.includes("--yes") || args.includes("-y");
  const marker = readMarker();

  if (!marker?.version) {
    console.error(`Cannot find ${MARKER_FILE} with a version.`);
    console.error(
      "This project was created by an older sympo-cli. Back up the project, then run `sympo init .` once to adopt version tracking.",
    );
    process.exit(1);
  }

  if (!fs.existsSync(path.join(process.cwd(), "package.json"))) {
    console.error("package.json not found. Run `sympo init` first.");
    process.exit(1);
  }

  let latest;

  try {
    latest = execSync(`npm view ${PACKAGE_NAME} version`, {
      encoding: "utf8",
    }).trim();
  } catch (err) {
    console.error(
      `Failed to check the latest ${PACKAGE_NAME} version: ${err.message}`,
    );
    process.exit(1);
  }

  console.log(`Current: ${marker.version}`);
  console.log(`Latest:  ${latest}`);

  if (compareVersions(latest, marker.version) <= 0) {
    console.log("Already up to date.");
    return;
  }

  if (checkOnly) {
    console.log("Update available.");
    return;
  }

  if (
    !yes &&
    !(await confirm(`Update ${marker.version} -> ${latest}? (y/N)`))
  ) {
    console.log("Cancelled.");
    return;
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "sympo-update-"));

  try {
    execSync(
      `npm install ${PACKAGE_NAME}@${latest} --ignore-scripts --no-audit --no-fund`,
      { cwd: tempDir, stdio: "ignore" },
    );

    const templateDir = path.join(tempDir, "node_modules", "@sydx", "sympo");
    const templatePkg = JSON.parse(
      fs.readFileSync(path.join(templateDir, "package.json"), "utf8"),
    );
    const newManifest = buildManifest(templateDir, UPDATE_ENTRIES);
    const oldManifest = marker.manifest ?? {};
    const conflicts = [];
    let updated = 0;
    let kept = 0;

    for (const [rel, newHash] of Object.entries(newManifest)) {
      const targetFile = path.join(process.cwd(), rel);
      const sourceFile = path.join(templateDir, rel);
      const oldHash = oldManifest[rel];

      if (!fs.existsSync(targetFile)) {
        copyFile(sourceFile, targetFile);
        updated++;
        continue;
      }

      const currentHash = hashFile(targetFile);

      if (currentHash === newHash) {
        continue;
      }

      // 用户没改过，安全覆盖
      if (oldHash && currentHash === oldHash) {
        copyFile(sourceFile, targetFile);
        updated++;
        continue;
      }

      // 上游没改，保留用户的自定义
      if (oldHash && oldHash === newHash) {
        kept++;
        continue;
      }

      // 双方都改了（或旧版本没有指纹），不覆盖，放到 merge 目录
      const mergeFile = path.join(
        process.cwd(),
        ".sympo",
        "merge",
        latest,
        rel,
      );

      copyFile(sourceFile, mergeFile);
      conflicts.push(rel);
    }

    // 上游删掉的文件不自动删除，避免误删用户还在引用的内容
    for (const rel of Object.keys(oldManifest)) {
      if (
        !(rel in newManifest) &&
        fs.existsSync(path.join(process.cwd(), rel))
      ) {
        kept++;
      }
    }

    // 合并依赖：保留用户额外安装的包，共享的包升到新版本
    const pkgPath = path.join(process.cwd(), "package.json");

    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

      pkg.dependencies = {
        ...(pkg.dependencies ?? {}),
        ...(templatePkg.dependencies ?? {}),
      };
      pkg.devDependencies = {
        ...(pkg.devDependencies ?? {}),
        ...(templatePkg.devDependencies ?? {}),
      };

      fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
    }

    writeMarker(process.cwd(), {
      ...marker,
      version: latest,
      manifest: newManifest,
    });

    execSync("npm install", { cwd: process.cwd(), stdio: "inherit" });

    console.log(`Updated ${updated} file(s).`);

    if (kept) {
      console.log(`Kept ${kept} locally customized or removed file(s).`);
    }

    if (conflicts.length) {
      console.log(
        `\n${conflicts.length} file(s) have local changes and were not overwritten:`,
      );

      for (const rel of conflicts) {
        console.log(`  ${rel}`);
      }

      console.log(
        `\nNew upstream versions are in .sympo/merge/${latest}/. Merge them manually.`,
      );
    }
  } catch (err) {
    console.error(`Update failed: ${err.message}`);
    process.exit(1);
  } finally {
    fs.rmSync(tempDir, {
      recursive: true,
      force: true,
    });
  }
};

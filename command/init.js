import fs from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import YAML from "yaml";
import {
  GITIGNORE,
  MARKER_FILE,
  PACKAGE_NAME,
  TEMPLATE_ENTRIES,
  UPDATE_ENTRIES,
  buildManifest,
  toProjectName,
  writeIfMissing,
  writeMarker,
} from "../utils/template.js";
import { ask, isInteractive, withPrompt } from "../utils/prompt.js";

const CONFIG_DEFAULTS = {
  server: "your-server-ip",
  username: "your-username",
  remote: "/var/www/html",
};

const promptConfig = async (projectName) =>
  withPrompt(async (rl) => {
    console.log("Configure your site (press Enter to keep the default):");

    const title = await ask(rl, "Site title", projectName);
    const configureDeploy = (
      await ask(rl, "Configure deployment now? (y/N)", "N")
    ).toLowerCase();

    if (["y", "yes"].includes(configureDeploy)) {
      const server = await ask(rl, "SSH server", CONFIG_DEFAULTS.server);
      const username = await ask(rl, "SSH username", CONFIG_DEFAULTS.username);
      const remote = await ask(rl, "Remote path", CONFIG_DEFAULTS.remote);

      return { server, username, remote, title };
    }

    return { ...CONFIG_DEFAULTS, title };
  });

export const init = async (args) => {
  const verbose = args.includes("--verbose");
  const yes = args.includes("--yes") || args.includes("-y");

  const positional = args.filter((arg) => !arg.startsWith("-"));

  const target = positional[0] ?? ".";
  const targetDir = path.resolve(target);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "sympo-"));
  const projectName = toProjectName(targetDir);
  const configPath = path.join(targetDir, "_config.yaml");
  const markerPath = path.join(targetDir, MARKER_FILE);

  // 先问完再动文件系统，Ctrl+C 不会留下半成品。
  let config = { ...CONFIG_DEFAULTS, title: projectName };

  if (!fs.existsSync(configPath) && !yes && isInteractive()) {
    config = await promptConfig(projectName);
  }

  console.log("Initializing...");

  try {
    fs.mkdirSync(targetDir, { recursive: true });

    execSync(
      verbose
        ? `npm install ${PACKAGE_NAME} --ignore-scripts --no-audit --no-fund --verbose`
        : `npm install ${PACKAGE_NAME} --ignore-scripts --no-audit --no-fund`,
      { cwd: tempDir, stdio: verbose ? "inherit" : "ignore" },
    );

    const templateDir = path.join(tempDir, "node_modules", "@sydx", "sympo");
    const templatePkg = JSON.parse(
      fs.readFileSync(path.join(templateDir, "package.json"), "utf8"),
    );

    // 1. 只拷贝用户需要拥有/自定义的源码，不拷贝 sympo 自己的 package.json、README、License
    for (const entry of TEMPLATE_ENTRIES) {
      const source = path.join(templateDir, entry);

      if (!fs.existsSync(source)) {
        console.warn(`Warning: ${entry} not found in ${PACKAGE_NAME}, skipped.`);
        continue;
      }

      fs.cpSync(source, path.join(targetDir, entry), {
        recursive: true,
        force: false,
      });
    }

    // 2. 生成博客项目自己的 package.json，而不是复用 @sydx/sympo 的
    const projectPkg = {
      name: projectName,
      version: "0.0.1",
      private: true,
      type: "module",
      engines: templatePkg.engines,
      scripts: {
        dev: "astro dev",
        build: "astro build",
        preview: "astro preview",
        astro: "astro",
      },
      dependencies: templatePkg.dependencies,
      devDependencies: templatePkg.devDependencies,
      allowScripts: templatePkg.allowScripts,
    };

    writeIfMissing(
      path.join(targetDir, "package.json"),
      `${JSON.stringify(projectPkg, null, 2)}\n`,
    );

    // 3. 生成 .gitignore（npm 发布时不会带上 sympo 仓库里的 .gitignore）
    writeIfMissing(path.join(targetDir, ".gitignore"), GITIGNORE);

    // 4. 生成 _config.yaml，把交互式回答写进去
    if (!fs.existsSync(configPath)) {
      fs.writeFileSync(configPath, `---\n${YAML.stringify(config)}`);
    }

    execSync(verbose ? "npm install --verbose" : "npm install", {
      cwd: targetDir,
      stdio: "inherit",
    });

    // 5. 记录版本和文件指纹，供 sympo update 做安全合并
    if (!fs.existsSync(markerPath)) {
      writeMarker(targetDir, {
        template: PACKAGE_NAME,
        version: templatePkg.version,
        manifest: buildManifest(targetDir, UPDATE_ENTRIES),
      });
    }

    console.log("Sympo initialized.");

    if (target !== ".") {
      console.log(`Next: cd ${target} && sympo server`);
    } else {
      console.log("Next: sympo server");
    }
  } catch (err) {
    console.error(`Failed to initialize Sympo: ${err.message}`);

    if (verbose) {
      console.error(err);
    }

    process.exit(1);
  } finally {
    fs.rmSync(tempDir, {
      recursive: true,
      force: true,
    });
  }
};

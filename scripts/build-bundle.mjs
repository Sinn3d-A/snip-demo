#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = resolve(__dirname, "..");
const pushEnabled = process.argv.includes("--push");
const isWindows = process.platform === "win32";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || repoRoot,
    stdio: options.capture ? "pipe" : "inherit",
    encoding: "utf8",
    shell: options.shell ?? false,
  });

  if (result.error) {
    throw new Error(`${command} ${args.join(" ")} failed: ${result.error.message}`);
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed with code ${result.status}`);
  }

  return result;
}

function hasStagedChanges(cwd) {
  const result = spawnSync("git", ["diff", "--cached", "--quiet"], {
    cwd,
    stdio: "ignore",
    shell: false,
  });

  return result.status === 1;
}

function writeBundleFiles(bundleDir) {
  const bundlePackage = {
    name: "snip-bundle",
    version: "1.0.0",
    private: true,
    scripts: {
      start: "bun server.js",
    },
  };

  writeFileSync(join(bundleDir, ".env"), "PUBLIC_DIR=./public\n", "utf8");
  writeFileSync(join(bundleDir, "package.json"), `${JSON.stringify(bundlePackage, null, 2)}\n`, "utf8");
  writeFileSync(
    join(bundleDir, "Dockerfile"),
    [
      "FROM oven/bun:1-alpine",
      "WORKDIR /app",
      "COPY . .",
      "ENV PORT=3000",
      "EXPOSE 3000",
      "CMD [\"bun\", \"server.js\"]",
      "",
    ].join("\n"),
    "utf8"
  );
  writeFileSync(
    join(bundleDir, ".dockerignore"),
    [
      ".git",
      "node_modules",
      "npm-debug.log",
      "bun.lockb",
      "*.local",
      "",
    ].join("\n"),
    "utf8"
  );
  writeFileSync(
    join(bundleDir, "railway.json"),
    `${JSON.stringify({ $schema: "https://railway.app/railway.schema.json", build: { builder: "DOCKERFILE" } }, null, 2)}\n`,
    "utf8"
  );
}

function assembleBundle() {
  const backendDir = join(repoRoot, "backend");
  const frontendDir = join(repoRoot, "frontend");
  const cliDir = join(repoRoot, "cli");
  const bundleDir = join(repoRoot, "bundle");

  run("git", ["submodule", "update", "--init", "--remote", "backend", "frontend", "cli"], { cwd: repoRoot });

  run("npm", ["install", "--no-audit", "--no-fund"], { cwd: frontendDir, shell: isWindows });
  run("npx", ["ng", "build"], { cwd: frontendDir, shell: isWindows });

  const browserOutput = join(frontendDir, "dist", "snip-frontend", "browser", "index.html");
  if (!existsSync(browserOutput)) {
    throw new Error(`Missing Angular build output: ${browserOutput}`);
  }

  mkdirSync(bundleDir, { recursive: true });
  rmSync(join(bundleDir, "public"), { recursive: true, force: true });

  cpSync(join(backendDir, "server.js"), join(bundleDir, "server.js"));
  cpSync(join(cliDir, "cli.js"), join(bundleDir, "cli.js"));
  cpSync(join(frontendDir, "dist", "snip-frontend", "browser"), join(bundleDir, "public"), { recursive: true });

  writeBundleFiles(bundleDir);
}

function commitBundleIfNeeded() {
  const bundleDir = join(repoRoot, "bundle");

  run("git", ["add", "-A"], { cwd: bundleDir });
  if (!hasStagedChanges(bundleDir)) {
    console.log("bundle: unchanged, nothing to commit");
    if (pushEnabled) {
      run("git", ["push", "origin", "HEAD:bundle"], { cwd: bundleDir });
    }
    return false;
  }

  run("git", ["commit", "-m", "Rebuild bundle artifacts"], { cwd: bundleDir });
  if (pushEnabled) {
    run("git", ["push", "origin", "HEAD:bundle"], { cwd: bundleDir });
  }

  return true;
}

function bumpSuperprojectPointerIfNeeded() {
  run("git", ["add", "bundle"], { cwd: repoRoot });
  if (!hasStagedChanges(repoRoot)) {
    console.log("main: bundle pointer unchanged");
    if (pushEnabled) {
      run("git", ["push", "origin", "main"], { cwd: repoRoot });
    }
    return false;
  }

  run("git", ["commit", "-m", "Bump bundle submodule"], { cwd: repoRoot });
  if (pushEnabled) {
    run("git", ["push", "origin", "main"], { cwd: repoRoot });
  }

  return true;
}

function main() {
  console.log(`build-bundle: starting (push=${pushEnabled})`);
  assembleBundle();
  const bundleChanged = commitBundleIfNeeded();
  const pointerChanged = bumpSuperprojectPointerIfNeeded();

  if (!bundleChanged && !pointerChanged) {
    console.log("build-bundle: no-op");
  }
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

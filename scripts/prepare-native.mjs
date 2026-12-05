#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";

const args = new Set(process.argv.slice(2));
const platform = args.has("--ios") ? "ios" : "android";
const mobileDir = path.resolve("apps/mobile");

console.log(`Running Expo CNG prebuild for ${platform} in ${mobileDir}...`);
execFileSync(
  "pnpm",
  ["exec", "expo", "prebuild", "--platform", platform, "--no-install", "--clean"],
  {
    cwd: mobileDir,
    stdio: "inherit",
    env: process.env,
  },
);

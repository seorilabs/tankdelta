#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

/**
 * Stamps a newly cloned app repo from starter-template-ad-app.
 * Usage:
 *   pnpm run init:app -- --slug cutlist-offcut --name "CutList & Offcut" --package com.seorilabs.cutlistoffcut
 */
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      out[arg.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const slug = args.slug;
const name = args.name;
const pkg = args.package;

if (!slug || !name || !pkg) {
  console.error(
    'Usage: pnpm run init:app -- --slug <kebab-slug> --name "<Display Name>" --package <com.seorilabs.app>',
  );
  process.exit(2);
}

if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error(`Invalid --slug (use lowercase kebab-case): ${slug}`);
  process.exit(2);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(pkg)) {
  console.error(`Invalid --package: ${pkg}`);
  process.exit(2);
}

const replaceInFile = (relPath, replacements) => {
  const full = path.resolve(relPath);
  let text = fs.readFileSync(full, "utf8");
  for (const [from, to] of replacements) {
    text = text.replaceAll(from, to);
  }
  fs.writeFileSync(full, text, "utf8");
};

replaceInFile("package.json", [["seorilabs-starter-template-ad-app", slug]]);
replaceInFile("apps/mobile/app.config.ts", [
  ['"AdApp Starter"', JSON.stringify(name)],
  ['"ad-app-starter"', JSON.stringify(slug)],
  ['"com.seorilabs.adappstarter"', JSON.stringify(pkg)],
]);
replaceInFile("apps/mobile/.env.example", [
  ["AdApp Starter", name],
  ["ad-app-starter", slug],
  ["com.seorilabs.adappstarter", pkg],
]);

const playExample = JSON.parse(
  fs.readFileSync(path.resolve("play-store/google-play.config.example.json"), "utf8"),
);
playExample.packageName = pkg;
playExample.appName.en = name;
fs.writeFileSync(
  path.resolve("play-store/google-play.config.json"),
  `${JSON.stringify(playExample, null, 2)}\n`,
  "utf8",
);

console.log(`Initialized app "${name}" (${slug} / ${pkg}).`);
console.log("Next: replace starter icons/splash, build a distinct product UI, and resolve docs/ + play-store/.");

#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

/**
 * Public-repo hygiene gate:
 * Prevents leaking signing keys, service accounts, Firebase credentials,
 * or unsafe CI runner / secret-inheritance rules into public repositories.
 */
const ROOT = process.cwd();
const IGNORED_DIRS = new Set([".git", "node_modules", ".expo", "dist", "coverage"]);

const FORBIDDEN_FILENAMES = [
  /\.jks$/i,
  /\.keystore$/i,
  /\.p12$/i,
  /\.p8$/i,
  /\.mobileprovision$/i,
  /^key\.properties$/i,
  /^google-services\.json$/i,
  /^GoogleService-Info\.plist$/i,
  /service-account.*\.json$/i,
];

const SECRET_PATTERNS = [
  /BEGIN [A-Z ]*PRIVATE KEY/,
  /AIza[A-Za-z0-9_-]{35}/,
  /ghp_[A-Za-z0-9]{36}/,
];

let errors = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full);

    if (entry.isDirectory()) {
      walk(full);
      continue;
    }

    for (const pattern of FORBIDDEN_FILENAMES) {
      if (pattern.test(entry.name)) {
        console.error(`Forbidden secret/signing artifact in public repo: ${rel}`);
        errors += 1;
      }
    }

    if (rel === "scripts/check_public_hygiene.mjs") {
      continue;
    }

    const stat = fs.statSync(full);
    if (stat.size > 1_000_000) {
      continue;
    }

    const content = fs.readFileSync(full, "utf8");
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        console.error(`Possible secret pattern found in ${rel}`);
        errors += 1;
      }
    }

    if (rel.startsWith(".github/workflows/") && rel.endsWith(".yml")) {
      if (/secrets:\s*inherit/.test(content)) {
        console.error(`Forbidden "secrets: inherit" in workflow: ${rel}`);
        errors += 1;
      }
      if (/runs-on:\s*seorilabs-/.test(content)) {
        console.error(
          `Workflow ${rel} hardcodes self-hosted ARC runner; public repos must fall back to ubuntu-latest.`,
        );
        errors += 1;
      }
    }
  }
}

walk(ROOT);

if (errors > 0) {
  console.error(`Public repo hygiene check failed with ${errors} error(s).`);
  process.exit(1);
}

console.log("Public repo hygiene check passed.");

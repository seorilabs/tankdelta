#!/usr/bin/env bash
set -euo pipefail

required_files=(
  "README.md"
  "AGENTS.md"
  "docs/01-planning/product-spec.md"
  "docs/01-planning/release-targets.md"
  "docs/03-architecture/ad-monetization.md"
  "docs/05-markets/google-play.md"
  "docs/05-markets/analytics-and-firebase.md"
  "docs/06-release/release-checklist.md"
  "play-store/google-play.config.example.json"
  "play-store/locales/en-US.json"
)

for file in "${required_files[@]}"; do
  if [ ! -f "${file}" ]; then
    echo "Missing required doc or metadata file: ${file}" >&2
    exit 1
  fi
done

echo "Docs source-of-truth structure check passed."

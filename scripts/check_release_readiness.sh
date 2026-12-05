#!/usr/bin/env bash
set -euo pipefail

blockers=0

required_files=(
  "docs/01-planning/product-spec.md"
  "docs/01-planning/release-targets.md"
  "docs/05-markets/google-play.md"
  "docs/06-release/release-checklist.md"
  "play-store/google-play.config.json"
)

for file in "${required_files[@]}"; do
  if [ ! -f "${file}" ]; then
    echo "Missing release file: ${file}" >&2
    blockers=1
  fi
done

if [ -f "play-store/google-play.config.json" ]; then
  if grep -nE "확정 필요|TBD|TODO|com\.seorilabs\.adappstarter" "${required_files[@]}"; then
    echo "Unresolved template placeholders remain before release." >&2
    blockers=1
  fi
fi

if [ "${blockers}" -ne 0 ]; then
  exit 1
fi

echo "Release readiness check passed."

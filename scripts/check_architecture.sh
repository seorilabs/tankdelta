#!/usr/bin/env bash
set -euo pipefail

scan_paths=(
  "packages/product-core/src"
  "packages/product-core/tests"
)

for path in "${scan_paths[@]}"; do
  if [ ! -d "${path}" ]; then
    echo "Missing architecture scan path: ${path}" >&2
    exit 1
  fi
done

forbidden_pattern='(from|import|require|extends)\s+.*(react-native|@react-native|expo|firebase|Firebase|firestore|Firestore|AppsInToss|Toss|StoreKit|BillingClient|AdMob|NativeModules|AsyncStorage|google-mobile-ads)'

if grep -rnE "${forbidden_pattern}" "${scan_paths[@]}"; then
  echo "Architecture boundary violation found in packages/product-core." >&2
  exit 1
fi

echo "Architecture boundary check passed."

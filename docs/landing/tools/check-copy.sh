#!/usr/bin/env bash
# Fails if landing copy contains em dashes, en dashes, or banned words.
# Usage: tools/check-copy.sh [paths...]   (defaults to the landing folders)
set -uo pipefail
paths=("$@")
if [[ ${#paths[@]} -eq 0 ]]; then
  paths=(content components/landing "app/(marketing)")
fi

status=0
if grep -rnE $'\xe2\x80\x94|\xe2\x80\x93' "${paths[@]}" 2>/dev/null; then
  echo "Found em or en dashes above. Use a period, comma or the word 'to'."
  status=1
fi

banned='\b(leverage[sd]?|leveraging|seamless(ly)?|robust|unlock(s|ed|ing)?|ecosystems?|synerg(y|ies)|transformative|innovative|cutting-edge|comprehensive|dynamic|bespoke|revolutioni[sz]e|supercharge|empower(s|ing)?|game-changer|next-gen|AI-powered)\b'
if grep -rniE "$banned" "${paths[@]}" --include='*.ts' --include='*.tsx' --include='*.md' --include='*.mdx' --include='*.json' 2>/dev/null; then
  echo "Found banned words above. Rewrite in plain language."
  status=1
fi

[[ $status -eq 0 ]] && echo "Copy check passed."
exit $status

#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
if (($# != 0)); then
  printf 'dist failed: output is fixed at %s/dist; usage: ./dist.sh\n' "$ROOT" >&2
  exit 1
fi
# Validate checked-in loot projections before touching a build number or output directory.
python3 "$ROOT/scripts/loot" check
exec "$ROOT/package.sh" dist

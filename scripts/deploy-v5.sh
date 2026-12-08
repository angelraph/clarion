#!/bin/sh
# Deploys the Guaranteed Fairness generation to Onyx, in import order, then
# allowlists the new realms in the registry so their usage is counted.
#   scripts/deploy-v5.sh            everything
#   scripts/deploy-v5.sh realms     just the realms
#   scripts/deploy-v5.sh allowlist  just the registry calls
set -e
. "$(dirname "$0")/env.sh"
need_pass
BASE="gno.land/r/${ADDR}/clarion"

deploy() {
  echo "=== deploying $1 ==="
  printf '%s\n' "$PASS" | gnokey maketx addpkg \
    -pkgpath "$1" -pkgdir "$2" \
    -gas-fee 5000000ugnot -gas-wanted 80000000 \
    -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin -broadcast "$KEY"
  echo
}

call() {
  echo "=== calling $1.$2($3) ==="
  printf '%s\n' "$PASS" | gnokey maketx call \
    -pkgpath "$1" -func "$2" -args "$3" \
    -gas-fee 1000000ugnot -gas-wanted 10000000 \
    -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin -broadcast "$KEY"
  echo
}

step="${1:-all}"

if [ "$step" = all ] || [ "$step" = realms ]; then
  deploy "$BASE/beacon/v5" "$ROOT/r/clarion/beacon_v5"
  deploy "$BASE/oracle/v3" "$ROOT/r/clarion/oracle_v3"
  deploy "$BASE/settle" "$ROOT/r/clarion/settle"
  deploy "$BASE/audit" "$ROOT/r/clarion/audit"
fi

if [ "$step" = all ] || [ "$step" = allowlist ]; then
  call "$BASE/registry" AddRecorder "$BASE/beacon/v5"
  call "$BASE/registry" AddRecorder "$BASE/settle"
fi

echo "DEPLOY_V5_DONE"

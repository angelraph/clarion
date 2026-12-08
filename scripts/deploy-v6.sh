#!/bin/sh
# Deploys the fixes from the hostile review: beacon v6 (withheld bonds are
# burned), oracle v4 (slash pays the reporter 10%, burns the rest; GetPriceAt
# checks sample freshness), and settle v2 and audit v2, which point at them.
# Then allowlists beacon v6 and settle v2 in the registry.
#   scripts/deploy-v6.sh            everything
#   scripts/deploy-v6.sh realms     just the realms
#   scripts/deploy-v6.sh allowlist  just the registry calls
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
  deploy "$BASE/beacon/v6" "$ROOT/r/clarion/beacon_v6"
  deploy "$BASE/oracle/v4" "$ROOT/r/clarion/oracle_v4"
  deploy "$BASE/settle/v2" "$ROOT/r/clarion/settle_v2"
  deploy "$BASE/audit/v2" "$ROOT/r/clarion/audit_v2"
fi

if [ "$step" = all ] || [ "$step" = allowlist ]; then
  call "$BASE/registry" AddRecorder "$BASE/beacon/v6"
  call "$BASE/registry" AddRecorder "$BASE/settle/v2"
fi

echo "DEPLOY_V6_DONE"

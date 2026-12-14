#!/bin/sh
# Deploys Clarion's current generation to Gno.land mainnet (gnoland-1), at
# the same paths as on testnet, with the same key, as the hackathon requires.
#
#   scripts/deploy-mainnet.sh check      no password: balance and what's already deployed
#   scripts/deploy-mainnet.sh simulate   signs and simulates each deploy, sends nothing
#   scripts/deploy-mainnet.sh            deploys whatever is missing, then the registry allowlist
#   scripts/deploy-mainnet.sh allowlist  the registry allowlist, once the registry is enabled
#   scripts/deploy-mainnet.sh demos      the dice and market demos (sends them for review too)
#   scripts/deploy-mainnet.sh audit      audit v2, once FairDrop and Tavern21 are on mainnet
#
# Mainnet reviews every new package before enabling it (status at
# https://gpas.gno.land). A package in review is not queryable yet, so DON'T
# rerun the full deploy while packages are pending: it would send them again.
# Mainnet package paths are permanent, so anything already there is skipped.
# Every deploy locks a storage deposit (100 ugnot per byte); -max-deposit caps it.
set -e
export CLARION_CHAINID="${CLARION_CHAINID:-gnoland-1}"
export CLARION_REMOTE="${CLARION_REMOTE:-https://rpc.gno.land:443}"
. "$(dirname "$0")/env.sh"
case "${1:-all}" in check) ;; *) need_pass ;; esac

P="gno.land/p/${ADDR}/clarion"
R="gno.land/r/${ADDR}/clarion"
# Mainnet's minimum is 1 ugnot per 1000 gas; these leave room to spare.
ADDPKG_GAS=100000000; ADDPKG_FEE=200000ugnot
CALL_GAS=20000000;    CALL_FEE=50000ugnot
MAX_DEPOSIT="${CLARION_MAX_DEPOSIT:-20000000ugnot}"   # 20 GNOT per package at most

# path:dir, in dependency order
CORE="
$P/types:p/clarion/types
$P/beacon:p/clarion/beacon
$R/registry:r/clarion/registry
$R/beacon/v6:r/clarion/beacon_v6
$R/oracle/v4:r/clarion/oracle_v4
$R/settle/v2:r/clarion/settle_v2
"
# Consumer demos: they import beacon v6 and settle v2. Mainnet accepts them
# while those are still in review; they are enabled after them.
DEMOS="
$R/demo/dice/v5:r/clarion/demo/dice_v5
$R/demo/resolver/v2:r/clarion/demo/resolver_v2
"
AUDIT_DEPS="gno.land/r/g1k6cl2huxpps9fxls8tqyxknvl7fgq9hua3f2yt/fairdrop gno.land/p/g1k6cl2huxpps9fxls8tqyxknvl7fgq9hua3f2yt/fairness gno.land/r/g10vml6stzfd36aggmqwaz7w5sy3j998f8kmtdje/tavern/v1 gno.land/p/g10vml6stzfd36aggmqwaz7w5sy3j998f8kmtdje/fairness"

exists() { gnokey query vm/qfile -data "$1" -remote "$REMOTE" > /dev/null 2>&1; }

balance() {
  gnokey query "auth/accounts/$ADDR" -remote "$REMOTE" 2>&1 | sed -n 's/.*"coins": *"\([0-9]*\)ugnot".*/\1/p' | head -1
}

addpkg() { # path dir mode(only|test)
  printf '%s\n' "$PASS" | gnokey maketx addpkg -pkgpath "$1" -pkgdir "$ROOT/$2" \
    -gas-wanted "$ADDPKG_GAS" -gas-fee "$ADDPKG_FEE" -max-deposit "$MAX_DEPOSIT" -simulate "$3" \
    -chainid "$CHAINID" -remote "$REMOTE" -insecure-password-stdin -broadcast "$KEY" 2>&1 \
    > "$ROOT/.addpkg.log" || true
  if grep -q "OK!" "$ROOT/.addpkg.log"; then
    grep -E "OK!|GAS USED|STORAGE|TOTAL TX COST|HEIGHT" "$ROOT/.addpkg.log"
  else
    # Show gnokey's whole answer, so the reason for a refusal isn't filtered out.
    grep -v "^ *[0-9]* */__w/\|^panic\|/usr/local/go/" "$ROOT/.addpkg.log" | head -40
  fi
  rm -f "$ROOT/.addpkg.log"
}

call() { # path func arg
  printf '%s\n' "$PASS" | gnokey maketx call -pkgpath "$1" -func "$2" -args "$3" \
    -gas-wanted "$CALL_GAS" -gas-fee "$CALL_FEE" -max-deposit 2000000ugnot \
    -chainid "$CHAINID" -remote "$REMOTE" -insecure-password-stdin -broadcast "$KEY" 2>&1 \
    | grep -E "OK!|GAS USED|STORAGE|TOTAL TX COST|rror|panic" || true
}

each_core() { # fn [list]
  printf '%s\n' "${2:-$CORE}" | while IFS=: read -r path dir; do
    if [ -n "$path" ]; then "$1" "$path" "$dir"; fi
  done
}

show_one() { if exists "$1"; then echo "  deployed  $1"; else echo "  missing   $1"; fi; }
sim_one() {
  if exists "$1"; then echo "=== $1 is already on mainnet, skipping"; return; fi
  echo "=== simulating $1"; addpkg "$1" "$2" only
}
deploy_one() {
  if exists "$1"; then echo "=== $1 is already on mainnet, skipping"; return; fi
  echo "=== deploying $1"
  out=$(addpkg "$1" "$2" test); printf '%s\n' "$out"
  printf '%s' "$out" | grep -q "OK!" || { echo "Deploy of $1 failed; stopping. Nothing after it was sent." >&2; exit 1; }
}

step="${1:-all}"
echo "network $CHAINID via $REMOTE, key $KEY ($ADDR)"
echo "balance $(balance)ugnot"

case "$step" in
  check)
    each_core show_one
    each_core show_one "$DEMOS"
    show_one "$R/audit/v2"
    echo "audit v2 needs these on mainnet first:"
    for d in $AUDIT_DEPS; do show_one "$d"; done
    ;;
  simulate)
    each_core sim_one
    each_core sim_one "$DEMOS"
    ;;
  all)
    each_core deploy_one
    echo "=== registry allowlist"
    call "$R/registry" AddRecorder "$R/beacon/v6"
    call "$R/registry" AddRecorder "$R/settle/v2"
    echo "balance after: $(balance)ugnot"
    echo "DEPLOY_MAINNET_DONE"
    ;;
  allowlist)
    # Mainnet holds new packages for review (https://gpas.gno.land) before
    # enabling them, so the allowlist calls at the end of a deploy fail until
    # the registry is live. Rerun just these once it is.
    exists "$R/registry" || { echo "The registry isn't enabled on mainnet yet; see https://gpas.gno.land" >&2; exit 1; }
    call "$R/registry" AddRecorder "$R/beacon/v6"
    call "$R/registry" AddRecorder "$R/settle/v2"
    echo "DEPLOY_MAINNET_ALLOWLIST_DONE"
    ;;
  demos)
    each_core deploy_one "$DEMOS"
    echo "balance after: $(balance)ugnot"
    echo "DEPLOY_MAINNET_DEMOS_DONE"
    ;;
  audit)
    for d in $AUDIT_DEPS; do exists "$d" || { echo "Not on mainnet yet: $d. Audit v2 can't deploy until it is." >&2; exit 1; }; done
    deploy_one "$R/audit/v2" r/clarion/audit_v2
    echo "DEPLOY_MAINNET_AUDIT_DONE"
    ;;
  *) echo "Unknown step: $step" >&2; exit 1 ;;
esac

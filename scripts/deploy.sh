#!/bin/sh
# Deploys the first generation of Clarion (shared packages, registry, beacon v1,
# oracle v1, demo realms). The current generation is in deploy-v5.sh.
set -e
. "$(dirname "$0")/env.sh"
need_pass

deploy() {
  echo "=== deploying $1 ==="
  printf '%s\n' "$PASS" | gnokey maketx addpkg \
    -pkgpath "$1" -pkgdir "$2" \
    -gas-fee 3000000ugnot -gas-wanted 50000000 \
    -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin -broadcast "$KEY"
  echo
}

deploy "gno.land/p/${ADDR}/clarion/types" "$ROOT/p/clarion/types"
deploy "gno.land/p/${ADDR}/clarion/beacon" "$ROOT/p/clarion/beacon"
deploy "gno.land/p/${ADDR}/clarion/feed" "$ROOT/p/clarion/feed"
deploy "gno.land/r/${ADDR}/clarion/registry" "$ROOT/r/clarion/registry"
deploy "gno.land/r/${ADDR}/clarion/beacon" "$ROOT/r/clarion/beacon"
deploy "gno.land/r/${ADDR}/clarion/oracle" "$ROOT/r/clarion/oracle"
deploy "gno.land/r/${ADDR}/clarion/demo/dice" "$ROOT/r/clarion/demo/dice"
deploy "gno.land/r/${ADDR}/clarion/demo/resolver" "$ROOT/r/clarion/demo/resolver"

echo "ALL DEPLOYS COMPLETE"

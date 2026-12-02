#!/bin/sh
set -e
export PATH="$HOME/.gno/bin:$PATH"

KEY="clarion-deployer"
CHAINID="onyx-1"
REMOTE="https://rpc.onyx.testnets.gno.land:443"
ADDR="g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t"
ROOT="/mnt/c/Users/Admin/Desktop/Taven/clearcast"

deploy() {
  local pkgpath="$1"
  local pkgdir="$2"
  echo "=== deploying $pkgpath ==="
  printf "\n" | gnokey maketx addpkg \
    -pkgpath "$pkgpath" \
    -pkgdir "$pkgdir" \
    -gas-fee 10000000ugnot -gas-wanted 50000000 \
    -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin \
    -broadcast \
    "$KEY"
  echo "=== done $pkgpath ==="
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

#!/bin/sh
set -e
export PATH="$HOME/.gno/bin:$PATH"

KEY="clearcast-deployer"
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

deploy "gno.land/p/${ADDR}/clearcast/types" "$ROOT/p/clearcast/types"
deploy "gno.land/p/${ADDR}/clearcast/beacon" "$ROOT/p/clearcast/beacon"
deploy "gno.land/p/${ADDR}/clearcast/feed" "$ROOT/p/clearcast/feed"
deploy "gno.land/r/${ADDR}/clearcast/registry" "$ROOT/r/clearcast/registry"
deploy "gno.land/r/${ADDR}/clearcast/beacon" "$ROOT/r/clearcast/beacon"
deploy "gno.land/r/${ADDR}/clearcast/oracle" "$ROOT/r/clearcast/oracle"
deploy "gno.land/r/${ADDR}/clearcast/demo/dice" "$ROOT/r/clearcast/demo/dice"
deploy "gno.land/r/${ADDR}/clearcast/demo/resolver" "$ROOT/r/clearcast/demo/resolver"

echo "ALL DEPLOYS COMPLETE"

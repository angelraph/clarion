#!/bin/sh
set -u
export GNOROOT="$HOME/.gno/src"
export PATH="$HOME/.gno/bin:$PATH"
cd "$(dirname "$0")/.." || exit 1

# r/clarion/audit imports other teams' realms deployed on Onyx (FairDrop,
# Tavern21). Fetch them from the Onyx RPC so lint and tests can resolve them.
ONYX_RPC="https://rpc.onyx.testnets.gno.land:443"
for a in r/clarion/audit r/clarion/audit_v2; do
  (cd "$a" && gno mod download -remote-overrides "gno.land=$ONYX_RPC") || exit 1
done

root="$(pwd)"
fail=0
for d in $(find . -name node_modules -prune -o -name gnomod.toml -print | xargs -n1 dirname | sort); do
  echo "=== lint: $d ==="
  (cd "$root/$d" && gno lint .) || fail=1
done

for d in $(find . -name node_modules -prune -o -name gnomod.toml -print | xargs -n1 dirname | sort); do
  echo "=== test: $d ==="
  (cd "$root/$d" && gno test -v .) || fail=1
done

echo "ALL_DONE exit=$fail"

#!/bin/sh
set -u
export GNOROOT="$HOME/.gno/src"
export PATH="$HOME/.gno/bin:$PATH"
cd /mnt/c/Users/Admin/Desktop/Taven/clearcast || exit 1

root="$(pwd)"
fail=0
for d in $(find . -name gnomod.toml -exec dirname {} \; | sort); do
  echo "=== lint: $d ==="
  (cd "$root/$d" && gno lint .) || fail=1
done

for d in $(find . -name gnomod.toml -exec dirname {} \; | sort); do
  echo "=== test: $d ==="
  (cd "$root/$d" && gno test -v .) || fail=1
done

echo "ALL_DONE exit=$fail"

# Shared settings for the deploy scripts. Sourced, not run.
# The key password is never stored in the repo: export it before deploying.
#   export CLARION_KEY_PASS='...'

export PATH="$HOME/.gno/bin:$PATH"

KEY="${CLARION_KEY:-clarion-deployer}"
CHAINID="${CLARION_CHAINID:-onyx-1}"
REMOTE="${CLARION_REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
ADDR="${CLARION_ADDR:-g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0}"

# Repo root, whichever script sourced this file.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

need_pass() {
  if [ -z "${CLARION_KEY_PASS:-}" ]; then
    echo "Set CLARION_KEY_PASS to the password of key '$KEY' first." >&2
    exit 1
  fi
  PASS="$CLARION_KEY_PASS"
}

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
    if [ -t 0 ]; then
      # Ask once, without echoing what's typed.
      # stty can fail when WSL is launched from PowerShell; the scripts run
      # with set -e, so it must never be fatal (it used to exit silently here).
      if stty -echo 2>/dev/null; then hidden=1; else hidden=0; fi
      if [ "$hidden" = 1 ]; then
        printf "Password for key '%s' (hidden): " "$KEY" >&2
      else
        printf "Password for key '%s' (will show as you type): " "$KEY" >&2
      fi
      read -r CLARION_KEY_PASS || true
      [ "$hidden" = 1 ] && stty echo 2>/dev/null || true
      printf '\n' >&2
    fi
  fi
  if [ -z "${CLARION_KEY_PASS:-}" ]; then
    echo "No password given for key '$KEY'. Set CLARION_KEY_PASS or run this in a terminal." >&2
    exit 1
  fi
  PASS="$CLARION_KEY_PASS"
}

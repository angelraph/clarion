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

# Prints "ok" if $1 unlocks the key, "bad" if it doesn't, "unknown" if the
# check couldn't tell (network down). Signs a 1-gas self-send in simulate-only
# mode: it can never be committed, so it costs nothing.
pass_state() {
  out=$(printf '%s\n' "$1" | gnokey maketx send -send 1ugnot -to "$ADDR" \
    -gas-fee 1ugnot -gas-wanted 1 -simulate only -broadcast \
    -chainid "$CHAINID" -remote "$REMOTE" -insecure-password-stdin "$KEY" 2>&1 || true)
  case "$out" in
    *"invalid account password"*) echo bad ;;
    *"out of gas"*|*"insufficient"*|*"OK!"*|*"gas"*) echo ok ;;
    *) echo unknown ;;
  esac
}

ask_pass() {
  # stty can fail when WSL is launched from PowerShell; the scripts run
  # with set -e, so it must never be fatal.
  if stty -echo 2>/dev/null; then hidden=1; else hidden=0; fi
  if [ "$hidden" = 1 ]; then
    printf "Password for key '%s' (hidden): " "$KEY" >&2
  else
    printf "Password for key '%s' (will show as you type): " "$KEY" >&2
  fi
  CLARION_KEY_PASS=""
  read -r CLARION_KEY_PASS || true
  [ "$hidden" = 1 ] && stty echo 2>/dev/null || true
  printf '\n' >&2
  # Terminals on Windows can send Enter as \r\n; the \r is not part of the password.
  CLARION_KEY_PASS=$(printf '%s' "$CLARION_KEY_PASS" | tr -d '\r')
}

need_pass() {
  tries=0
  while :; do
    if [ -z "${CLARION_KEY_PASS:-}" ]; then
      if [ -t 0 ]; then ask_pass; fi
    fi
    if [ -z "${CLARION_KEY_PASS:-}" ]; then
      echo "No password given for key '$KEY'. Set CLARION_KEY_PASS or run this in a terminal." >&2
      exit 1
    fi
    state=$(pass_state "$CLARION_KEY_PASS")
    if [ "$state" != bad ]; then
      [ "$state" = unknown ] && echo "(couldn't check the password against the network; going ahead)" >&2
      break
    fi
    tries=$((tries + 1))
    echo "That password doesn't unlock key '$KEY'." >&2
    if [ ! -t 0 ] || [ "$tries" -ge 3 ]; then
      echo "Stopping. Nothing was sent." >&2
      exit 1
    fi
    CLARION_KEY_PASS=""
  done
  echo "Password OK." >&2
  PASS="$CLARION_KEY_PASS"
}

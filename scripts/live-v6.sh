#!/bin/sh
# Puts real activity on the v6 generation, so every page has something live:
#
#   round A  an honest beacon v6 round: alice and the deployer join and reveal
#   round B  the same, plus bob, who joins and stays silent: his bond is burned
#   feed     alice, bob and the deployer stake 10 GNOT each on oracle v4 and
#            report GNOT/USD (a demo feed run by our own test wallets)
#   settle   settle v2 resolves "GNOT/USD >= price" at the feed's block
#   audit    audit v2 re-checks both rounds, the resolution, FairDrop and Tavern21
#
# Uses the gnokey keys clarion-deployer, clarion-alice and clarion-bob, which
# share one password (asked once, or read from CLARION_KEY_PASS).
#
#   scripts/live-v6.sh            everything, about 10 minutes
#   scripts/live-v6.sh <step>     one step: fund open join reveal fulfill feed settle audit show
#   scripts/live-v6.sh check      no password, no transactions: checks keys, balances and maths
#   scripts/live-v6.sh again      closes rounds left open by an interrupted run, then runs everything
#
# Each step saves what the next one needs in .live-v6/state, so if something
# stops halfway, run the remaining steps by name.
set -e
. "$(dirname "$0")/env.sh"
case "${1:-all}" in check|show) ;; *) need_pass ;; esac

BASE="gno.land/r/${ADDR}/clarion"
BEACON="$BASE/beacon/v6"
ORACLE="$BASE/oracle/v4"
SETTLE="$BASE/settle/v2"
AUDIT="$BASE/audit/v2"
ALICE="${CLARION_ALICE:-clarion-alice}"
BOB="${CLARION_BOB:-clarion-bob}"
SYMBOL="GNOT/USD"
STAKE_AT_RISK=900000   # 0.9 GNOT rides on each round; the 1 GNOT bond exceeds it
REWARD=200000          # 0.2 GNOT split among each round's honest revealers
ATTEST_STAKE=10000000  # oracle v4 MinStake
GAS_FEE="${CLARION_GAS_FEE:-2000000ugnot}"

STATE_DIR="$ROOT/.live-v6"
STATE="$STATE_DIR/state"
mkdir -p "$STATE_DIR"
touch "$STATE"

# ---------- helpers ----------

save() { grep -v "^$1=" "$STATE" > "$STATE.tmp" || true; echo "$1=$2" >> "$STATE.tmp"; mv "$STATE.tmp" "$STATE"; }
load() { sed -n "s/^$1=//p" "$STATE" | tail -1; }
need() { v=$(load "$1"); [ -n "$v" ] || { echo "Missing $1: run the earlier steps first." >&2; exit 1; }; echo "$v"; }

addr_of() { gnokey list 2>/dev/null | awk -v k="$1" '$2==k {for(i=1;i<=NF;i++) if($i=="addr:") print $(i+1)}'; }

height() { curl -s "$REMOTE/status" | sed -n 's/.*"latest_block_height": *"\([0-9]*\)".*/\1/p'; }

# First line of a qeval answer, e.g. (3 uint64) or ("a|b|c" string)
q() { gnokey query vm/qeval -data "$1" -remote "$REMOTE" 2>&1 | sed -n 's/^data: //p' | head -1; }

# tx <key> <pkg> <func> <send or -> [args...]   prints the block height on success
tx() {
  k=$1; pkg=$2; fn=$3; send=$4; shift 4
  argflags=""
  for a in "$@"; do argflags="$argflags -args $a"; done
  sendflag=""
  [ "$send" != "-" ] && sendflag="-send $send"
  # The Onyx RPC sometimes times out. Retry those; a realm panic is final,
  # except "already joined/revealed", which means an earlier try landed.
  try=1
  while :; do
    out=$(printf '%s\n' "$PASS" | gnokey maketx call -pkgpath "$pkg" -func "$fn" $argflags $sendflag \
      -gas-fee "$GAS_FEE" -gas-wanted 40000000 -chainid "$CHAINID" -remote "$REMOTE" \
      -insecure-password-stdin -broadcast "$k" 2>&1) || true
    if printf '%s' "$out" | grep -q "OK!"; then
      printf '%s' "$out" | sed -n 's/^HEIGHT: *//p' | head -1
      return 0
    fi
    if printf '%s' "$out" | grep -qE "already (joined|revealed)"; then
      echo "  (already done on-chain, continuing)" >&2
      height
      return 0
    fi
    if printf '%s' "$out" | grep -q "clarion/" || [ "$try" -ge 5 ]; then
      echo "FAILED: $k -> $fn $*" >&2
      printf '%s\n' "$out" | grep -iE "error|panic|msg|clarion/" | head -8 >&2
      exit 1
    fi
    echo "  network hiccup on $fn, retrying ($try/4)..." >&2
    try=$((try + 1))
    sleep 15
  done
}

status_of() { q "$BEACON.GetRequest($1)" | sed 's/^("//; s/".*//' | awk -F'|' '{print $5}'; }

wait_past() {
  target=$1
  while :; do
    h=$(height)
    [ -n "$h" ] && [ "$h" -gt "$target" ] && break
    echo "  block ${h:-?}, waiting for $((target + 1)) ($((target + 1 - ${h:-0})) to go, about $(( (target + 1 - ${h:-0}) * 4 ))s)"
    sleep 20
  done
}

# Commit = sha256(len8(secret) secret len8(salt) salt), as p/clarion/beacon Combine.
new_secret() { # name: saves <name>_secret, <name>_salt, <name>_commit (base64)
  d=$(mktemp -d)
  head -c 32 /dev/urandom > "$d/secret"
  head -c 16 /dev/urandom > "$d/salt"
  { printf '\000\000\000\000\000\000\000\040'; cat "$d/secret"; printf '\000\000\000\000\000\000\000\020'; cat "$d/salt"; } \
    | openssl dgst -sha256 -binary | base64 -w0 > "$d/commit"
  save "$1_secret" "$(base64 -w0 < "$d/secret")"
  save "$1_salt" "$(base64 -w0 < "$d/salt")"
  save "$1_commit" "$(cat "$d/commit")"
  rm -rf "$d"
}

deadlines() { # id -> "commitDeadline revealDeadline"
  q "$BEACON.GetRequest($1)" | sed 's/^("//; s/".*//' | awk -F'|' '{print $2, $3}'
}

# ---------- steps ----------

step_fund() {
  bob_addr=$(addr_of "$BOB")
  [ -n "$bob_addr" ] || { echo "No gnokey key named $BOB." >&2; exit 1; }
  bal=$(gnokey query "auth/accounts/$bob_addr" -remote "$REMOTE" 2>&1 | sed -n 's/.*"coins": *"\([0-9]*\)ugnot".*/\1/p' | head -1)
  if [ "${bal:-0}" -ge 20000000 ]; then echo "== bob already has ${bal}ugnot"; return; fi
  echo "== alice sends bob 25 GNOT (bond, oracle stake and fees)"
  printf '%s\n' "$PASS" | gnokey maketx send -send 25000000ugnot -to "$bob_addr" \
    -gas-fee 1000000ugnot -gas-wanted 2000000 -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin -broadcast "$ALICE" 2>&1 | grep -E "OK!|rror" || { echo "send failed" >&2; exit 1; }
}

step_open() {
  for r in A B; do
    id=$(q "$BEACON.RequestCount()" | sed 's/^(\([0-9]*\).*/\1/')
    echo "== round $r: alice opens request #$id (0.9 GNOT at stake, 2 revealers needed)"
    tx "$ALICE" "$BEACON" Request - "$STAKE_AT_RISK" 2 > /dev/null
    save "round_$r" "$id"
    echo "== round $r: alice adds a 0.2 GNOT reward for honest revealers"
    tx "$ALICE" "$BEACON" Fund "${REWARD}ugnot" "$id" > /dev/null
  done
}

step_join() {
  a=$(need round_A); b=$(need round_B)
  for who in alice deployer; do
    k=$KEY; [ "$who" = alice ] && k=$ALICE
    for r in A B; do
      id=$(load "round_$r")
      new_secret "${r}_$who"
      echo "== round $r (#$id): $who joins with a 1 GNOT bond"
      tx "$k" "$BEACON" Join 1000000ugnot "$id" "$(load "${r}_${who}_commit")" > /dev/null
    done
  done
  new_secret "B_bob"
  echo "== round B (#$b): bob joins with a 1 GNOT bond (he will stay silent)"
  tx "$BOB" "$BEACON" Join 1000000ugnot "$b" "$(load B_bob_commit)" > /dev/null
}

step_reveal() {
  a=$(need round_A); b=$(need round_B)
  set -- $(deadlines "$b"); echo "== waiting for the commit phase to close"; wait_past "$1"
  for who in alice deployer; do
    k=$KEY; [ "$who" = alice ] && k=$ALICE
    for r in A B; do
      id=$(load "round_$r")
      echo "== round $r (#$id): $who reveals"
      tx "$k" "$BEACON" Reveal - "$id" "$(load "${r}_${who}_secret")" "$(load "${r}_${who}_salt")" > /dev/null
    done
  done
  echo "== round B (#$b): bob says nothing"
}

step_fulfill() {
  a=$(need round_A); b=$(need round_B)
  set -- $(deadlines "$b"); echo "== waiting for the reveal phase to close"; wait_past "$2"
  for r in A B; do
    id=$(load "round_$r")
    echo "== round $r (#$id): fulfil"
    tx "$ALICE" "$BEACON" Fulfill - "$id" > /dev/null
  done
  for r in A B; do echo "   round $r (#$(load "round_$r")): $(status_of "$(load "round_$r")")"; done
  if [ "$(status_of "$a")" = fulfilled ]; then
    echo "== bob re-verifies round A on-chain"
    tx "$BOB" "$BEACON" Recheck - "$a" > /dev/null
  fi
  echo "   burned so far: $(q "$BEACON.Burned()")"
}

# Closes rounds from an earlier, interrupted run (they fail openly and burn
# the silent joiners' bonds), then forgets them so new rounds can start.
step_close() {
  for r in A B; do
    id=$(load "round_$r"); [ -n "$id" ] || continue
    st=$(status_of "$id")
    if [ "$st" = fulfilled ] || [ "$st" = failed ]; then
      echo "== earlier round #$id is already $st"
    else
      set -- $(deadlines "$id"); wait_past "$2"
      echo "== closing earlier round #$id"
      tx "$ALICE" "$BEACON" Fulfill - "$id" > /dev/null
      echo "   round #$id: $(status_of "$id")"
    fi
    save "old_round_$r" "$id"
    save "round_$r" ""
  done
}

step_feed() {
  price="${CLARION_PRICE:-}"
  if [ -z "$price" ]; then
    # No market exists for test GNOT. Use the price oracle v3's feed publishes,
    # so the two generations agree.
    price=$(q "$BASE/oracle/v3.GetPrice(\"$SYMBOL\")" | sed 's/^(\([0-9]*\).*/\1/')
    # v3's feed goes stale when its attesters stop; fall back to the last
    # price it published (0.03777539 on Dec 9, 2026).
    [ -n "$price" ] && [ "$price" -gt 0 ] || price=3777539
  fi
  [ -n "$price" ] && [ "$price" -gt 0 ] || { echo "No price to report. Set CLARION_PRICE (8 decimals, e.g. 3777106 for 0.03777106)." >&2; exit 1; }
  save price "$price"
  for k in "$ALICE" "$BOB" "$KEY"; do
    kaddr=$(addr_of "$k")
    if q "$ORACLE.GetAttester(\"$kaddr\")" | grep -q "^(0 int64)" || [ -z "$(q "$ORACLE.GetAttester(\"$kaddr\")")" ]; then
      echo "== $k stakes 10 GNOT on oracle v4"
      tx "$k" "$ORACLE" Stake "${ATTEST_STAKE}ugnot" > /dev/null
    else
      echo "== $k is already staked"
    fi
  done
  for k in "$ALICE" "$BOB" "$KEY"; do
    echo "== $k reports $SYMBOL = $price"
    h=$(tx "$k" "$ORACLE" Submit - "$SYMBOL" "$price")
  done
  save feed_height "$h"
  echo "   published: $(q "$ORACLE.GetPrice(\"$SYMBOL\")")"
}

step_settle() {
  h=$(need feed_height); price=$(need price)
  wait_past "$h"
  echo "== settle v2: did $SYMBOL close at or above $price at block $h?"
  tx "$ALICE" "$SETTLE" Resolve - "$SYMBOL" "$price" "$h" > /dev/null
  n=0; while q "$SETTLE.Verify($n)" | grep -q true; do n=$((n + 1)); done
  save settle_id "$((n - 1))"
  echo "   resolution #$((n - 1)): $(q "$SETTLE.GetRecord($((n - 1)))")"
}

step_audit() {
  a=$(need round_A); b=$(need round_B)
  s=$(load settle_id)
  set -- "clarion-beacon $a" "clarion-beacon $b"
  [ -n "$s" ] && set -- "$@" "clarion-settle $s"
  set -- "$@" "fairdrop 1" "fairdrop 3" "tavern21 1" "tavern21 2" "tavern21 3" "tavern21 4" "tavern21 5"
  for t in "$@"; do
    set -- $t
    echo "== audit v2: Audit($1, $2)"
    tx "$ALICE" "$AUDIT" Audit - "$1" "$2" > /dev/null
  done
  echo "   audits recorded: $(q "$AUDIT.AuditCount()")"
}

step_show() {
  a=$(load round_A); b=$(load round_B); s=$(load settle_id)
  echo
  echo "Live now:"
  [ -n "$a" ] && echo "  honest round        https://clarion-ochre.vercel.app/verify/beacon/$a"
  [ -n "$b" ] && echo "  round with a burn   https://clarion-ochre.vercel.app/verify/beacon/$b"
  echo "  price (oracle v4)   https://clarion-ochre.vercel.app/verify/oracle/v4/GNOT/USD"
  [ -n "$s" ] && echo "  market resolution   https://clarion-ochre.vercel.app/verify/settle/$s"
  echo "  certified board     https://clarion-ochre.vercel.app/certified"
  echo "  burned so far       $(q "$BEACON.Burned()")"
}

commit_of() { # secret_b64 salt_b64 -> commit_b64
  d=$(mktemp -d)
  printf '%s' "$1" | base64 -d > "$d/secret"; printf '%s' "$2" | base64 -d > "$d/salt"
  ls=$(wc -c < "$d/secret"); lt=$(wc -c < "$d/salt")
  { printf "\\000\\000\\000\\000\\000\\000\\000\\$(printf '%03o' "$ls")"; cat "$d/secret"
    printf "\\000\\000\\000\\000\\000\\000\\000\\$(printf '%03o' "$lt")"; cat "$d/salt"; } | openssl dgst -sha256 -binary | base64 -w0
  rm -rf "$d"
}

step_check() {
  echo "== commit maths, against alice's real commit from the first v5 round"
  got=$(commit_of "+y40sQpR806fu3ZmEys501Ra4F+MDC99Q6vnos8MyA8=" "vWRacWq7K25yYGmWQoN82Q==")
  [ "$got" = "HLQFV9d0e7kyydmg3LS2b+bnWwuEqdVNnnCal0lO8jA=" ] && echo "   ok" || { echo "   MISMATCH: $got" >&2; exit 1; }
  echo "== new secrets produce a commit that matches the same maths"
  new_secret selftest
  [ "$(commit_of "$(load selftest_secret)" "$(load selftest_salt)")" = "$(load selftest_commit)" ] && echo "   ok" || { echo "   MISMATCH" >&2; exit 1; }
  echo "== chain"
  echo "   height $(height)"
  echo "   beacon v6 requests: $(q "$BEACON.RequestCount()")"
  echo "   v5 request 1 deadlines: $(deadlines_on "$BASE/beacon/v5" 1)"
  echo "   oracle v3 $SYMBOL: $(q "$BASE/oracle/v3.GetPrice(\"$SYMBOL\")")"
  echo "== keys and balances"
  for k in "$KEY" "$ALICE" "$BOB"; do
    a=$(addr_of "$k")
    bal=$(gnokey query "auth/accounts/$a" -remote "$REMOTE" 2>&1 | sed -n 's/.*"coins": *"\([0-9]*\)ugnot".*/\1/p' | head -1)
    echo "   $k ${a:-NOT FOUND} ${bal:-0}ugnot"
  done
}

deadlines_on() { q "$1.GetRequest($2)" | sed 's/^("//; s/".*//' | awk -F'|' '{print $2, $3}'; }

step="${1:-all}"
case "$step" in
  all) step_fund; step_open; step_join; step_reveal; step_fulfill; step_feed; step_settle; step_audit; step_show ;;
  again) step_close; step_fund; step_open; step_join; step_reveal; step_fulfill; step_feed; step_settle; step_audit; step_show ;;
  fund|open|join|reveal|fulfill|feed|settle|audit|show|check|close) "step_$step" ;;
  *) echo "Unknown step: $step" >&2; exit 1 ;;
esac
echo "LIVE_V6_DONE ($step)"

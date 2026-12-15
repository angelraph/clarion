#!/bin/sh
# Puts real activity on Clarion's mainnet realms (gnoland-1), with real GNOT:
#
#   fund     the deployer sends alice and bob what they need
#   propose  the deployer proposes oracle MinStake = 5 GNOT through the
#            oracle's timelocked governance (public for 600 blocks, ~34 min)
#   open     round A: alice rolls the dice demo, which opens a beacon request
#            (falls back to a plain request if the dice demo isn't enabled yet)
#            round B: alice opens a request with 0.9 GNOT at stake
#   join     alice and the deployer join both rounds; bob joins round B only
#   reveal   alice and the deployer reveal; bob stays silent
#   fulfill  round A is claimed through the dice demo, round B is fulfilled
#            and bob's 1 GNOT bond is burned; bob rechecks round A on-chain
#   execute  waits out the timelock and applies the proposal
#   feed     alice, bob and the deployer stake and report the real GNOT/USD
#            price (CoinGecko, or CLARION_PRICE with 8 decimals)
#   market   the resolver demo opens "GNOT/USD >= 0.03" and settles it through
#            settle v2 (plain settle.Resolve if the demo isn't enabled yet)
#   show     links to everything on gno.land
#
#   scripts/live-mainnet.sh check     no password, no transactions: keys, balances, realms, price
#   scripts/live-mainnet.sh           everything, about 45 minutes (most of it the timelock)
#   scripts/live-mainnet.sh <step>    one step by name
#
# Each step saves what later steps need in .live-mainnet/state, so if a run
# stops halfway, carry on with the remaining steps by name.
set -e
export CLARION_CHAINID="${CLARION_CHAINID:-gnoland-1}"
export CLARION_REMOTE="${CLARION_REMOTE:-https://rpc.gno.land:443}"
. "$(dirname "$0")/env.sh"
case "${1:-all}" in check|show) ;; *) need_pass ;; esac

BASE="gno.land/r/${ADDR}/clarion"
BEACON="$BASE/beacon/v6"
ORACLE="$BASE/oracle/v4"
SETTLE="$BASE/settle/v2"
DICE="$BASE/demo/dice/v5"
RESOLVER="$BASE/demo/resolver/v2"
ALICE="${CLARION_ALICE:-clarion-alice}"
BOB="${CLARION_BOB:-clarion-bob}"
SYMBOL="GNOT/USD"
STRIKE=3000000          # the market asks: GNOT/USD >= 0.03 ?
STAKE_AT_RISK=900000    # 0.9 GNOT rides on round B; the 1 GNOT bond exceeds it
REWARD=200000           # 0.2 GNOT for each round's honest revealers
MIN_STAKE="${CLARION_MIN_STAKE:-5000000}"   # oracle stake per attester, after the proposal
ALICE_FUND=10000000     # stake 5 + bonds 2 + rewards 0.4 + fees and deposits
BOB_FUND=7000000        # stake 5 + bond 1 + fees and deposits
# Mainnet's minimum is 1 ugnot per 1000 gas.
GAS_WANTED=30000000; GAS_FEE=50000ugnot; MAX_DEPOSIT=5000000ugnot
GNOWEB="https://gno.land"

STATE_DIR="$ROOT/.live-mainnet"
STATE="$STATE_DIR/state"
mkdir -p "$STATE_DIR"
touch "$STATE"

# ---------- helpers ----------

save() { grep -v "^$1=" "$STATE" > "$STATE.tmp" || true; echo "$1=$2" >> "$STATE.tmp"; mv "$STATE.tmp" "$STATE"; }
load() { sed -n "s/^$1=//p" "$STATE" | tail -1; }
need() { v=$(load "$1"); [ -n "$v" ] || { echo "Missing $1: run the earlier steps first." >&2; exit 1; }; echo "$v"; }

addr_of() { gnokey list 2>/dev/null | awk -v k="$1" '$2==k {for(i=1;i<=NF;i++) if($i=="addr:") print $(i+1)}'; }
bal_of() { gnokey query "auth/accounts/$1" -remote "$REMOTE" 2>&1 | sed -n 's/.*"coins": *"\([0-9]*\)ugnot".*/\1/p' | head -1; }
height() { curl -s "$REMOTE/status" | sed -n 's/.*"latest_block_height": *"\([0-9]*\)".*/\1/p'; }
exists() { gnokey query vm/qfile -data "$1" -remote "$REMOTE" > /dev/null 2>&1; }

# First line of a qeval answer, e.g. (3 uint64) or ("a|b|c" string)
# Reads retry: the public RPC drops the odd request, and an empty read
# would stop a step for no real reason.
q() {
  for _try in 1 2 3 4 5; do
    _qout=$(gnokey query vm/qeval -data "$1" -remote "$REMOTE" 2>&1 | sed -n 's/^data: //p' | head -1)
    [ -n "$_qout" ] && { printf '%s\n' "$_qout"; return 0; }
    sleep 3
  done
}
num() { sed 's/^(\(-*[0-9]*\).*/\1/'; }

# tx <key> <pkg> <func> <send or -> [args...]   prints the block height on success
tx() {
  k=$1; pkg=$2; fn=$3; send=$4; shift 4
  argflags=""
  for a in "$@"; do argflags="$argflags -args $a"; done
  sendflag=""
  [ "$send" != "-" ] && sendflag="-send $send"
  try=1
  while :; do
    out=$(printf '%s\n' "$PASS" | gnokey maketx call -pkgpath "$pkg" -func "$fn" $argflags $sendflag \
      -gas-fee "$GAS_FEE" -gas-wanted "$GAS_WANTED" -max-deposit "$MAX_DEPOSIT" -chainid "$CHAINID" -remote "$REMOTE" \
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
    if printf '%s' "$out" | grep -qE "clarion/|dice:|resolver:|insufficient|out of gas" || [ "$try" -ge 5 ]; then
      echo "FAILED: $k -> $fn $*" >&2
      printf '%s\n' "$out" | grep -iE "error|panic|msg|clarion/|dice:|resolver:|insufficient" | head -8 >&2
      exit 1
    fi
    echo "  network hiccup on $fn, retrying ($try/4)..." >&2
    try=$((try + 1))
    sleep 15
  done
}

send_to() { # key to amount
  printf '%s\n' "$PASS" | gnokey maketx send -send "$3" -to "$2" \
    -gas-fee 50000ugnot -gas-wanted 2000000 -chainid "$CHAINID" -remote "$REMOTE" \
    -insecure-password-stdin -broadcast "$1" 2>&1 | grep -E "OK!|rror" | head -3
}

status_of() { q "$BEACON.GetRequest($1)" | sed 's/^("//; s/".*//' | awk -F'|' '{print $5}'; }
deadlines() { q "$BEACON.GetRequest($1)" | sed 's/^("//; s/".*//' | awk -F'|' '{print $2, $3}'; }

wait_past() {
  target=$1
  while :; do
    h=$(height)
    [ -n "$h" ] && [ "$h" -gt "$target" ] && break
    echo "  block ${h:-?}, waiting for $((target + 1)) ($((target + 1 - ${h:-0})) to go, about $(( (target + 1 - ${h:-0}) * 7 / 2 ))s)"
    sleep 30
  done
}

# Commit = sha256(len8(secret) secret len8(salt) salt), as p/clarion/beacon Combine.
new_secret() {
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

market_price() { # real GNOT/USD with 8 decimals
  if [ -n "${CLARION_PRICE:-}" ]; then echo "$CLARION_PRICE"; return; fi
  curl -s --max-time 20 "https://api.coingecko.com/api/v3/simple/price?ids=gno-land&vs_currencies=usd" \
    | sed -n 's/.*"usd":\([0-9.eE-]*\).*/\1/p' | awk '{ if ($1 > 0) printf "%d\n", $1 * 100000000 + 0.5 }'
}

need_core() {
  for p in "$BEACON" "$ORACLE" "$SETTLE"; do
    exists "$p" || { echo "$p isn't enabled on mainnet yet (see https://gpas.gno.land). Run this once it is." >&2; exit 1; }
  done
}

# GetParams prints (struct{(fresh int64),(quorum int),(minStake int64),...} ...): take the third.
active_min_stake() { q "$ORACLE.GetParams()" | sed -n 's/^(struct{([0-9]* int64),([0-9]* int),(\([0-9]*\) int64).*/\1/p'; }

# ---------- steps ----------

step_fund() {
  # Not before the realms are enabled: enabling them charges the deployer
  # their storage deposit, and that has to be there first.
  need_core
  for pair in "$ALICE:$ALICE_FUND" "$BOB:$BOB_FUND"; do
    k=${pair%%:*}; want=${pair##*:}
    a=$(addr_of "$k"); [ -n "$a" ] || { echo "No gnokey key named $k." >&2; exit 1; }
    have=$(bal_of "$a"); have=${have:-0}
    if [ "$have" -ge "$want" ]; then echo "== $k already has ${have}ugnot"; continue; fi
    echo "== deployer sends $k $((want - have))ugnot"
    send_to "$KEY" "$a" "$((want - have))ugnot"
  done
}

step_propose() {
  need_core
  cur=$(active_min_stake)
  if [ "$cur" = "$MIN_STAKE" ]; then echo "== oracle MinStake is already $MIN_STAKE"; return; fi
  echo "== deployer proposes oracle MinStake $MIN_STAKE (was ${cur:-?}); everything else unchanged"
  h=$(tx "$KEY" "$ORACLE" ProposeParams - 900 3 "$MIN_STAKE" 1000 5000 2000)
  save exec_at "$((h + 600))"
  echo "   executable from block $((h + 600))"
}

step_open() {
  need_core
  id=$(q "$BEACON.RequestCount()" | num)
  if exists "$DICE"; then
    roll=$(q "$DICE.RollCount()" | num)
    echo "== round A: alice rolls the dice demo (roll #$roll, beacon request #$id)"
    tx "$ALICE" "$DICE" Roll - > /dev/null
    save dice_roll "$roll"
  else
    echo "== round A: dice demo not enabled yet, alice opens beacon request #$id directly"
    tx "$ALICE" "$BEACON" Request - 0 2 > /dev/null
  fi
  save round_A "$id"
  id=$((id + 1))
  echo "== round B: alice opens request #$id (0.9 GNOT at stake, 2 revealers needed)"
  tx "$ALICE" "$BEACON" Request - "$STAKE_AT_RISK" 2 > /dev/null
  save round_B "$id"
  for r in A B; do
    echo "== round $r: alice adds a 0.2 GNOT reward for honest revealers"
    tx "$ALICE" "$BEACON" Fund "${REWARD}ugnot" "$(load "round_$r")" > /dev/null
  done
}

step_join() {
  need round_A > /dev/null; b=$(need round_B)
  for who in alice deployer; do
    k=$KEY; [ "$who" = alice ] && k=$ALICE
    for r in A B; do
      id=$(load "round_$r")
      new_secret "${r}_$who"
      bond=$(q "$BEACON.RequiredBond($id)" | num)
      echo "== round $r (#$id): $who joins with a ${bond}ugnot bond"
      tx "$k" "$BEACON" Join "${bond}ugnot" "$id" "$(load "${r}_${who}_commit")" > /dev/null
    done
  done
  new_secret "B_bob"
  bond=$(q "$BEACON.RequiredBond($b)" | num)
  echo "== round B (#$b): bob joins with a ${bond}ugnot bond (he will stay silent)"
  tx "$BOB" "$BEACON" Join "${bond}ugnot" "$b" "$(load B_bob_commit)" > /dev/null
}

step_reveal() {
  need round_A > /dev/null; b=$(need round_B)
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
  roll=$(load dice_roll)
  if [ -n "$roll" ]; then
    echo "== round A: alice claims dice roll #$roll (fulfils beacon request #$a)"
    tx "$ALICE" "$DICE" Claim - "$roll" > /dev/null
    echo "   roll: $(q "$DICE.GetRoll($roll)")"
  else
    echo "== round A (#$a): fulfil"
    tx "$ALICE" "$BEACON" Fulfill - "$a" > /dev/null
  fi
  echo "== round B (#$b): fulfil"
  tx "$ALICE" "$BEACON" Fulfill - "$b" > /dev/null
  for r in A B; do echo "   round $r (#$(load "round_$r")): $(status_of "$(load "round_$r")")"; done
  if [ "$(status_of "$a")" = fulfilled ]; then
    echo "== bob re-verifies round A on-chain"
    tx "$BOB" "$BEACON" Recheck - "$a" > /dev/null
  fi
  echo "   burned so far: $(q "$BEACON.Burned()")"
}

step_execute() {
  need_core
  if [ "$(active_min_stake)" = "$MIN_STAKE" ]; then echo "== oracle MinStake is already $MIN_STAKE"; return; fi
  at=$(need exec_at)
  echo "== waiting for the timelock to end"; wait_past "$((at - 1))"
  echo "== anyone can apply it: the deployer calls ExecuteParams"
  tx "$KEY" "$ORACLE" ExecuteParams - > /dev/null
  echo "   oracle MinStake now $(active_min_stake)"
}

step_feed() {
  need_core
  stake=$(active_min_stake)
  [ -n "$stake" ] || { echo "Could not read the oracle's params." >&2; exit 1; }
  price=$(market_price)
  [ -n "$price" ] && [ "$price" -gt 0 ] || { echo "No price. Set CLARION_PRICE (8 decimals, e.g. 3872019 for 0.03872019)." >&2; exit 1; }
  save price "$price"
  for k in "$ALICE" "$BOB" "$KEY"; do
    kaddr=$(addr_of "$k")
    have=$(q "$ORACLE.GetAttester(\"$kaddr\")" | num); have=${have:-0}
    if [ "$have" -lt "$stake" ]; then
      echo "== $k stakes $((stake - have))ugnot on oracle v4"
      tx "$k" "$ORACLE" Stake "$((stake - have))ugnot" > /dev/null
    else
      echo "== $k is already staked ($have)"
    fi
  done
  for k in "$ALICE" "$BOB" "$KEY"; do
    echo "== $k reports $SYMBOL = $price"
    h=$(tx "$k" "$ORACLE" Submit - "$SYMBOL" "$price")
  done
  save feed_height "$h"
  echo "   published: $(q "$ORACLE.GetPrice(\"$SYMBOL\")")"
}

step_market() {
  need feed_height > /dev/null
  if exists "$RESOLVER"; then
    m=$(q "$RESOLVER.MarketCount()" | num)
    close=$(( $(height) + 5 ))
    echo "== alice opens resolver market #$m: $SYMBOL >= 0.03 at block $close"
    tx "$ALICE" "$RESOLVER" CreateMarket - "$SYMBOL" "$STRIKE" "$close" > /dev/null
    save market "$m"
    wait_past "$close"
    echo "== bob resolves it through settle v2"
    tx "$BOB" "$RESOLVER" Resolve - "$m" > /dev/null
    echo "   market: $(q "$RESOLVER.GetMarket($m)")"
  else
    h=$(need feed_height)
    wait_past "$h"
    echo "== resolver demo not enabled yet: alice asks settle v2 directly"
    tx "$ALICE" "$SETTLE" Resolve - "$SYMBOL" "$STRIKE" "$h" > /dev/null
  fi
  n=0; while q "$SETTLE.Verify($n)" | grep -q true; do n=$((n + 1)); done
  save settle_id "$((n - 1))"
  echo "   resolution #$((n - 1)): $(q "$SETTLE.GetRecord($((n - 1)))")"
}

step_show() {
  a=$(load round_A); b=$(load round_B); s=$(load settle_id)
  sub="r/${ADDR}/clarion"
  echo
  echo "Live on Gno.land mainnet:"
  [ -n "$a" ] && echo "  dice round          $GNOWEB/$sub/beacon/v6:$a"
  [ -n "$b" ] && echo "  round with a burn   $GNOWEB/$sub/beacon/v6:$b"
  echo "  dice demo           $GNOWEB/$sub/demo/dice/v5"
  echo "  price feed          $GNOWEB/$sub/oracle/v4"
  [ -n "$s" ] && echo "  market resolution   $GNOWEB/$sub/settle/v2:$s"
  echo "  market demo         $GNOWEB/$sub/demo/resolver/v2"
  echo "  registry            $GNOWEB/$sub/registry"
  echo "  burned so far       $(q "$BEACON.Burned()")"
}

step_check() {
  echo "network $CHAINID via $REMOTE, height $(height)"
  for p in "$BEACON" "$ORACLE" "$SETTLE" "$DICE" "$RESOLVER"; do
    if exists "$p"; then echo "  enabled   $p"; else echo "  pending   $p"; fi
  done
  echo "== keys and balances"
  total=0
  for k in "$KEY" "$ALICE" "$BOB"; do
    a=$(addr_of "$k"); b=$(bal_of "$a"); b=${b:-0}
    echo "   $k ${a:-NOT FOUND} ${b}ugnot"
    total=$((total + b))
  done
  echo "   all three: ${total}ugnot; a full run locks about $((3 * MIN_STAKE + 5000000))ugnot in stakes and bonds and spends about 3000000ugnot on fees"
  if exists "$ORACLE"; then echo "== oracle MinStake now: $(active_min_stake)"; fi
  echo "== real $SYMBOL price: $(market_price)"
}

step="${1:-all}"
echo "network $CHAINID, deployer $KEY ($ADDR)"
case "$step" in
  all) step_fund; step_propose; step_open; step_join; step_reveal; step_fulfill; step_execute; step_feed; step_market; step_show ;;
  fund|propose|open|join|reveal|fulfill|execute|feed|market|show|check) "step_$step" ;;
  *) echo "Unknown step: $step" >&2; exit 1 ;;
esac
echo "LIVE_MAINNET_DONE ($step)"

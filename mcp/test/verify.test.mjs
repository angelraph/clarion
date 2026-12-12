import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { combine, weightedMedian, parseTuple, setTransport, verifyRandomness, verifyPrice, verifySettlement } from "../src/clarion.mjs";

// Produced by p/clarion/beacon Combine in a gno test:
// Combine("clarion-v5|7", 0xabcd, "hello")
test("combine matches the Gno implementation", () => {
  assert.equal(
    combine([Buffer.from("clarion-v5|7"), Buffer.from([0xab, 0xcd]), Buffer.from("hello")]),
    "7aca01eb381fd0fd000d0d441e4e93775e64df3ade3dd96c750cce55fdc09893",
  );
});

test("weighted median matches oracle/v4 test vectors", () => {
  const p = (addr, price, weight) => ({ addr, price: BigInt(price), weight: BigInt(weight) });
  const pts = [p("w", 100, 30), p("s1", 200, 10), p("s2", 200, 10), p("s3", 200, 10)];
  assert.equal(weightedMedian(pts), 100n);
  assert.equal(weightedMedian([...pts, p("s4", 200, 1)]), 200n);
});

test("parseTuple reads qeval output", () => {
  const t = parseTuple('("a|b \\"q\\"" string)\n(42 int64)\n(true bool)');
  assert.deepEqual(t.map((x) => x.value), ['a|b "q"', "42", "true"]);
});

const secretA = Buffer.from("secret-a").toString("hex");
const secretB = Buffer.from("secret-b").toString("hex");
const goodResult = combine([Buffer.from("clarion-v6|3"), Buffer.from("secret-a"), Buffer.from("secret-b")]);
const goodV5Result = combine([Buffer.from("clarion-v5|4"), Buffer.from("secret-a"), Buffer.from("secret-b")]);

const req = (resultHex, stake, cost) =>
  `("100|105|110|gno.land/r/x/game|fulfilled|${resultHex}|${stake}|1000001|2|2|2|${cost}|0" string)\n(true bool)`;
const missing = `("" string)\n(false bool)`;

// Request 3 lives on beacon/v6; request 4 only on beacon/v5.
function beaconChain(resultHex, cost = "1000001", stake = "1000000") {
  return async (path, data) => {
    const v5 = data.includes("/beacon/v5.");
    if (data.endsWith("GetRequest(3)")) return v5 ? missing : req(resultHex, stake, cost);
    if (data.endsWith("GetRequest(4)")) return v5 ? req(goodV5Result, stake, cost) : missing;
    if (data.endsWith("GetReveals(3)") || data.endsWith("GetReveals(4)"))
      return `("g1aaa=${secretA},g1bbb=${secretB}" string)\n(true bool)`;
    if (data.endsWith("GetRequest(9)")) return missing;
    throw new Error("unexpected " + data);
  };
}

test("a v5 request is checked against the v5 domain, by prefix or by fallback", async () => {
  setTransport(beaconChain(goodResult));
  for (const id of ["v5/4", "4"]) {
    const r = await verifyRandomness(id);
    assert.equal(r.verified, true, id);
    assert.match(r.realm, /beacon\/v5$/);
  }
  const wrongGen = await verifyRandomness("v5/3");
  assert.equal(wrongGen.verified, false);
});

test("honest randomness verifies and is safe to act on", async () => {
  setTransport(beaconChain(goodResult));
  const r = await verifyRandomness("3");
  assert.equal(r.verified, true);
  assert.equal(r.safe_to_act, true);
  assert.equal(r.security.guarantee_holds, true);
});

test("tampered randomness is caught", async () => {
  setTransport(beaconChain("00".repeat(32)));
  const r = await verifyRandomness("3");
  assert.equal(r.verified, false);
  assert.equal(r.safe_to_act, false);
});

test("result is not safe when attack cost does not exceed the stake", async () => {
  setTransport(beaconChain(goodResult, "1000000", "1000000"));
  const r = await verifyRandomness("3");
  assert.equal(r.verified, true);
  assert.equal(r.safe_to_act, false);
});

test("missing request is reported, not invented", async () => {
  setTransport(beaconChain(goodResult));
  const r = await verifyRandomness("9");
  assert.equal(r.verified, false);
});

function oracleChain(published) {
  return async (path, data) => {
    if (data.includes("GetPrice(")) return `(${published} int64)\n(3 int)\n(true bool)`;
    if (data.includes("GetSubmissions("))
      return `("g1a=200000000@50#10000000,g1b=210000000@51#10000000,g1c=900000000@52#5000000" string)\n(true bool)`;
    if (data.includes("SecurityMargin(")) return `(25000000 int64)\n(12500000 int64)`;
    throw new Error("unexpected " + data);
  };
}

test("price recomputes from stake-weighted samples", async () => {
  setTransport(oracleChain("210000000"));
  const r = await verifyPrice("GNOT/USD");
  assert.equal(r.verified, true);
  assert.equal(r.price, "2.1");
});

test("price falls back to oracle v3 while v4 has no quorum", async () => {
  const v3 = oracleChain("210000000");
  setTransport(async (path, data) => {
    if (data.includes("/oracle/v4.")) {
      if (data.includes("GetPrice(")) return `(0 int64)\n(0 int)\n(false bool)`;
      if (data.includes("GetSubmissions(")) return `("" string)\n(false bool)`;
      if (data.includes("SecurityMargin(")) return `(0 int64)\n(0 int64)`;
    }
    return v3(path, data);
  });
  const r = await verifyPrice("GNOT/USD");
  assert.equal(r.verified, true);
  assert.match(r.realm, /oracle\/v3$/);
  const pinned = await verifyPrice("v4/GNOT/USD");
  assert.equal(pinned.verified, false);
});

test("a wrong published price is caught", async () => {
  setTransport(oracleChain("900000000"));
  const r = await verifyPrice("GNOT/USD");
  assert.equal(r.verified, false);
});

test("settlement is checked against oracle history", async () => {
  setTransport(async (path, data) => {
    if (data.includes("GetRecord(0)")) return `("gno.land/r/x/market|GNOT/USD|200000000|123|210000000|120|true|130" string)\n(true bool)`;
    if (data.includes("GetPriceAt(")) return `(210000000 int64)\n(120 int64)\n(true bool)`;
    throw new Error("unexpected " + data);
  });
  const r = await verifySettlement("0");
  assert.equal(r.verified, true);
  assert.equal(r.answer, "YES");
});

test("stdio server answers initialize and tools/list", async () => {
  const child = spawn(process.execPath, [new URL("../src/index.mjs", import.meta.url).pathname.replace(/^\/(\w:)/, "$1")]);
  const lines = [];
  child.stdout.on("data", (d) => lines.push(...d.toString().split("\n").filter(Boolean)));
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  await new Promise((r) => setTimeout(r, 800));
  child.kill();
  const msgs = lines.map((l) => JSON.parse(l));
  assert.equal(msgs[0].result.serverInfo.name, "clarion");
  assert.deepEqual(msgs[1].result.tools.map((t) => t.name), ["verify_randomness", "get_verified_price", "verify_settlement"]);
});

test("on mainnet, the current generation is read from mainnet and history from testnet", async () => {
  const { spawnSync } = await import("node:child_process");
  const src = new URL("../src/clarion.mjs", import.meta.url).href;
  const code = `import(${JSON.stringify(src)}).then((m) => console.log(JSON.stringify([
    m.rpcsFor(m.REALMS.beacon + ".GetRequest(1)")[0],
    m.rpcsFor(m.REALMS.oracle + ":GNOT/USD")[0],
    m.rpcsFor(m.REALMS.beaconV5 + ".GetRequest(1)")[0],
    m.rpcsFor(m.REALMS.oracleV3 + '.GetPrice("GNOT/USD")')[0],
  ])))`;
  const run = (net) => {
    const env = { ...process.env, CLARION_NETWORK: net };
    delete env.CLARION_RPC;
    delete env.NODE_TEST_CONTEXT; // else the child reports to the test runner instead of stdout
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { env, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  const M = "https://rpc.gno.land:443", T = "https://rpc.onyx.testnets.gno.land:443";
  assert.deepEqual(run("mainnet"), [M, M, T, T]);
  assert.deepEqual(run("testnet"), [T, T, T, T]);
});
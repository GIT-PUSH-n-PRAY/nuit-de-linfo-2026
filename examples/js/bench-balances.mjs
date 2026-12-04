// Measures examples/js before/after with a fake balance API (2 ms per request), 500 tenants.
//   node examples/js/bench-balances.mjs
import { compare } from "../../.claude/skills/greenskill-analyser/scripts/bench_template/bench.mjs";
import * as before from "./balances.mjs";
import * as after from "./balances.green.mjs";

const tenants = Array.from({ length: 500 }, (_, i) => ({ id: i + 1 }));
let calls = 0;
globalThis.fetch = async (url) => {
  calls++;
  await new Promise((r) => setTimeout(r, 2));
  const u = new URL(url);
  if (u.pathname.startsWith("/balances")) {
    const ids = u.searchParams.get("ids").split(",");
    return { json: async () => Object.fromEntries(ids.map((id) => [id, id * 10])) };
  }
  const id = u.pathname.split("/").pop();
  return { json: async () => ({ balance: id * 10 }) };
};

const same = (await before.exportBalances(tenants, "http://api")) === (await after.exportBalances(tenants, "http://api"));
console.log("identical output:", same);
calls = 0; await before.exportBalances(tenants, "http://api"); const callsBefore = calls;
calls = 0; await after.exportBalances(tenants, "http://api"); const callsAfter = calls;
console.log(`| HTTP requests per export | ${callsBefore} | ${callsAfter} |`);
await compare("export, 500 tenants, 2 ms per request", () => before.exportBalances(tenants, "http://api"), () => after.exportBalances(tenants, "http://api"), { runs: 5 });

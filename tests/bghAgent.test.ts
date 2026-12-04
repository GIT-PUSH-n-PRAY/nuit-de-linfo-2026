// The BGH Data Audit Agent's server: its deterministic answers when Groq is not configured or fails,
// the payload checks, and the HTTP layer (Vercel function and Vite dev middleware): method, rate limit,
// body parsing. No network: fetch is stubbed to fail, so a real GROQ_API_KEY is never used.
import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createViteBghMiddleware, handleBghAgentPayload, handleVercelRequest, resolveGroqApiKey } from "../server/bghAgent.mjs";

const EXHIBIT = "crispr-2012";
const offline = { apiKey: "" };
/** a Groq that is configured but unreachable */
const unreachable = { apiKey: "test-key", fetchFn: vi.fn(async () => Promise.reject(new Error("network down"))) };

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("no network in tests"))));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("BGH agent without Groq (deterministic verifier)", () => {
  it.each(["duplicate", "missing", "inconsistent"])("investigates the %s anomaly with the exact scores", async (scenarioId) => {
    const { status, body } = await handleBghAgentPayload({ action: "investigate", exhibitId: EXHIBIT, scenarioId }, offline);
    expect(status).toBe(200);
    expect(body).toMatchObject({ provider: "deterministic-fallback", recommendedAction: "accepted" });
    expect(["critique", "majeure"]).toContain(body.severity);
    expect(body.diagnostic).toMatch(/pts rang #\d+ au lieu de/);
    expect(body.toolTrace).toHaveLength(3);
  });

  it("treats an unknown anomaly as a duplicate", async () => {
    const odd = await handleBghAgentPayload({ action: "investigate", exhibitId: EXHIBIT, scenarioId: "nope" }, offline);
    const duplicate = await handleBghAgentPayload({ action: "investigate", exhibitId: EXHIBIT, scenarioId: "duplicate" }, offline);
    expect(odd.body.headline).toBe(duplicate.body.headline);
  });

  it("proposes a stress case on another exhibit than the one audited", async () => {
    const { status, body } = await handleBghAgentPayload({ action: "stress_test", exhibitId: EXHIBIT }, offline);
    expect(status).toBe(200);
    expect(body.perturbation.affectedExhibitId).not.toBe(EXHIBIT);
    expect(body.perturbation.rawTags).toEqual(["archive-brute"]);
  });

  it("answers a question, quoting it, and refuses an empty one", async () => {
    const asked = await handleBghAgentPayload({ action: "ask", exhibitId: EXHIBIT, question: "  Pourquoi ce rang ?  " }, offline);
    expect(asked.status).toBe(200);
    expect(asked.body.answer).toContain("« Pourquoi ce rang ? »");
    const empty = await handleBghAgentPayload({ action: "ask", exhibitId: EXHIBIT, question: "   " }, offline);
    expect(empty.status).toBe(400);
  });

  it("writes the audit memo from the decisions taken", async () => {
    const history = [
      { status: "accepted", exhibitId: EXHIBIT, motif: "doublon corrigé" },
      { status: "flagged", exhibitId: EXHIBIT, motif: "à revoir" },
      { status: "accepted", exhibitId: EXHIBIT, motif: "année corrigée" },
    ];
    const { status, body } = await handleBghAgentPayload({ action: "audit_memo", history }, offline);
    expect(status).toBe(200);
    expect(body.executiveSummary).toMatch(/^3 contrôle\(s\).*2 correction\(s\).*1 anomalie\(s\)/);
    expect(body.governanceRecommendation).toContain("1 dossier(s)");
    const none = await handleBghAgentPayload({ action: "audit_memo" }, offline);
    expect(none.body.executiveSummary).toMatch(/^0 contrôle/);
  });
});

describe("BGH agent when Groq fails", () => {
  it.each([
    ["investigate", { action: "investigate", exhibitId: EXHIBIT }],
    ["stress_test", { action: "stress_test", exhibitId: EXHIBIT }],
    ["ask", { action: "ask", exhibitId: EXHIBIT, question: "Et alors ?" }],
    ["audit_memo", { action: "audit_memo", history: [] }],
  ])("falls back to the deterministic verifier for %s", async (_action, payload) => {
    const { status, body } = await handleBghAgentPayload(payload, unreachable);
    expect(status).toBe(200);
    expect(body.provider).toBe("deterministic-fallback");
  });
});

describe("BGH agent payload checks", () => {
  it.each([
    ["no payload", null, 400],
    ["a payload that is not an object", "investigate", 400],
    ["an unknown exhibit", { action: "investigate", exhibitId: "nope" }, 404],
    ["an unknown action", { action: "dance", exhibitId: EXHIBIT }, 400],
  ])("rejects %s", async (_label, payload, status) => {
    const result = await handleBghAgentPayload(payload, offline);
    expect(result.status).toBe(status);
    expect(result.body.error).toEqual(expect.any(String));
  });

  it("takes the Groq key given, else the environment's", () => {
    expect(resolveGroqApiKey("  given  ")).toBe("given");
    vi.stubEnv("GROQ_API_KEY", " from-env ");
    expect(resolveGroqApiKey(undefined)).toBe("from-env");
  });
});

/** a Node/Vercel-like request and response */
function exchange({ method = "POST", ip = "", body, url = "/api/bgh-agent" }: { method?: string; ip?: string; body?: unknown; url?: string }) {
  const req = Object.assign(new EventEmitter(), { method, url, body, headers: ip ? { "x-forwarded-for": `${ip}, 10.0.0.1` } : {} });
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 0,
    sent: undefined as unknown,
    setHeader: (k: string, v: string) => void (headers[k] = v),
    end: (s: string) => void (res.sent = JSON.parse(s)),
  };
  return { req, res, headers };
}

// an exhibit that does not exist: every request stops at a 404 before any call to Groq
const LOOKUP = { action: "investigate", exhibitId: "nope" };

describe("BGH agent over HTTP", () => {
  it("accepts POST only, and is never cached", async () => {
    const { req, res, headers } = exchange({ method: "GET", ip: "198.51.100.1" });
    await handleVercelRequest(req, res);
    expect(res.statusCode).toBe(405);
    expect(headers["Cache-Control"]).toBe("no-store");
  });

  it("answers a parsed or a JSON-string body", async () => {
    const parsed = exchange({ ip: "198.51.100.2", body: LOOKUP });
    await handleVercelRequest(parsed.req, parsed.res);
    expect(parsed.res.statusCode).toBe(404);
    expect(parsed.headers["Content-Type"]).toMatch(/application\/json/);

    const text = exchange({ ip: "198.51.100.2", body: JSON.stringify(LOOKUP) });
    await handleVercelRequest(text.req, text.res);
    expect(text.res.statusCode).toBe(404);

    const broken = exchange({ ip: "198.51.100.2", body: "{not json" });
    await handleVercelRequest(broken.req, broken.res);
    expect(broken.res.statusCode).toBe(400);
    expect(broken.res.sent).toEqual({ error: "Corps JSON invalide." });
  });

  it("reads the body from the stream when the platform did not", async () => {
    const streamed = exchange({ ip: "198.51.100.3" });
    const done = handleVercelRequest(streamed.req, streamed.res);
    streamed.req.emit("data", JSON.stringify(LOOKUP).slice(0, 10));
    streamed.req.emit("data", JSON.stringify(LOOKUP).slice(10));
    streamed.req.emit("end");
    await done;
    expect(streamed.res.statusCode).toBe(404);

    const empty = exchange({ ip: "198.51.100.3" });
    const emptyDone = handleVercelRequest(empty.req, empty.res);
    empty.req.emit("end");
    await emptyDone;
    expect(empty.res.statusCode).toBe(404); // read as {}: no exhibit to audit

    const broken = exchange({ ip: "198.51.100.3" });
    const brokenDone = handleVercelRequest(broken.req, broken.res);
    broken.req.emit("data", "{oops");
    broken.req.emit("end");
    await brokenDone;
    expect(broken.res.statusCode).toBe(400);

    const failed = exchange({ ip: "198.51.100.3" });
    const failedDone = handleVercelRequest(failed.req, failed.res);
    failed.req.emit("error", new Error("connection reset"));
    await failedDone;
    expect(failed.res.statusCode).toBe(400);
  });

  it("limits each visitor to 40 requests a minute", async () => {
    for (let i = 0; i < 40; i++) {
      const ok = exchange({ ip: "198.51.100.4", body: LOOKUP });
      await handleVercelRequest(ok.req, ok.res);
      expect(ok.res.statusCode).toBe(404);
    }
    const over = exchange({ ip: "198.51.100.4", body: LOOKUP });
    await handleVercelRequest(over.req, over.res);
    expect(over.res.statusCode).toBe(429);

    const other = exchange({ ip: "198.51.100.5", body: LOOKUP }); // another visitor is not held back
    await handleVercelRequest(other.req, other.res);
    expect(other.res.statusCode).toBe(404);
  });

  it("serves /api/bgh-agent in the dev server and passes every other URL on", async () => {
    const middleware = createViteBghMiddleware();
    const next = vi.fn();
    const page = exchange({ url: "/frise" });
    await middleware(page.req, page.res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(page.res.statusCode).toBe(0);

    const api = exchange({ ip: "198.51.100.6", body: LOOKUP });
    await middleware(api.req, api.res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(api.res.statusCode).toBe(404);
  });
});

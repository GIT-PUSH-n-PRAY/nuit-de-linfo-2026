// Minimal Gemini REST client for build-time scripts. Reads the key from .env (never shipped to the browser).
import { readFileSync, existsSync } from "node:fs";

// Google AI Studio key: GEMINI_API_KEY or GOOGLE_API_KEY, from the environment or from .env
function readKey() {
  const fromEnv = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  if (fromEnv) return fromEnv;
  if (existsSync(".env")) {
    const m = readFileSync(".env", "utf8").match(/^\s*(?:gemini|google)_api_key\s*=\s*"?([^"\r\n]+)"?/im);
    if (m) return m[1].trim();
  }
  throw new Error("No Google AI Studio key: add GEMINI_API_KEY=... (or google_api_key=...) to .env");
}

const KEY = readKey();
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function generate(model, body, { retries = 3 } = {}) {
  for (let attempt = 1; ; attempt++) {
    // greenskill-ok GS-JS-01: a retry loop (one request, retried on error), not one request per item
    const res = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (res.ok) return json;
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= retries) {
      throw new Error(`${model}: ${res.status} ${json?.error?.message ?? ""}`);
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

/** First inline (binary) part of a response: { mimeType, data: Buffer }. */
export function inlinePart(json) {
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const part = parts.find((p) => p.inlineData);
  if (!part) {
    const text = parts.map((p) => p.text).filter(Boolean).join(" ");
    throw new Error(`no media in response${text ? `: ${text.slice(0, 200)}` : ""}`);
  }
  return { mimeType: part.inlineData.mimeType, data: Buffer.from(part.inlineData.data, "base64") };
}

/** Run async jobs with limited concurrency. */
export async function pool(items, limit, fn) {
  const queue = [...items];
  const errors = [];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (queue.length) {
        const item = queue.shift();
        try {
          await fn(item);
        } catch (e) {
          errors.push(e);
          console.error(`✗ ${e.message}`);
        }
      }
    }),
  );
  return errors;
}

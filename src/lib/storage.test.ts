import { describe, expect, it, vi } from "vitest";
import { readJSON, writeJSON } from "./storage";

describe("readJSON", () => {
  it("returns the fallback when the key is missing", () => {
    expect(readJSON("missing", { a: 1 })).toEqual({ a: 1 });
  });

  it("parses a stored value", () => {
    window.localStorage.setItem("k", JSON.stringify([1, 2]));
    expect(readJSON("k", [])).toEqual([1, 2]);
  });

  it("returns the fallback on corrupted JSON", () => {
    window.localStorage.setItem("k", "{not json");
    expect(readJSON("k", "fallback")).toBe("fallback");
  });

  it("returns the fallback when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(readJSON("k", 7)).toBe(7);
  });
});

describe("writeJSON", () => {
  it("stores the value as JSON", () => {
    writeJSON("k", { visited: ["a"] });
    expect(window.localStorage.getItem("k")).toBe('{"visited":["a"]}');
  });

  it("never throws when storage is full or disabled", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => writeJSON("k", 1)).not.toThrow();
  });
});

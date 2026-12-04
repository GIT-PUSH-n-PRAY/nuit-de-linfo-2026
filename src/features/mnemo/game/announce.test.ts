import { describe, expect, it } from "vitest";
import { JACKPOT_YEAR } from "../core/years";
import { PAYOUT, type Stake } from "../core/wallet";
import { announce } from "./announce";
import { initialRound, type Reveal, type RoundState } from "./round";

const round = (over: Partial<RoundState>): RoundState => ({ ...initialRound, ...over });
const reveal = (correct: boolean): Reveal => ({ correct, fakeIndex: 1, tell: "", cards: [] });

describe("what the screen reader hears during a round", () => {
  it("announces the spin, whatever the round", () => {
    expect(announce("spinning", 2030, round({ phase: "dealing" }))).toBe("La bille est lancée. Rien ne va plus.");
  });

  it("says nothing before the ball has landed on a year", () => {
    expect(announce("idle", null, round({ phase: "idle" }))).toBe("");
  });

  it("names the year the ball landed on, and the jackpot", () => {
    expect(announce("idle", 2030, round({ phase: "idle" }))).toBe("La bille s’arrête sur 2030.");
    expect(announce("idle", JACKPOT_YEAR, round({ phase: "idle" }))).toBe(
      `La bille s’arrête sur ${JACKPOT_YEAR}, le zéro vert. Jackpot.`,
    );
  });

  it.each([
    ["dealing", {}, "La bille s’arrête sur 2030. MNÉMO réfléchit…"],
    ["betting", {}, "La bille s’arrête sur 2030. Trois souvenirs sont sur la table. Lequel MNÉMO a-t-il inventé ?"],
    ["error", { error: "Le croupier est parti." }, "La bille s’arrête sur 2030. Le croupier est parti."],
    ["error", { error: null }, "La bille s’arrête sur 2030. "],
    ["revealing", {}, "MNÉMO retourne les cartes…"],
  ] as const)("follows the %s phase", (phase, over, text) => {
    expect(announce("idle", 2030, round({ phase, ...over }))).toBe(text);
  });

  it("says which card was invented and what was won", () => {
    const won = round({ phase: "revealed", stake: 3, reveal: reveal(true) });
    expect(announce("idle", 2030, won)).toBe(`Bien vu : la carte B était inventée. Vous gagnez ${3 * PAYOUT} jetons.`);
  });

  it.each([
    [1, "Perdu : la carte B était inventée. Vous perdez 1 jeton."],
    [2, "Perdu : la carte B était inventée. Vous perdez 2 jetons."],
  ] as [Stake, string][])("says what was lost, with a stake of %i", (stake, text) => {
    expect(announce("idle", 2030, round({ phase: "revealed", stake, reveal: reveal(false) }))).toBe(text);
  });

  it("says nothing for a reveal that has not arrived", () => {
    expect(announce("idle", 2030, round({ phase: "revealed", reveal: null }))).toBe("");
  });
});

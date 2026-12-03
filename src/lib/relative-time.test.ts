import { describe, expect, it } from "vitest";
import { timeUntil } from "./relative-time";

const NOW = new Date("2026-12-03T15:00:00Z");
const plus = (ms: number) => new Date(NOW.getTime() + ms);
const MIN = 60_000;

describe("timeUntil", () => {
  it.each([
    [-5 * MIN, "ahora"],
    [0, "ahora"],
    [30_000, "en menos de 1 min"],
    [25 * MIN, "en 25 min"],
    [59 * MIN + 59_000, "en 59 min"],
    [60 * MIN, "en 1 h"],
    [80 * MIN, "en 1 h 20 min"],
    [23 * 60 * MIN, "en 23 h"],
    [26 * 60 * MIN, "mañana"],
    [3 * 24 * 60 * MIN, "en 3 días"],
  ])("faltan %i ms → «%s»", (ms, expected) => {
    expect(timeUntil(plus(ms), NOW)).toBe(expected);
  });
});

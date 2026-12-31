import { describe, expect, it } from "vitest";
import { hasReachedFinalState, isCelebrationTime, splitTime } from "./Home";

const TARGET = Date.parse("2027-01-01T05:00:00.000Z");

describe("cuenta regresiva de Tuluá 2027", () => {
  it("divide el tiempo restante con precisión de milisegundos", () => {
    expect(splitTime(90_061_234)).toEqual({ days: 0, hours: 0, minutes: 1, seconds: 30, millis: 234 });
    expect(splitTime(86_400_000 + 1)).toEqual({ days: 1, hours: 0, minutes: 0, seconds: 0, millis: 1 });
  });

  it("incluye el minuto previo y posterior hasta el instante de cierre a las 00:01", () => {
    expect(isCelebrationTime(TARGET - 60_000)).toBe(true);
    expect(isCelebrationTime(TARGET)).toBe(true);
    expect(isCelebrationTime(TARGET + 59_999)).toBe(true);
  });

  it("no celebra antes de −60 s ni después de +60 s", () => {
    expect(isCelebrationTime(TARGET - 60_001)).toBe(false);
    expect(isCelebrationTime(TARGET + 60_000)).toBe(false);
  });

  it("activa el cierre exactamente al cumplirse 00:01 en Colombia", () => {
    expect(hasReachedFinalState(TARGET + 59_999)).toBe(false);
    expect(hasReachedFinalState(TARGET + 60_000)).toBe(true);
    expect(hasReachedFinalState(TARGET + 61_000)).toBe(true);
  });
});

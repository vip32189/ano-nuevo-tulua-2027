import { describe, expect, it } from "vitest";
import { COUNTDOWN_FIREWORK_INTENSITY, getCelebrationIntensity, getFireworkBurstCount, getFireworkLaunchDelay, getFireworkParticleCount, getSimulationTime, hasReachedFinalState, isCelebrationTime, SIMULATION_DURATION_MS, splitTime } from "./Home";

const TARGET = Date.parse("2027-01-01T05:00:00.000Z");

describe("cuenta regresiva de Año Nuevo 2027", () => {
  it("divide el tiempo restante con precisión de milisegundos", () => {
    expect(splitTime(90_061_234)).toEqual({ days: 0, hours: 0, minutes: 1, seconds: 30, millis: 234 });
    expect(splitTime(86_400_000 + 1)).toEqual({ days: 1, hours: 0, minutes: 0, seconds: 0, millis: 1 });
  });

  it("avanza la reproducción lineal desde −60 s hasta +60 s en 120 s reales", () => {
    expect(SIMULATION_DURATION_MS).toBe(120_000);
    expect(getSimulationTime(0)).toBe(TARGET - 60_000);
    expect(getSimulationTime(1)).toBe(TARGET - 59_999);
    expect(getSimulationTime(60_000)).toBe(TARGET);
    expect(getSimulationTime(120_000)).toBe(TARGET + 60_000);
    expect(getSimulationTime(140_000)).toBe(TARGET + 60_000);
  });

  it("inicia los fuegos diez segundos antes y termina al llegar a 00:01", () => {
    expect(isCelebrationTime(TARGET - 10_001)).toBe(false);
    expect(isCelebrationTime(TARGET - 10_000)).toBe(true);
    expect(isCelebrationTime(TARGET - 60_000)).toBe(false);
    expect(isCelebrationTime(TARGET)).toBe(true);
    expect(isCelebrationTime(TARGET + 59_999)).toBe(true);
    expect(isCelebrationTime(TARGET + 60_000)).toBe(false);
  });

  it("mantiene igual intensidad en los diez segundos previos, llega al 100% y luego decae", () => {
    expect(getCelebrationIntensity(TARGET - 10_001)).toBe(0);
    expect(getCelebrationIntensity(TARGET - 10_000)).toBe(COUNTDOWN_FIREWORK_INTENSITY);
    expect(getCelebrationIntensity(TARGET - 5_000)).toBe(COUNTDOWN_FIREWORK_INTENSITY);
    expect(getCelebrationIntensity(TARGET - 1)).toBe(COUNTDOWN_FIREWORK_INTENSITY);
    expect(getCelebrationIntensity(TARGET)).toBe(1);
    expect(getCelebrationIntensity(TARGET + 30_000)).toBeCloseTo(0.5, 10);
    expect(getCelebrationIntensity(TARGET + 59_999)).toBeCloseTo(1 / 60_000, 10);
    expect(getCelebrationIntensity(TARGET + 60_000)).toBe(0);
  });

  it("limita el estallido máximo a 100 partículas para mantenerlo ligero", () => {
    expect(getFireworkParticleCount(COUNTDOWN_FIREWORK_INTENSITY)).toBe(37);
    expect(getFireworkParticleCount(1)).toBe(100);
  });

  it("lanza una ráfaga por segundo en la cuenta regresiva y modera el ritmo posterior", () => {
    expect(getFireworkLaunchDelay(TARGET - 10_000)).toBe(1_000);
    expect(getFireworkLaunchDelay(TARGET - 1_000)).toBe(1_000);
    expect(getFireworkLaunchDelay(TARGET)).toBe(1_000);
    expect(getFireworkLaunchDelay(TARGET + 30_000)).toBe(2_000);
    expect(getFireworkLaunchDelay(TARGET + 59_999)).toBeCloseTo(3_000, 0);
  });

  it("dispara 24 ráfagas multidireccionales a medianoche y las reduce hasta el cierre", () => {
    expect(getFireworkBurstCount(TARGET - 1)).toBe(1);
    expect(getFireworkBurstCount(TARGET)).toBe(24);
    expect(getFireworkBurstCount(TARGET + 30_000)).toBe(12);
    expect(getFireworkBurstCount(TARGET + 59_000)).toBe(1);
  });

  it("activa el cierre exactamente al cumplirse 00:01 en Colombia", () => {
    expect(hasReachedFinalState(TARGET + 59_999)).toBe(false);
    expect(hasReachedFinalState(TARGET + 60_000)).toBe(true);
    expect(hasReachedFinalState(TARGET + 61_000)).toBe(true);
  });
});

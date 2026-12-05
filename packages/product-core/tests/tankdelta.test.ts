import { describe, expect, it } from "vitest";
import {
  compareReadings, completeSession, estimate, initialJournal, parseAmount,
  reading, saveSession, startSession, withTank, type Tank,
} from "../src/tankdelta.js";

const tank: Tank = { id: 1, name: "Living room", volumeMl: 80_000 };
const points = () => ({ before: reading(4_000), source: reading(1_000), plannedMl: 20_000 });

describe("AC-1 · nitrate measurements", () => {
  it("uses replacement-water nitrate, the real water volume and actual change size", () => {
    const session = { ...startSession(2, tank), ...points() };
    expect(estimate(session)).toEqual({ low: 3250, high: 3250 });
    const saved = completeSession(session, { actualMl: 20_000, changedAt: 10, measuredAt: 20, after: reading(3500) });
    expect(saved.status).toBe("complete");
    expect(compareReadings(estimate(saved)!, saved.after!)).toEqual({ kind: "above", delta: 250 });
    expect(estimate({ ...saved, actualMl: 30_000 })).toEqual({ low: 2875, high: 2875 });
  });

  it("includes endpoints, increases where source is stronger, and distinguishes missing and zero", () => {
    const session = { ...startSession(2, tank), ...points(), before: reading(3000, 4000), source: reading(800, 1200) };
    const expected = estimate(session)!;
    expect(expected).toEqual({ low: 2450, high: 3300 });
    expect(compareReadings(expected, reading(3300, 3700)!).kind).toBe("overlap");
    expect(compareReadings(expected, reading(3301, 3700)!).kind).toBe("above");
    expect(compareReadings(expected, reading(2000, 2449)!).kind).toBe("below");
    expect(estimate({ ...session, before: reading(0), source: reading(4000) })).toEqual(reading(1000));
    expect(estimate({ ...session, before: reading(1000), source: reading(1000) })).toEqual(reading(1000));
    expect(estimate({ ...session, source: null })).toBeNull();
    expect(estimate({ ...session, plannedMl: 0 })).toBeNull();
    expect(estimate({ ...session, plannedMl: 80_000 })).toEqual(session.source);
  });

  it("normalizes decimal notation and rejects ambiguous or invalid input", () => {
    expect(parseAmount("3,50", ",", 2)).toBe(3.5);
    expect(parseAmount("٠٫٥", "٫", 2)).toBe(0.5);
    expect(parseAmount("3.50", ",", 2)).toBeNull();
    expect(parseAmount("1,234.5", ".", 2)).toBeNull();
    expect(parseAmount("Infinity", ".", 2)).toBeNull();
    expect(reading(25, 20)).toBeNull();
    expect(reading(0)).toEqual({ low: 0, high: 0 });
  });
});

describe("AC-2 and AC-3 · journal", () => {
  it("keeps one draft per tank, separates records and preserves past water volume", () => {
    const other = { id: 2, name: "Bedroom", volumeMl: 42_000 };
    const journal = withTank(withTank(initialJournal(), tank), other);
    const draft = { ...startSession(3, tank), ...points() };
    const withDraft = saveSession(journal, draft);
    expect(() => saveSession(withDraft, startSession(5, tank))).toThrow("draft-conflict");
    const forBothTanks = saveSession(withDraft, startSession(4, other));
    expect(forBothTanks.sessions).toHaveLength(2);
    const saved = completeSession(draft, { actualMl: 20_000, changedAt: 10, measuredAt: 20, after: reading(3500) });
    const completed = saveSession(saveSession(forBothTanks, saved), saved);
    const resized = withTank(completed, { ...tank, volumeMl: 100_000 });
    expect(resized.sessions).toHaveLength(2);
    expect(estimate(resized.sessions.find(({ id }) => id === saved.id)!)).toEqual(reading(3250));
    expect(JSON.parse(JSON.stringify(resized))).toEqual(resized);
  });

  it("rejects a measurement before the change or a missing comparison reading", () => {
    const session = { ...startSession(2, tank), ...points() };
    const input = { actualMl: 20_000, changedAt: 20, measuredAt: 10, after: reading(3500) };
    expect(() => completeSession(session, input)).toThrow("time-order");
    expect(() => completeSession(session, { ...input, measuredAt: 20, after: null })).toThrow("after-required");
  });
});

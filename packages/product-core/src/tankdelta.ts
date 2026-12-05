import type { SupportedLocale } from "@seorilabs/app-core";

export type VolumeUnit = "L" | "gal";
export type NitrateReading = Readonly<{ low: number; high: number }>;
export type Tank = Readonly<{ id: number; name: string; volumeMl: number }>;

export type ChangeSession = Readonly<{
  id: number;
  tankId: number;
  volumeMl: number;
  modelVersion: 1;
  status: "draft" | "complete";
  plannedMl: number | null;
  actualMl: number | null;
  before: NitrateReading | null;
  source: NitrateReading | null;
  after: NitrateReading | null;
  beforeAt: number | null;
  sourceAt: number | null;
  changedAt: number | null;
  measuredAt: number | null;
}>;

export type Journal = Readonly<{
  version: 1;
  nextId: number;
  selectedTankId: number | null;
  unit: VolumeUnit;
  locale: SupportedLocale | null;
  everCompleted: boolean;
  tanks: readonly Tank[];
  sessions: readonly ChangeSession[];
}>;

export const MAX_NITRATE = 100_000;
export const MIN_TANK_VOLUME = 1_000;
export const MAX_TANK_VOLUME = 10_000_000;

const ML_PER_UNIT: Record<VolumeUnit, number> = { L: 1_000, gal: 3_785.411784 };

export function parseAmount(raw: string, decimal: string, decimals: number): number | null {
  const normalized = raw.trim().normalize("NFKC")
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15));
  const parts = normalized.split(decimal);
  if (parts.length > 2) return null;
  const [integer, fraction] = parts;
  if (!integer || !/^\d+$/.test(integer)) return null;
  if (fraction !== undefined && (!/^\d+$/.test(fraction) || fraction.length > decimals)) return null;
  const result = Number(parts.join("."));
  return Number.isFinite(result) ? result : null;
}

export function volumeMl(amount: number, unit: VolumeUnit): number {
  return Math.round(amount * ML_PER_UNIT[unit]);
}

export function volumeDisplay(ml: number, unit: VolumeUnit): number {
  return ml / ML_PER_UNIT[unit];
}

export function reading(low: number, high = low): NitrateReading | null {
  if (!Number.isInteger(low) || !Number.isInteger(high) || low < 0 || high < low || high > MAX_NITRATE) {
    return null;
  }
  return { low, high };
}

export function validChangeVolume(amount: number, tankVolume: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= tankVolume;
}

export function estimate(session: ChangeSession): NitrateReading | null {
  const { before, source, volumeMl } = session;
  const exchanged = session.actualMl ?? session.plannedMl;
  if (!before || !source || exchanged === null || !validChangeVolume(exchanged, volumeMl)) return null;
  const remaining = volumeMl - exchanged;
  return {
    low: (before.low * remaining + source.low * exchanged) / volumeMl,
    high: (before.high * remaining + source.high * exchanged) / volumeMl,
  };
}

export type Comparison = {
  kind: "above" | "below" | "overlap";
  delta: number | null;
};

export function compareReadings(anticipated: NitrateReading, observed: NitrateReading): Comparison {
  const singleValues = anticipated.low === anticipated.high && observed.low === observed.high;
  const delta = singleValues ? observed.low - anticipated.low : null;
  if (observed.low > anticipated.high) return { kind: "above", delta };
  if (observed.high < anticipated.low) return { kind: "below", delta };
  return { kind: "overlap", delta };
}

export function initialJournal(): Journal {
  return {
    version: 1, nextId: 1, selectedTankId: null, unit: "L", locale: null,
    everCompleted: false, tanks: [], sessions: [],
  };
}

export function withTank(journal: Journal, tank: Tank): Journal {
  if (tank.name.trim().length === 0 || !Number.isInteger(tank.volumeMl) ||
      tank.volumeMl < MIN_TANK_VOLUME || tank.volumeMl > MAX_TANK_VOLUME) {
    throw new Error("tank-input");
  }
  const tanks = journal.tanks.some(({ id }) => id === tank.id)
    ? journal.tanks.map((existing) => existing.id === tank.id ? tank : existing)
    : [...journal.tanks, tank];
  return { ...journal, tanks, selectedTankId: tank.id, nextId: Math.max(journal.nextId, tank.id + 1) };
}

export function startSession(id: number, tank: Tank): ChangeSession {
  return {
    id, tankId: tank.id, volumeMl: tank.volumeMl, modelVersion: 1, status: "draft",
    plannedMl: null, actualMl: null, before: null, source: null, after: null,
    beforeAt: null, sourceAt: null, changedAt: null, measuredAt: null,
  };
}

export function completeSession(
  session: ChangeSession,
  value: Pick<ChangeSession, "actualMl" | "changedAt" | "measuredAt" | "after">,
): ChangeSession {
  if (!value.after) throw new Error("after-required");
  if (value.changedAt === null || value.measuredAt === null || !Number.isFinite(value.changedAt)
      || !Number.isFinite(value.measuredAt) || value.measuredAt < value.changedAt) throw new Error("time-order");
  const complete = { ...session, ...value, status: "complete" } as const;
  if (value.actualMl === null || !estimate(complete)) throw new Error("forecast-required");
  return complete;
}

export function saveSession(journal: Journal, session: ChangeSession): Journal {
  if (!journal.tanks.some(({ id }) => session.tankId === id)) throw new Error("no-tank");
  const conflict = journal.sessions.some((existing) =>
    existing.id !== session.id && existing.tankId === session.tankId && existing.status === "draft");
  if (session.status === "draft" && conflict) throw new Error("draft-conflict");
  const sessions = journal.sessions.some(({ id }) => id === session.id)
    ? journal.sessions.map((existing) => existing.id === session.id ? session : existing)
    : [...journal.sessions, session];
  return {
    ...journal, sessions, everCompleted: journal.everCompleted || session.status === "complete",
    nextId: Math.max(journal.nextId, session.id + 1),
  };
}

export function decodeJournal(raw: string | null): Journal {
  if (raw === null) return initialJournal();
  const journal = JSON.parse(raw) as Partial<Journal> | null;
  if (journal?.version !== 1 || !Array.isArray(journal.tanks) || !Array.isArray(journal.sessions)
      || !Number.isSafeInteger(journal.nextId) || !["L", "gal"].includes(journal.unit ?? "")) {
    throw new Error("unreadable-journal");
  }
  return journal as Journal;
}

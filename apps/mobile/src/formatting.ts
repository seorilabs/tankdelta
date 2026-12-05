import {
  parseAmount, reading, volumeDisplay, volumeMl,
  type NitrateReading, type SupportedLocale, type VolumeUnit,
} from "@seorilabs/product-core";

export type ReadFields = { mode: "point" | "range"; low: string; high: string };

export function numberText(value: number, locale: SupportedLocale, digits = 2): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: digits, useGrouping: false }).format(value);
}

export function readFields(value: NitrateReading | null, locale: SupportedLocale): ReadFields {
  return value ? {
    mode: value.low === value.high ? "point" : "range",
    low: numberText(value.low / 100, locale),
    high: numberText(value.high / 100, locale),
  } : { mode: "point", low: "", high: "" };
}

function decimalSeparator(locale: SupportedLocale): string {
  return new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === "decimal")?.value ?? ".";
}

export function parseReading(fields: ReadFields, locale: SupportedLocale): NitrateReading | null {
  const decimal = decimalSeparator(locale);
  const low = parseAmount(fields.low, decimal, 2);
  const high = fields.mode === "range" ? parseAmount(fields.high, decimal, 2) : low;
  return low === null || high === null ? null : reading(Math.round(low * 100), Math.round(high * 100));
}

export function readVolume(text: string, unit: VolumeUnit, locale: SupportedLocale): number | null {
  const amount = parseAmount(text, decimalSeparator(locale), unit === "L" ? 3 : 6);
  return amount === null ? null : volumeMl(amount, unit);
}

export function volumeField(ml: number | null, unit: VolumeUnit, locale: SupportedLocale): string {
  return ml === null ? "" : numberText(volumeDisplay(ml, unit), locale, unit === "L" ? 3 : 6);
}

export function volumeText(ml: number, unit: VolumeUnit, locale: SupportedLocale): string {
  return `${numberText(volumeDisplay(ml, unit), locale, 3)} ${unit === "gal" ? "US gal" : "L"}`;
}

export function readingText(value: NitrateReading, locale: SupportedLocale): string {
  if (value.low === value.high) return numberText(value.low / 100, locale);
  return `${numberText(Math.floor(value.low) / 100, locale)}–${numberText(Math.ceil(value.high) / 100, locale)}`;
}

export function dateInput(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseDateInput(text: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(text)) return null;
  const value = new Date(text.replace(" ", "T")).getTime();
  return Number.isFinite(value) && dateInput(value) === text ? value : null;
}

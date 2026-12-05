import React, { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator, BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View, useColorScheme,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  compareReadings, completeSession, decodeJournal, estimate, initialJournal, MAX_TANK_VOLUME, MIN_TANK_VOLUME,
  saveSession, startSession, validChangeVolume, withTank,
  type ChangeSession, type Journal, type KeyValueStoragePort, type NitrateReading, type SupportedLocale, type Tank,
} from "@seorilabs/product-core";
import { HistoryBanner, useRuntime } from "./platform/runtime";
import { APP_TRANSLATIONS, createTranslator, detectDeviceLocale } from "./i18n";
import {
  dateInput, numberText, parseDateInput, parseReading, readFields, readVolume, readingText,
  volumeField, volumeText, type ReadFields,
} from "./formatting";

const JOURNAL_KEY = "tankdelta.journal";
const PRIVACY = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/en/privacy/";
const SUPPORT = "mailto:cs@seorilabs.com";

type Translator = ReturnType<typeof createTranslator>;
type Page =
  | { kind: "home" | "history" | "settings" }
  | { kind: "tank"; tank?: Tank }
  | { kind: "before" | "detail" | "after"; session: ChangeSession };

type Palette = {
  background: string; surface: string; ink: string; muted: string;
  edge: string; accent: string; soft: string; onAccent: string; error: string;
};

const light: Palette = {
  background: "#eef6f4", surface: "#ffffff", ink: "#182e2b", muted: "#455e58",
  edge: "#879d96", accent: "#195c51", soft: "#d8ede8", onAccent: "#ffffff", error: "#992d2a",
};

const dark: Palette = {
  background: "#152522", surface: "#20332f", ink: "#edf6f3", muted: "#b4cbc4",
  edge: "#72928a", accent: "#9fddce", soft: "#294843", onAccent: "#142e27", error: "#ffb4aa",
};

const localeNames: Record<SupportedLocale, string> = {
  en: "English", ko: "한국어", ja: "日本語", de: "Deutsch", fr: "Français", es: "Español",
  "pt-BR": "Português (Brasil)", it: "Italiano", nl: "Nederlands", pl: "Polski", tr: "Türkçe",
  id: "Bahasa Indonesia", vi: "Tiếng Việt", "zh-Hans": "简体中文", "zh-Hant": "繁體中文",
};

function Action({ label, onPress, colors, primary = false, disabled = false, selected }: {
  label: string; onPress: () => void; colors: Palette; primary?: boolean; disabled?: boolean; selected?: boolean;
}) {
  const highlighted = primary || selected === true;
  const webSelection = Platform.OS === "web" && selected !== undefined
    ? { "aria-pressed": selected }
    : {};
  return (
    <Pressable
      {...webSelection}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: Platform.OS === "web" ? undefined : selected }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: highlighted ? colors.accent : colors.soft, opacity: pressed || disabled ? 0.65 : 1 },
      ]}
    >
      <Text style={[styles.actionText, { color: highlighted ? colors.onAccent : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

function Field({ label, value, onChange, colors, kind = "default", maxLength = 32, invalid = false }: {
  label: string; value: string; onChange: (value: string) => void; colors: Palette;
  kind?: "decimal-pad" | "default"; maxLength?: number; invalid?: boolean;
}) {
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label} keyboardType={kind} value={value} onChangeText={onChange}
        maxLength={maxLength} autoCorrect={false}
        style={[styles.input, { backgroundColor: colors.surface, color: colors.ink,
          borderColor: invalid ? colors.error : colors.edge }]}
      />
    </View>
  );
}

function ReadingInput({ label, value, onChange, colors, t, invalid }: {
  label: string; value: ReadFields; onChange: (value: ReadFields) => void;
  colors: Palette; t: Translator; invalid: boolean;
}) {
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: colors.ink }]}>{label}</Text>
      <View style={styles.wrap}>
        <Action label={`${label} · ${t("point")}`} colors={colors} selected={value.mode === "point"}
          onPress={() => onChange({ ...value, mode: "point" })} />
        <Action label={`${label} · ${t("range")}`} colors={colors} selected={value.mode === "range"}
          onPress={() => onChange({ ...value, mode: "range" })} />
      </View>
      <Field label={`${label}${value.mode === "range" ? ` · ${t("min")}` : ""} (mg/L)`} value={value.low}
        onChange={(low) => onChange({ ...value, low })} colors={colors} kind="decimal-pad" invalid={invalid} />
      {value.mode === "range" && (
        <Field label={`${label} · ${t("max")} (mg/L)`} value={value.high}
          onChange={(high) => onChange({ ...value, high })} colors={colors} kind="decimal-pad" invalid={invalid} />
      )}
    </View>
  );
}

function ErrorText({ message, colors }: { message: string | null; colors: Palette }) {
  return message ? (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.label, { color: colors.error }]}>
      {message}
    </Text>
  ) : null;
}

type FormProps = { colors: Palette; t: Translator; journal: Journal; locale: SupportedLocale; busy: boolean };

function TankForm({ tank, colors, t, journal, locale, busy, submit }: FormProps & {
  tank?: Tank; submit: (tank: Tank) => void;
}) {
  const [name, setName] = useState(tank?.name ?? "");
  const [volume, setVolume] = useState(volumeField(tank?.volumeMl ?? null, journal.unit, locale));
  const [error, setError] = useState(false);

  function save() {
    const ml = readVolume(volume, journal.unit, locale);
    if (!name.trim() || ml === null || ml < MIN_TANK_VOLUME || ml > MAX_TANK_VOLUME) {
      setError(true);
      return;
    }
    submit({ id: tank?.id ?? journal.nextId, name: name.trim(), volumeMl: ml });
  }

  return (
    <>
      <Field label={t("tankName")} value={name} onChange={setName} colors={colors} maxLength={64}
        invalid={error && !name.trim()} />
      <Field label={`${t("tankVolume")} (${journal.unit === "gal" ? "US gal" : "L"})`}
        value={volume} onChange={setVolume} colors={colors} kind="decimal-pad" invalid={error} />
      <ErrorText message={error ? t("tankError") : null} colors={colors} />
      <Action label={t("saveTank")} onPress={save} colors={colors} primary disabled={busy} />
    </>
  );
}

function BeforeForm({ session, colors, t, journal, locale, busy, submit }: FormProps & {
  session: ChangeSession; submit: (session: ChangeSession) => void;
}) {
  const [amount, setAmount] = useState(volumeField(session.plannedMl, journal.unit, locale));
  const [before, setBefore] = useState(readFields(session.before, locale));
  const [source, setSource] = useState(readFields(session.source, locale));
  const [invalid, setInvalid] = useState({ amount: false, before: false, source: false });
  const hasError = invalid.amount || invalid.before || invalid.source;

  function save(requireForecast: boolean) {
    const ml = readVolume(amount, journal.unit, locale);
    const parsedBefore = parseReading(before, locale);
    const parsedSource = parseReading(source, locale);
    const validation = {
      amount: ml === null ? Boolean(amount.trim()) || requireForecast : !validChangeVolume(ml, session.volumeMl),
      before: !parsedBefore && (requireForecast || !!before.low.trim() || (before.mode === "range" && !!before.high.trim())),
      source: !parsedSource && (requireForecast || !!source.low.trim() || (source.mode === "range" && !!source.high.trim())),
    };
    setInvalid(validation);
    if (Object.values(validation).some(Boolean)) return;
    const now = Date.now();
    const sameReading = (a: NitrateReading | null, b: NitrateReading | null) =>
      a?.low === b?.low && a?.high === b?.high;
    submit({
      ...session, plannedMl: ml, before: parsedBefore, source: parsedSource,
      beforeAt: parsedBefore ? (sameReading(parsedBefore, session.before) ? session.beforeAt ?? now : now) : null,
      sourceAt: parsedSource ? (sameReading(parsedSource, session.source) ? session.sourceAt ?? now : now) : null,
    });
  }

  const amountMl = readVolume(amount, journal.unit, locale);
  return (
    <>
      <Field label={`${t("planned")} (${journal.unit === "gal" ? "US gal" : "L"})`} value={amount}
        onChange={setAmount} colors={colors} kind="decimal-pad" invalid={invalid.amount} />
      {amountMl !== null && validChangeVolume(amountMl, session.volumeMl) && (
        <Text style={{ color: colors.muted }}>
          {t("waterShare", { percent: numberText(amountMl / session.volumeMl * 100, locale) })}
        </Text>
      )}
      <ReadingInput label={t("before")} value={before} onChange={setBefore} colors={colors} t={t} invalid={invalid.before} />
      <ReadingInput label={t("source")} value={source} onChange={setSource} colors={colors} t={t} invalid={invalid.source} />
      <Text style={{ color: colors.muted }}>{t("nitrateHelp")}</Text>
      <ErrorText message={hasError ? t("inputError") : null} colors={colors} />
      <Action label={session.status === "complete" ? t("save") : t("preview")}
        onPress={() => save(true)} colors={colors} primary disabled={busy} />
      {session.status === "draft" && <Action label={t("saveDraft")}
        onPress={() => save(false)} colors={colors} disabled={busy} />}
    </>
  );
}

function AfterForm({ session, colors, t, journal, locale, busy, submit }: FormProps & {
  session: ChangeSession; submit: (session: ChangeSession) => void;
}) {
  const [amount, setAmount] = useState(volumeField(session.actualMl ?? session.plannedMl, journal.unit, locale));
  const [changed, setChanged] = useState(() => dateInput(session.changedAt ?? Date.now()));
  const [measured, setMeasured] = useState(() => dateInput(session.measuredAt ?? Date.now()));
  const [after, setAfter] = useState(readFields(session.after, locale));
  const [invalid, setInvalid] = useState({ amount: false, after: false, date: false });

  function save() {
    const actualMl = readVolume(amount, journal.unit, locale);
    const changedAt = parseDateInput(changed);
    const measuredAt = parseDateInput(measured);
    const parsedAfter = parseReading(after, locale);
    const validation = {
      amount: actualMl === null || !validChangeVolume(actualMl, session.volumeMl),
      after: !parsedAfter,
      date: changedAt === null || measuredAt === null || measuredAt < changedAt,
    };
    setInvalid(validation);
    if (Object.values(validation).some(Boolean)) return;
    submit(completeSession(session, { actualMl, changedAt, measuredAt, after: parsedAfter }));
  }

  return (
    <>
      <Field label={`${t("actual")} (${journal.unit === "gal" ? "US gal" : "L"})`} value={amount}
        onChange={setAmount} colors={colors} kind="decimal-pad" invalid={invalid.amount} />
      <ReadingInput label={t("after")} value={after} onChange={setAfter} colors={colors} t={t} invalid={invalid.after} />
      <Field label={`${t("changedAt")} (YYYY-MM-DD HH:mm)`} value={changed} onChange={setChanged}
        colors={colors} invalid={invalid.date} />
      <Field label={`${t("measuredAt")} (YYYY-MM-DD HH:mm)`} value={measured} onChange={setMeasured}
        colors={colors} invalid={invalid.date} />
      <ErrorText message={invalid.date ? t("dateError") : invalid.amount || invalid.after ? t("inputError") : null} colors={colors} />
      <Action label={t("saveComparison")} onPress={save} colors={colors} primary disabled={busy} />
    </>
  );
}

function ComparisonChart({ session, t, colors, locale }: {
  session: ChangeSession; t: Translator; colors: Palette; locale: SupportedLocale;
}) {
  const prediction = estimate(session);
  const rows = [
    { label: t("before"), value: session.before, appearance: "before" },
    { label: t("estimate"), value: prediction, appearance: "estimate" },
    { label: t("after"), value: session.after, appearance: "after" },
  ];
  const scale = Math.max(100, Math.ceil(Math.max(...rows.map(({ value }) => value?.high ?? 0)) / 500) * 500);
  const comparison = prediction && session.after ? compareReadings(prediction, session.after) : null;
  const delta = comparison?.delta;
  const deltaValue = typeof delta === "number" ? Math.abs(delta / 100) : null;
  const deltaText = deltaValue !== null && deltaValue > 0 && deltaValue < 0.01
    ? `<${numberText(0.01, locale)}`
    : deltaValue === null ? null : numberText(deltaValue, locale);
  const summary = comparison?.kind === "overlap" && delta === 0 ? t("equal")
    : comparison && deltaText !== null ? t(comparison.kind === "above" ? "deltaAbove" : "deltaBelow", { value: deltaText })
    : comparison ? t(comparison.kind) : null;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {summary && <Text accessibilityLiveRegion="polite" style={[styles.headline, { color: colors.accent }]}>{summary}</Text>}
      {rows.map(({ label, value, appearance }) => (
        <View key={appearance} style={styles.group}>
          <View style={styles.chartLabel}>
            <Text style={[styles.label, { color: colors.ink, flexShrink: 1 }]}>{label}</Text>
            <Text style={[styles.label, { color: colors.ink }]}>{value ? `${readingText(value, locale)} mg/L` : t("missing")}</Text>
          </View>
          {value && (
            <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={[styles.track, { backgroundColor: colors.soft }]}>
              <View style={[
                styles.mark,
                { left: `${value.low / scale * 100}%`, width: `${(value.high - value.low) / scale * 100}%`,
                  borderColor: appearance === "before" ? colors.muted : colors.accent,
                  backgroundColor: appearance === "estimate" ? colors.surface : appearance === "before" ? colors.muted : colors.accent },
                value.low === value.high && styles.dot,
              ]} />
            </View>
          )}
        </View>
      ))}
      <View style={styles.chartLabel}>
        <Text style={{ color: colors.muted }}>0</Text>
        <Text style={{ color: colors.muted }}>{numberText(scale / 100, locale)} mg/L</Text>
      </View>
      <Text style={{ color: colors.muted }}>{t("estimateHelp")}</Text>
    </View>
  );
}

function Workspace({ restart }: { restart: () => void }) {
  const colors = useColorScheme() === "dark" ? dark : light;
  const [deviceLocale] = useState(detectDeviceLocale);
  const [journal, setJournal] = useState<Journal | null>(null);
  const [page, setPage] = useState<Page>({ kind: "home" });
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const saving = useRef(false);
  const locale = journal?.locale ?? deviceLocale;
  const t = createTranslator(locale);

  async function hydrate(storage: KeyValueStoragePort) {
    try {
      setJournal(decodeJournal(await storage.getString(JOURNAL_KEY)));
    } catch {
      setLoadFailed(true);
    }
  }
  const runtime = useRuntime(hydrate);

  function go(next: Page) {
    if (saving.current) return;
    setConfirm(false);
    setMessage(null);
    setPage(next);
  }

  async function save(next: Journal, destination?: Page) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await runtime.storage.setString(JOURNAL_KEY, JSON.stringify(next));
      setJournal(next);
      if (destination) setPage(destination);
      setConfirm(false);
    } catch {
      setMessage("saveError");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function clearJournal() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const empty = initialJournal();
      const next = journal ? { ...empty, unit: journal.unit, locale: journal.locale } : empty;
      if (journal) {
        await runtime.storage.setString(JOURNAL_KEY, JSON.stringify(next));
      } else {
        await runtime.storage.deleteKey(JOURNAL_KEY);
      }
      setLoadFailed(false);
      setJournal(next);
      setPage({ kind: "home" });
      setConfirm(false);
    } catch {
      setMessage("deleteError");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function clearControls() {
    if (!confirm) {
      return <Action label={t("deleteAll")} colors={colors} onPress={() => setConfirm(true)} disabled={busy} />;
    }
    return (
      <>
        <Text style={{ color: colors.error }} accessibilityLiveRegion="polite">{t("deleteAllPrompt")}</Text>
        <View style={styles.wrap}>
          <Action label={t("cancel")} colors={colors} onPress={() => setConfirm(false)} disabled={busy} />
          <Action label={t("deleteAll")} colors={colors} onPress={() => void clearJournal()} disabled={busy} />
        </View>
      </>
    );
  }

  let content: ReactNode;
  let title = "TankDelta";
  let returnTo: Page = { kind: "home" };
  if (!runtime.ready || !journal) {
    content = loadFailed || runtime.ready ? (
      <>
        <ErrorText message={t("loadError")} colors={colors} />
        <Action label={t("retry")} colors={colors} onPress={restart} primary disabled={busy} />
        {clearControls()}
      </>
    ) : <ActivityIndicator color={colors.accent} accessibilityLabel="TankDelta" />;
  } else {
    const tank = journal.tanks.find(({ id }) => id === journal.selectedTankId);
    const draft = journal.sessions.find(({ tankId, status }) => tankId === tank?.id && status === "draft");
    const completed = journal.sessions.filter(({ tankId, status }) => tankId === tank?.id && status === "complete")
      .sort((a, b) => (b.changedAt ?? 0) - (a.changedAt ?? 0) || b.id - a.id);
    const form = { colors, t, journal, locale, busy };
    const storeSession = (session: ChangeSession) => void save(saveSession(journal, session), { kind: "detail", session });
    const openSettings = () => go({ kind: "settings" });
    if (page.kind === "home") {
      const recent = completed[0];
      content = (
        <>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.headline, { color: colors.ink }]}>{tank?.name ?? t("firstTank")}</Text>
            <Text style={{ color: colors.muted }}>{tank
              ? `${t("tankVolume")} · ${volumeText(tank.volumeMl, journal.unit, locale)}` : t("homeHelp")}</Text>
            {tank && <Action label={draft ? t("resume") : t("newChange")} colors={colors} primary
              onPress={() => go(draft
                ? { kind: "detail", session: draft }
                : { kind: "before", session: startSession(journal.nextId, tank) })} />}
            {!tank && <Action label={t("addTank")} colors={colors} primary onPress={() => go({ kind: "tank" })} />}
          </View>
          {recent && <Text style={{ color: colors.muted }}>
            {`${t("lastChange")} · ${recent.changedAt === null ? "" : dateInput(recent.changedAt)} · ${readingText(recent.after!, locale)} mg/L`}
          </Text>}
          {tank && <View style={styles.wrap}>
            <Action label={t("history")} colors={colors} onPress={() => go({ kind: "history" })} />
            <Action label={t("editTank")} colors={colors} onPress={() => go({ kind: "tank", tank })} />
            <Action label={t("addTank")} colors={colors} onPress={() => go({ kind: "tank" })} />
          </View>}
          {journal.tanks.length > 1 && (
            <View style={styles.group}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>{t("tanks")}</Text>
              <View style={styles.wrap}>{journal.tanks.map(({ id, name }) => (
                <Action key={id} label={name} colors={colors} selected={id === tank?.id} disabled={busy}
                  onPress={() => void save({ ...journal, selectedTankId: id })} />
              ))}</View>
            </View>
          )}
          <Action label={t("settings")} colors={colors} onPress={openSettings} />
        </>
      );
    } else if (page.kind === "tank") {
      title = t(page.tank ? "editTank" : "addTank");
      content = <TankForm {...form} tank={page.tank} submit={(next) => void save(withTank(journal, next), { kind: "home" })} />;
    } else if (page.kind === "before" || page.kind === "after") {
      const { session } = page;
      const persistedSession = journal.sessions.some(({ id }) => id === session.id);
      if (persistedSession) returnTo = { kind: "detail", session };
      title = t(page.kind === "before" ? "beforeTitle" : "afterTitle");
      content = page.kind === "before" ? <BeforeForm {...form} session={session} submit={storeSession} />
        : <AfterForm {...form} session={session} submit={storeSession} />;
    } else if (page.kind === "detail") {
      const { session } = page;
      const shownVolume = session.actualMl ?? session.plannedMl;
      title = t(session.status === "complete" ? "result" : "forecast");
      if (session.status === "complete") returnTo = { kind: "history" };
      content = (
        <>
          <ComparisonChart {...form} session={session} />
          {shownVolume !== null && (
            <Text style={{ color: colors.muted }}>
              {`${t(session.actualMl === null ? "planned" : "actual")} · ${volumeText(shownVolume, journal.unit, locale)}`}
            </Text>
          )}
          {session.measuredAt !== null && <Text style={{ color: colors.muted }}>
            {`${t("measuredAt")} · ${dateInput(session.measuredAt)}`}
          </Text>}
          <Action label={t(estimate(session) ? "addAfter" : "completeInputs")} colors={colors}
            onPress={() => go({ kind: estimate(session) ? "after" : "before", session })} primary />
          {estimate(session) && <Action label={t("editBefore")} colors={colors} onPress={() => go({ kind: "before", session })} />}
          {confirm ? (
            <>
              <Text style={{ color: colors.error }} accessibilityLiveRegion="polite">{t("deleteConfirm")}</Text>
              <View style={styles.wrap}>
                <Action label={t("cancel")} colors={colors} onPress={() => setConfirm(false)} disabled={busy} />
                <Action label={t("delete")} colors={colors} onPress={() => void save({
                  ...journal, sessions: journal.sessions.filter(({ id }) => id !== session.id),
                }, returnTo)} disabled={busy} />
              </View>
            </>
          ) : <Action label={t("delete")} colors={colors} onPress={() => setConfirm(true)} />}
        </>
      );
    } else if (page.kind === "history") {
      title = t("history");
      content = (
        <>
          {tank && <Text style={[styles.sectionTitle, { color: colors.ink }]}>{tank.name}</Text>}
          {completed.length === 0 && <Text style={{ color: colors.muted }}>{t("emptyHistory")}</Text>}
          {completed.map((session) => (
            <Pressable key={session.id} accessibilityRole="button" onPress={() => go({ kind: "detail", session })}
              style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {session.changedAt === null ? "" : dateInput(session.changedAt)}
              </Text>
              <Text style={{ color: colors.muted }}>
                {`${t("actual")} ${volumeText(session.actualMl!, journal.unit, locale)} · ${t("estimate")} ${readingText(estimate(session)!, locale)} mg/L · ${t("after")} ${readingText(session.after!, locale)} mg/L`}
              </Text>
              <Text style={[styles.label, { color: colors.accent }]}>{t("openRecord")}</Text>
            </Pressable>
          ))}
          {journal.everCompleted && <HistoryBanner allowed={runtime.consent.canRequestAds} background={colors.background} />}
        </>
      );
    } else {
      title = t("settings");
      const chooseLanguage = (language: SupportedLocale | null) => void save({ ...journal, locale: language });
      const openLink = (url: string) => void Linking.openURL(url).catch(() => setMessage("linkError"));
      content = (
        <>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>{t("units")}</Text>
          <View style={styles.wrap}>
            {(["L", "gal"] as const).map((unit) => (
              <Action key={unit} label={unit === "gal" ? "US gal" : "L"} colors={colors} selected={journal.unit === unit}
                disabled={busy} onPress={() => void save({ ...journal, unit })} />
            ))}
          </View>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>{t("language")}</Text>
          <View style={styles.wrap}>
            <Action label={t("system")} colors={colors} selected={journal.locale === null} disabled={busy}
              onPress={() => chooseLanguage(null)} />
            {(Object.keys(APP_TRANSLATIONS) as SupportedLocale[]).map((key) => (
              <Action key={key} label={localeNames[key]} colors={colors} selected={journal.locale === key}
                disabled={busy} onPress={() => chooseLanguage(key)} />
            ))}
          </View>
          {runtime.consent.isPrivacyOptionsRequired && <Action label={t("adChoices")} colors={colors}
            onPress={() => void runtime.openPrivacyOptions().catch(() => setMessage("linkError"))} />}
          <Action label={t("privacy")} colors={colors} onPress={() => openLink(PRIVACY)} />
          <Action label={t("support")} colors={colors} onPress={() => openLink(SUPPORT)} />
          {clearControls()}
        </>
      );
    }
  }

  useEffect(() => {
    if (Platform.OS !== "android" || page.kind === "home") return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      go(returnTo);
      return true;
    });
    return () => back.remove();
  });

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colors === dark ? "light" : "dark"} />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView key={page.kind} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            {page.kind !== "home" && <Action label={t("back")} colors={colors} disabled={busy} onPress={() => go(returnTo)} />}
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>{title}</Text>
          </View>
          {content}
          <ErrorText message={message ? t(message) : null} colors={colors} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  const [launch, setLaunch] = useState(0);
  return <SafeAreaProvider><Workspace key={launch} restart={() => setLaunch(launch + 1)} /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { width: "100%", maxWidth: 600, alignSelf: "center", padding: 16, paddingBottom: 36, gap: 16 },
  header: { gap: 12, alignItems: "flex-start", paddingTop: 6, paddingBottom: 3 },
  title: { fontSize: 31, fontWeight: "800" },
  headline: { fontSize: 25, fontWeight: "800" },
  sectionTitle: { fontSize: 18, fontWeight: "700" },
  label: { fontSize: 15, fontWeight: "600" },
  card: { borderRadius: 20, padding: 16, gap: 13 },
  group: { gap: 5 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, minHeight: 50, fontSize: 17 },
  action: { minWidth: 48, minHeight: 48, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 10,
    alignItems: "center", justifyContent: "center", maxWidth: "100%" },
  actionText: { fontSize: 15, fontWeight: "700", textAlign: "center" },
  chartLabel: { alignItems: "flex-start", justifyContent: "space-between", flexDirection: "row", flexWrap: "wrap", gap: 8 },
  track: { height: 13, borderRadius: 8, marginHorizontal: 5 },
  mark: { minWidth: 2, height: 13, borderWidth: 2, borderRadius: 4, position: "absolute" },
  dot: { minWidth: 10, borderRadius: 7, marginLeft: -5 },
});

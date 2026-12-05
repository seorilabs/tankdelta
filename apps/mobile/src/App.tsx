import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AnchoredBanner, useAppBootstrap } from "@seorilabs/app-mobile-kit";
import {
  completeSampleTask,
  createInitialStarterTaskState,
  unlockBonusFeature,
} from "@seorilabs/product-core";
import { createTranslator, detectDeviceLocale } from "./i18n";

const COUNT_KEY = "starter.completed_count";

export function App() {
  const locale = useMemo(() => detectDeviceLocale(), []);
  const t = useMemo(() => createTranslator(locale), [locale]);

  const appSlug = process.env.EXPO_PUBLIC_APP_SLUG || "ad-app-starter";
  const privacyPolicyUrl =
    process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/privacy/";

  const [taskState, setTaskState] = useState(createInitialStarterTaskState);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const foundation = useAppBootstrap({
    appSlug,
    onHydrate: async (storage) => {
      const raw = await storage.getString(COUNT_KEY);
      if (raw) {
        const count = Number.parseInt(raw, 10) || 0;
        setTaskState((prev) => ({ ...prev, completedCount: count }));
      }
    },
  });

  const handlePrimaryAction = useCallback(async () => {
    const next = completeSampleTask(taskState);
    setTaskState(next);
    await foundation.storage.setString(COUNT_KEY, String(next.completedCount));
    await foundation.recordCoreTaskCompleted("interstitial_task_complete");
  }, [foundation, taskState]);

  const handleRewardedUnlock = useCallback(async () => {
    const result = await foundation.showRewardedUnlock("rewarded_unlock");
    if (result?.rewarded) {
      setTaskState((prev) => unlockBonusFeature(prev));
    }
  }, [foundation]);

  const handleDeleteAll = useCallback(() => {
    Alert.alert(t("settings.deleteConfirmTitle"), t("settings.deleteConfirmBody"), [
      { text: t("settings.cancel"), style: "cancel" },
      {
        text: t("settings.deleteConfirmAction"),
        style: "destructive",
        onPress: async () => {
          await foundation.clearAllLocalData();
          setTaskState(createInitialStarterTaskState());
          setSettingsOpen(false);
          Alert.alert(t("settings.deletedNotice"));
        },
      },
    ]);
  }, [foundation, t]);

  if (!foundation.ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("app.title")}</Text>
            <Text style={styles.subtitle}>{t("app.tagline")}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSettingsOpen(true)}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>{t("home.settingsButton")}</Text>
          </Pressable>
        </View>

        {/* Replace this starter workspace per product. Keep each app's IA and UI distinct. */}
        <View style={styles.main}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t("common.offlineBadge")}</Text>
          </View>

          <Text style={styles.metricText}>
            {t("home.completedCount", { count: taskState.completedCount })}
          </Text>

          {taskState.bonusUnlocked ? (
            <Text style={styles.unlockedText}>{t("home.bonusUnlocked")}</Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => void handlePrimaryAction()}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{t("home.primaryAction")}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => void handleRewardedUnlock()}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>{t("home.rewardedAction")}</Text>
          </Pressable>
        </View>

        <AnchoredBanner canRequestAds={foundation.consent.canRequestAds} />

        <Modal
          visible={settingsOpen}
          animationType="slide"
          transparent
          onRequestClose={() => setSettingsOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t("settings.title")}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSettingsOpen(false)}
                  style={styles.closeButton}
                >
                  <Text style={styles.closeButtonText}>{t("settings.close")}</Text>
                </Pressable>
              </View>

              {foundation.consent.isPrivacyOptionsRequired ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void foundation.openPrivacyOptions()}
                  style={styles.menuButton}
                >
                  <Text style={styles.menuButtonText}>{t("settings.privacyOptions")}</Text>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => void foundation.exportLocalBackup()}
                style={styles.menuButton}
              >
                <Text style={styles.menuButtonText}>{t("settings.exportBackup")}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(privacyPolicyUrl)}
                style={styles.menuButton}
              >
                <Text style={styles.menuButtonText}>{t("settings.privacyPolicy")}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={handleDeleteAll}
                style={[styles.menuButton, styles.dangerButton]}
              >
                <Text style={styles.dangerButtonText}>{t("settings.deleteAll")}</Text>
              </Pressable>

              <Text style={styles.supportText}>{t("settings.support")}</Text>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0F172A" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  title: { fontSize: 22, fontWeight: "700", color: "#F8FAFC" },
  subtitle: { fontSize: 13, color: "#94A3B8", marginTop: 2 },
  headerButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: "#1E293B",
  },
  headerButtonText: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  main: { flex: 1, paddingHorizontal: 20, justifyContent: "center", gap: 16 },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#1E293B",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: { color: "#38BDF8", fontSize: 12, fontWeight: "600" },
  metricText: { color: "#F8FAFC", fontSize: 28, fontWeight: "700" },
  unlockedText: { color: "#4ADE80", fontSize: 14, fontWeight: "600" },
  primaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  secondaryButtonText: { color: "#E2E8F0", fontSize: 15, fontWeight: "600" },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(2, 6, 23, 0.7)",
  },
  modalCard: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: { color: "#F8FAFC", fontSize: 18, fontWeight: "700" },
  closeButton: { minHeight: 48, minWidth: 48, justifyContent: "center", alignItems: "center" },
  closeButtonText: { color: "#94A3B8", fontSize: 14, fontWeight: "600" },
  menuButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  menuButtonText: { color: "#F8FAFC", fontSize: 15, fontWeight: "500" },
  dangerButton: { borderWidth: 1, borderColor: "#EF4444" },
  dangerButtonText: { color: "#FCA5A5", fontSize: 15, fontWeight: "600" },
  supportText: { color: "#94A3B8", fontSize: 12, textAlign: "center", marginTop: 4 },
});

export default App;

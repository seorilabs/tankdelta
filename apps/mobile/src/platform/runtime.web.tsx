import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { resolveSupportedLocale, type KeyValueStoragePort } from "@seorilabs/product-core";
import type { Hydrate, TankRuntime } from "./runtime-types";

const PREFIX = "tankdelta:";
const storage: KeyValueStoragePort = {
  async getString(key) { return localStorage.getItem(PREFIX + key); },
  async setString(key, value) {
    if (__DEV__ && sessionStorage.getItem(PREFIX + "fail-next-save") === "1") {
      sessionStorage.removeItem(PREFIX + "fail-next-save");
      throw new Error("simulated write failure");
    }
    localStorage.setItem(PREFIX + key, value);
  },
  async deleteKey(key) { localStorage.removeItem(PREFIX + key); },
  async clearAll() {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
  },
};

export function detectDeviceLocale() {
  return resolveSupportedLocale(navigator.language);
}

export function useRuntime(onHydrate: Hydrate): TankRuntime {
  const hydrate = useRef(onHydrate);
  const [ready, setReady] = useState(false);
  const [canRequestAds, setCanRequestAds] = useState(() =>
    __DEV__ && sessionStorage.getItem(PREFIX + "test-consent") === "granted");
  useEffect(() => {
    void hydrate.current(storage).finally(() => setReady(true));
  }, []);

  return {
    ready, storage, consent: { canRequestAds, isPrivacyOptionsRequired: __DEV__ },
    async openPrivacyOptions() { setCanRequestAds(false); },
  };
}

export function HistoryBanner({ allowed, background }: { allowed: boolean; background: string }) {
  if (!allowed || !__DEV__ || sessionStorage.getItem(PREFIX + "test-banner") !== "loaded") return null;
  return <View testID="history-test-banner" style={{ height: 50, backgroundColor: background }} />;
}

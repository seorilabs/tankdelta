import React from "react";
import { AnchoredBanner, useAppBootstrap } from "@seorilabs/app-mobile-kit";
import type { Hydrate, TankRuntime } from "./runtime-types";

export { detectDeviceLocale } from "@seorilabs/app-mobile-kit";

const BANNER_ONLY = { maxAppOpenPerDay: 0, minActionsBeforeInterstitial: Number.MAX_SAFE_INTEGER };
const BANNER_ID = process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID;

export function useRuntime(onHydrate: Hydrate): TankRuntime {
  return useAppBootstrap({ appSlug: "tankdelta", dbName: "tankdelta.db", adPolicy: BANNER_ONLY, onHydrate });
}

export function HistoryBanner({ allowed, background }: { allowed: boolean; background: string }) {
  return <AnchoredBanner canRequestAds={allowed} unitId={BANNER_ID} backgroundColor={background} />;
}

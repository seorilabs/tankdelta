import { describe, expect, it } from "vitest";
import {
  AdFrequencyGuard,
  completeSampleTask,
  createInitialAdFrequencyState,
  createInitialStarterTaskState,
  unlockBonusFeature,
} from "../src/index.js";

describe("product-core with @seorilabs/app-core", () => {
  it("transitions app-specific starter task state purely", () => {
    const initial = createInitialStarterTaskState();
    const afterTask = completeSampleTask(initial);
    const unlocked = unlockBonusFeature(afterTask);

    expect(initial.completedCount).toBe(0);
    expect(afterTask.completedCount).toBe(1);
    expect(unlocked.bonusUnlocked).toBe(true);
  });

  it("exposes shared AdFrequencyGuard from @seorilabs/app-core", () => {
    const now = Date.parse("2026-12-02T09:00:00.000Z");
    const guard = new AdFrequencyGuard(createInitialAdFrequencyState(now));
    expect(guard.canShowInterstitial(now, true).reason).toBe("first_session_exempt");
  });
});

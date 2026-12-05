/**
 * Replace this sample pure domain module with your product's unique business logic.
 * Shared ports, ad policies, review gating, i18n, and backup envelopes live in @seorilabs/app-core.
 */
export interface StarterTaskState {
  completedCount: number;
  bonusUnlocked: boolean;
}

export function createInitialStarterTaskState(): StarterTaskState {
  return { completedCount: 0, bonusUnlocked: false };
}

export function completeSampleTask(state: StarterTaskState): StarterTaskState {
  return {
    ...state,
    completedCount: state.completedCount + 1,
  };
}

export function unlockBonusFeature(state: StarterTaskState): StarterTaskState {
  return {
    ...state,
    bonusUnlocked: true,
  };
}

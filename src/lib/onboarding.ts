export const ONBOARDING_STORAGE_KEY = 'civitas_onboarding_state_v1';

export interface OnboardingState {
  completed: boolean;
  skipped: boolean;
  completedAt: string | null;
  lastStep: number;
}

const DEFAULT_STATE: OnboardingState = {
  completed: false,
  skipped: false,
  completedAt: null,
  lastStep: 0,
};

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function getOnboardingState(): OnboardingState {
  if (!canUseStorage()) return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    return {
      completed: Boolean(parsed.completed),
      skipped: Boolean(parsed.skipped),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
      lastStep: typeof parsed.lastStep === 'number' && parsed.lastStep >= 0 ? parsed.lastStep : 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function hasCompletedOnboarding(): boolean {
  const state = getOnboardingState();
  return state.completed || state.skipped;
}

export function saveOnboardingProgress(stepIndex: number): void {
  if (!canUseStorage()) return;
  try {
    const current = getOnboardingState();
    const next: OnboardingState = {
      ...current,
      lastStep: Math.max(0, stepIndex),
    };
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function markOnboardingCompleted(skipped = false): OnboardingState {
  const next: OnboardingState = {
    completed: !skipped,
    skipped,
    completedAt: new Date().toISOString(),
    lastStep: 0,
  };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }
  return next;
}

export function resetOnboardingState(): OnboardingState {
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }
  return { ...DEFAULT_STATE };
}

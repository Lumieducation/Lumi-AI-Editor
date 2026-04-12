import type { RootState } from 'src/state';

// ----------------------------------------------------------------------

export const selectIsOnboardingMode = (state: RootState) => state.onboarding.isOnboardingMode;

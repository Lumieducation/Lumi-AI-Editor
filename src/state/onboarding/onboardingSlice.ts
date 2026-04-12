import { createSlice } from '@reduxjs/toolkit';

// ----------------------------------------------------------------------

const loadFromLocalStorage = <T,>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : defaultValue;
  } catch {
    return defaultValue;
  }
};

// ----------------------------------------------------------------------

interface OnboardingState {
  isOnboardingMode: boolean;
}

const initialState: OnboardingState = {
  isOnboardingMode: !loadFromLocalStorage<boolean>('onboarding_completed', false),
};

// ----------------------------------------------------------------------

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    onboardingCompleted(state) {
      state.isOnboardingMode = false;
    },
  },
});

export const { onboardingCompleted } = onboardingSlice.actions;
export default onboardingSlice.reducer;

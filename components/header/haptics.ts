// components/header/haptics.ts
// Provides haptic feedback on supported mobile devices.

export const triggerHaptic = (): void => {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(15);
    } catch (_err) {}
  }
};

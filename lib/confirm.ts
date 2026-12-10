// lib/confirm.ts
// Single choke point for browser-native confirm/prompt dialogs used by the
// admin CRUD flows. Centralized here so the eslint no-alert rule stays strict
// everywhere else and dialog usage remains greppable and typed.

export function confirmAction(message: string): boolean {
  if (typeof window === "undefined") return false;

  return window.confirm(message);
}

export function promptInput(message: string, fallback = ""): string | null {
  if (typeof window === "undefined") return null;

  return window.prompt(message, fallback);
}

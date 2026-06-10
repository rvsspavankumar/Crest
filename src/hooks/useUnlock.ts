"use client";

// Convenience hook for accessing the unlocked DEK from components.
// Components that need encryption/decryption use this to access the key.

import { useUnlockStore } from "@/stores/unlockStore";

export function useUnlock() {
  const { dekKey, isUnlocked, setDekKey, lock } = useUnlockStore();
  return { dekKey, isUnlocked, setDekKey, lock };
}

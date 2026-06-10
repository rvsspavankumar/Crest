// In-memory store for the user's unlocked DEK.
//
// IMPORTANT: This store is intentionally NOT persisted to localStorage,
// sessionStorage, or IndexedDB. The DEK lives in JavaScript heap memory
// only — when the tab closes, it's gone.
//
// Why? Persisting the DEK to disk would mean an attacker who steals the
// browser profile could decrypt the data. By keeping it in memory only,
// stealing data requires either (a) the user's password, or (b) live
// memory dumping while the tab is open.

import { create } from "zustand";

interface UnlockState {
  dekKey: CryptoKey | null;
  isUnlocked: boolean;
  setDekKey: (key: CryptoKey) => void;
  lock: () => void;
}

export const useUnlockStore = create<UnlockState>((set) => ({
  dekKey: null,
  isUnlocked: false,
  setDekKey: (key) => set({ dekKey: key, isUnlocked: true }),
  lock: () => set({ dekKey: null, isUnlocked: false }),
}));

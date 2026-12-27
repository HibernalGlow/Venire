import { signal } from "nsh";
import type { PtiloFoundationSettingsBinding } from "../../../packages/venire-ui/src/components/settings/PtiloFoundationSettingsPanel";

/**
 * In-memory stand-in for the original Rust `settings.get` / `settings.set` /
 * `settings.export` RPCs against `~/.freya/`.
 * `restart()` constructs a fresh binding from the persisted record, verifying
 * that no state lives only in a second NSH-side store.
 */
export function createMockPersistentStore(initial?: Record<string, unknown>) {
  const persisted: Record<string, unknown> = {
    "cards.feedLayoutMode": "masonry",
    "cards.cardMinWidthDp": 210,
    "cards.cardGridSpacingDp": 12,
    "cards.cardAspectMode": "MASONRY",
    "appearance.themeMode": "dark",
    ...(initial ?? {}),
  };
  let writeCount = 0;

  const binding: PtiloFoundationSettingsBinding = {
    getString: (key, fallback) => {
      const v = persisted[key];
      return v === undefined ? fallback : String(v);
    },
    getNumber: (key, fallback) => {
      const v = persisted[key];
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) ? n : fallback;
    },
    getBool: (key, fallback) => {
      const v = persisted[key];
      return typeof v === "boolean" ? v : fallback;
    },
    setValues: async (entries) => {
      for (const [key, value] of entries) {
        persisted[key] = value;
      }
      writeCount += 1;
    },
  };

  return {
    binding,
    snapshot: () => ({ ...persisted }),
    writeCount: () => writeCount,
    restart: () => createMockPersistentStore(persisted),
  };
}

export type MockPersistentStore = ReturnType<typeof createMockPersistentStore>;

export function reactiveStoreRef(initial: MockPersistentStore) {
  const store = signal<MockPersistentStore>(initial);
  return {
    store,
    restart: () => store.set(store().restart()),
  };
}

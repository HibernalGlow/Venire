/**
 * Pure reset helpers for `freyaSharedStore` (NSH-32 / NSH-39).
 *
 * Design invariants:
 * - Zero side effects and zero mutation of caller inputs.
 * - Single-site reset (`buildSiteLayoutResetPatch`) removes ONLY the requested
 *   non-`ptilo` workspace entry from `navigation.siteDockLayouts`, preserving
 *   all sibling sites and global `navigation.*` / `appearance.*` / `cards.*`.
 * - Global appearance reset (`buildGlobalAppearanceResetEntries`) returns the
 *   authoritative defaults for `appearance.*` (including all 9 `shape*` keys)
 *   without touching `navigation.*`, `cards.*`, `detail.*`, or `ptiloAccount`.
 * - Mobile `includeWulfperl = false` contract remains enforced by
 *   `resolveMobileDockTabs` in `freyaSharedStore.ts`.
 */

import { DEFAULT_VENIRE_SHAPE_CONFIG } from "../../packages/venire-ui/src/components/expressive";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";

export interface SiteLayoutResetPatchResult {
  readonly changed: boolean;
  readonly clearedWorkspaceId: string | null;
  readonly siteDockLayouts: Record<string, Record<string, unknown>>;
}

export interface SettingResetEntry {
  readonly key: string;
  readonly value: unknown;
}

function asPlainObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Removes a single site-scoped dock layout override from `navigation.siteDockLayouts`.
 * Blank IDs, `"ptilo"` (global default workspace), and missing keys are safe no-ops.
 */
export function buildSiteLayoutResetPatch(
  rawSiteDockLayouts: unknown,
  workspaceId: string,
): SiteLayoutResetPatchResult {
  const targetId = String(workspaceId ?? "").trim();
  const parsed = asPlainObject(rawSiteDockLayouts);
  const next: Record<string, Record<string, unknown>> = {};

  if (parsed) {
    for (const [k, v] of Object.entries(parsed)) {
      if (k === "ptiloAccount") continue;
      const entry = asPlainObject(v);
      if (entry) {
        next[k] = { ...entry };
      }
    }
  }

  if (!targetId || targetId.toLowerCase() === "ptilo" || !(targetId in next)) {
    return {
      changed: false,
      clearedWorkspaceId: null,
      siteDockLayouts: next,
    };
  }

  delete next[targetId];
  return {
    changed: true,
    clearedWorkspaceId: targetId,
    siteDockLayouts: next,
  };
}

/**
 * Returns the exact key/value entries to reset global appearance & shape settings
 * to `FREYA_PTILO_DEFAULTS` / `DEFAULT_VENIRE_SHAPE_CONFIG`.
 */
export function buildGlobalAppearanceResetEntries(): readonly SettingResetEntry[] {
  return [
    { key: "appearance.themeMode", value: FREYA_PTILO_DEFAULTS.appearance.brightness },
    { key: "appearance.themePackId", value: "material_3_expressive" },
    { key: "appearance.useDynamicColor", value: FREYA_PTILO_DEFAULTS.appearance.useDynamicColor },
    { key: "appearance.activeThemePresetId", value: FREYA_PTILO_DEFAULTS.appearance.activeThemePresetId },
    { key: "appearance.customSeedColor", value: "" },
    { key: "appearance.blackTheme", value: FREYA_PTILO_DEFAULTS.appearance.blackTheme },
    { key: "appearance.shapeMorphEnabled", value: DEFAULT_VENIRE_SHAPE_CONFIG.morphEnabled },
    { key: "appearance.shapeRandomTrigger", value: DEFAULT_VENIRE_SHAPE_CONFIG.randomTrigger },
    { key: "appearance.shapeRandomIntervalSeconds", value: DEFAULT_VENIRE_SHAPE_CONFIG.randomIntervalSeconds },
    { key: "appearance.shapeFixedHeroPreset", value: DEFAULT_VENIRE_SHAPE_CONFIG.fixedHeroPreset },
    { key: "appearance.shapeApplyAvatars", value: DEFAULT_VENIRE_SHAPE_CONFIG.applyAvatars },
    { key: "appearance.shapeApplyHero", value: DEFAULT_VENIRE_SHAPE_CONFIG.applyHero },
    { key: "appearance.shapeApplyEmptyStates", value: DEFAULT_VENIRE_SHAPE_CONFIG.applyEmptyStates },
    { key: "appearance.shapeApplyBadges", value: DEFAULT_VENIRE_SHAPE_CONFIG.applyBadges },
    { key: "appearance.shapeApplyMediaAccents", value: DEFAULT_VENIRE_SHAPE_CONFIG.applyMediaAccents },
  ];
}

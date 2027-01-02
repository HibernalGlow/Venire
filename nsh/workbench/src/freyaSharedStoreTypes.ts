/**
 * Type contracts and default Rust-backend adapter for `freyaSharedStore`.
 *
 * Extracted from `freyaSharedStore.ts` (V29-R71-NEON-SPLIT-FREYA-STORE) to keep
 * the reactive store entrypoint focused and <= 580 lines while preserving 100%
 * API compatibility via full re-exports from `freyaSharedStore.ts`.
 */

import type { VenireShapeConfig } from "../../packages/venire-ui/src/components/expressive";
import type { VenireBuiltinThemePackId, VenireThemeSeedSource } from "../../packages/venire-ui/src/tokens/theme_packs";
import type {
  PtiloCardAspectMode,
  PtiloCardInfoStyle,
  PtiloFeedLayoutMode,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  exportSettingsSnapshot,
  fetchSetting,
  fetchWorkspaces,
  fetchWorkspaceSession,
  saveSetting,
  saveWorkspaceSession,
  switchWorkspace,
  type WorkspaceDefRecord,
  type WorkspaceRegistryPayload,
  type WorkspaceSessionSnapshot,
} from "./ptiloBackend";
import type {
  MobileBubblePlacement,
  PtiloNavTabId,
  TopBarCustomizationConfig,
  TopBarHeaderItemRule,
  TopBarZoneConfig,
} from "./freyaSharedStoreHelpers";

export type {
  MobileBubblePlacement,
  PtiloNavTabId,
  TopBarHeaderItemRule,
  TopBarZoneConfig,
  TopBarCustomizationConfig,
};

export interface FreyaBackendAdapter {
  exportSettingsSnapshot(includeAccount?: boolean): Promise<Record<string, unknown>>;
  fetchSetting(key: string): Promise<string | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
  fetchWorkspaces(): Promise<WorkspaceRegistryPayload>;
  switchWorkspace(workspaceId: string): Promise<WorkspaceRegistryPayload>;
  fetchWorkspaceSession(workspaceId: string): Promise<WorkspaceSessionSnapshot>;
  saveWorkspaceSession(workspaceId: string, snapshot: WorkspaceSessionSnapshot): Promise<void>;
}

export const DEFAULT_ADAPTER: FreyaBackendAdapter = {
  exportSettingsSnapshot,
  fetchSetting,
  saveSetting,
  fetchWorkspaces,
  switchWorkspace,
  fetchWorkspaceSession,
  saveWorkspaceSession,
};

export interface FreyaSignalHandle<T> {
  (): T;
  set(value: T): void;
  update(fn: (prev: T) => T): void;
}

export interface FreyaStoreSignals {
  readonly snapshot: FreyaSignalHandle<Record<string, unknown>>;
  readonly kvCache: FreyaSignalHandle<Record<string, string>>;
  readonly hydrated: FreyaSignalHandle<boolean>;
  readonly workspaces: FreyaSignalHandle<readonly WorkspaceDefRecord[]>;
  readonly orderedWorkspaces: FreyaSignalHandle<readonly WorkspaceDefRecord[]>;
  readonly activeWorkspaceId: FreyaSignalHandle<string>;
  readonly sessions: FreyaSignalHandle<Record<string, WorkspaceSessionSnapshot>>;
}

export interface FreyaKvReaders {
  readonly stringValue: (key: string, fallback: string) => string;
  readonly boolValue: (key: string, fallback: boolean) => boolean;
  readonly numberValue: (key: string, fallback: number) => number;
  readonly hasKey: (key: string) => boolean;
}

export interface FreyaThemeSeedConfig {
  readonly themePack: VenireBuiltinThemePackId;
  readonly preset: string;
  readonly seed: string;
  readonly source: VenireThemeSeedSource;
  readonly customSeedColor: string | null;
  readonly useDynamicColor: boolean;
  readonly amoledBlack: boolean;
  readonly isEnergy: boolean;
  readonly isDark: boolean;
}

export interface FreyaCardDensityConfig {
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly aspectMode: PtiloCardAspectMode;
  readonly infoStyle: PtiloCardInfoStyle;
  readonly densityOffset: number;
  readonly cornerRadiusDp: number;
  readonly gridSpacingDp: number;
  readonly cardMinWidthDp: number;
  readonly cardShowTags: boolean;
  readonly cardTagDisplayMode: string;
  readonly cardShowAiBadge: boolean;
  readonly cardCompactBookmarkCount: boolean;
  readonly masonryMultiImageCarousel: boolean;
  readonly masonryHorizontalMode: boolean;
  readonly masonryHoverMagnifier: boolean;
  readonly masonrySwipeStepScroll: boolean;
  readonly socialFeedMinWidthDp: number;
  readonly socialMultiColumnThresholdDp: number;
  readonly socialPostColumnMode: string;
  readonly mergeSingleImagePosts: boolean;
  readonly socialHorizontalMode: boolean;
  readonly socialSwipeStepScroll: boolean;
}

export type FreyaCardDensityPatch = Partial<FreyaCardDensityConfig>;

export interface FreyaHydrateResult {
  workspace: WorkspaceDefRecord;
  session: WorkspaceSessionSnapshot;
  startupTab: PtiloNavTabId;
}

export interface FreyaWorkspaceSwitchResult {
  workspace: WorkspaceDefRecord;
  session: WorkspaceSessionSnapshot;
  targetTab: PtiloNavTabId;
}

export interface FreyaCustomizersExportSnapshot {
  schemaVersion: 1;
  topBar: {
    version: number;
    default: TopBarZoneConfig;
    pages: Readonly<Record<string, TopBarZoneConfig>>;
  };
  bubblePlacement: MobileBubblePlacement;
  dock: {
    mobileDockTabOrder: string[];
    mobileDockHiddenTabs: string[];
    labelMode: string;
    collapsed: boolean;
    showHub: boolean;
  };
  shape: VenireShapeConfig;
  cards: FreyaCardDensityConfig;
}

export interface FreyaCustomizersImportResult {
  migratedFromVersion: number;
  appliedKeys: string[];
}

export interface FreyaPersistenceDeps extends FreyaStoreSignals {
  readonly activeWorkspace: () => WorkspaceDefRecord;
  readonly stringValue: (key: string, fallback: string) => string;
  readonly boolValue: (key: string, fallback: boolean) => boolean;
  readonly resolveTopBarCustomization: () => TopBarCustomizationConfig;
  readonly resolveStartupTab: (
    ws?: WorkspaceDefRecord,
    session?: WorkspaceSessionSnapshot,
  ) => PtiloNavTabId;
  readonly shapeConfig: (
    options?: { readonly launchSeed?: number; readonly periodicTick?: number },
  ) => VenireShapeConfig;
  readonly cardDensityConfig: () => FreyaCardDensityConfig;
}

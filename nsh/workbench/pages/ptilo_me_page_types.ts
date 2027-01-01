/**
 * Extracted public types and `PtiloMePageProps` for `PtiloMePage.tsx`.
 * Re-exported verbatim from `PtiloMePage.tsx` to preserve all original exports
 * ([V29-R71-HEL-SPLIT-ME-1030]).
 */

import type { VenirePalettePreset } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type {
  MeThemePalette,
  MeWidgetPlacement,
  PtiloDownloadTaskSummary,
  PtiloMeAccountProfile,
  PtiloMeFreyaStorageMode,
} from "../../packages/venire-ui/src/components/me";
import type { VenireDownloadQueueView } from "../../packages/venire-ui/src/components/me/download_queue_adapter";
import type { MeLibraryPreviewItem } from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
import type { MeFrequentSettingRow } from "../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
import type { PtiloDownloadStoragePanelProps } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";

/** Compatible structural subset of `PtiloNavTabId` from `src/freyaSharedStore.ts`. */
export type PtiloMeNavTabId =
  | "recommend"
  | "discover"
  | "ranking"
  | "following"
  | "search"
  | "library"
  | "keep"
  | "watchLater"
  | "quickReview"
  | "stats"
  | "me"
  | "downloads"
  | "settings"
  | "browser"
  | "wulfperl";

/** Structural subset of `FreyaSharedStore` (`src/freyaSharedStore.ts`). */
export interface PtiloMeSharedStoreLike {
  isDark(): boolean;
  sidebarExpanded(): boolean;
  stringValue(key: string, fallback: string): string;
  boolValue(key: string, fallback: boolean): boolean;
  setSettingValue(key: string, value: unknown): Promise<void>;
  resolveTopBarConfigForPage?: (
    page: string,
  ) => import("../../packages/site-shell/src/shell/ptilo_top_bar_config").PtiloTopBarZoneConfig | null | undefined;
  resolveThemeSeedConfig?: () => {
    readonly preset: string;
    readonly customSeedColor: string | null;
    readonly amoledBlack: boolean;
  };
}

/** Structural subset of `AuthAccountSummary` (`src/ptiloBackend.ts`). */
export interface PtiloMeAccountSummaryLike {
  readonly userId: number;
  readonly userName: string;
  readonly userAccount: string;
  readonly avatarUrl?: string;
  readonly isPremium?: boolean;
}

/** Structural subset of `LivePtiloArtwork` (`src/ptiloBackend.ts`). */
export interface PtiloMeArtworkLike {
  readonly id: string;
  readonly title: string;
  readonly cover?: string | unknown;
  readonly previewUrl?: string;
  readonly seedColor?: string;
}

export interface PtiloMePageProps {
  /** Shared reactive store bound to `~/.freya/` via `src/freyaSharedStore.ts`. */
  readonly store?: PtiloMeSharedStoreLike;
  /** Optional explicit dark-mode getter (overrides `store.isDark()`). */
  readonly isDark?: () => boolean;
  /** Optional semantic palette selector (`"ptilo_sage"` | `"energy"`). */
  readonly palette?: () => MeThemePalette;
  /** Optional dynamic theme overrides (defaults to `store.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Optional explicit compact/mobile viewport getter. */
  readonly isPhone?: () => boolean;
  /** Optional top safe-area inset in logical px (e.g. from native `safe_area().top`). */
  readonly safeAreaTop?: number | (() => number);
  /** Optional bottom safe-area inset in logical px (e.g. from native `safe_area().bottom`). */
  readonly safeAreaBottom?: number | (() => number);
  /** True while backend account/stats/downloads are still loading. */
  readonly isLoading?: boolean;
  /** Optional explicit account summary from `fetchAuthStatus()`. */
  readonly activeAccount?: PtiloMeAccountSummaryLike | null;
  /** Optional explicit authentication flag from `fetchAuthStatus()`. */
  readonly authAuthenticated?: boolean;
  /** Optional flag indicating whether a previously saved session expired. */
  readonly authSessionExpired?: boolean;
  /** Optional flag indicating whether the native Rust backend is initialized. */
  readonly backendReady?: boolean;
  /** Optional Android Freya storage mode (`shared_authorized` / `private_sandbox` / `uninitialized`). */
  readonly freyaStorageMode?: () => PtiloMeFreyaStorageMode;
  /** Optional explicit profile (overrides `activeAccount`). */
  readonly profile?: PtiloMeAccountProfile;
  /** Optional live artwork items from `App.tsx` to populate library previews. */
  readonly bookmarkItems?: readonly PtiloMeArtworkLike[];
  readonly watchLaterItems?: readonly PtiloMeArtworkLike[];
  readonly historyItems?: readonly PtiloMeArtworkLike[];
  /** Explicit counts shown in `_MeDirectEntriesStrip` and widgets. */
  readonly bookmarkCount?: number;
  readonly keepCount?: number;
  readonly watchLaterCount?: number;
  readonly historyCount?: number;
  readonly downloadCount?: number;
  readonly followingArtistCount?: number;
  /** Download tasks for `MeDownloadsWidget` and active strip. */
  readonly downloadTasks?: readonly PtiloDownloadTaskSummary[];
  /** Optional `venire_state_core::domain::download::DownloadQueueView` projection. */
  readonly downloadQueueView?: VenireDownloadQueueView | null;
  /** Optional error message when reading the live download queue fails. */
  readonly downloadQueueError?: string | null;
  readonly completedDownloadCount?: number;
  readonly activeDownloadCount?: number;
  readonly failedDownloadCount?: number;
  readonly downloadProgressPct?: number;
  /** Optional Freya download storage panel props projected via `PtiloDownloadFacade` (`NSH-48`). */
  readonly downloadStoragePanelProps?: PtiloDownloadStoragePanelProps;
  /** Custom placements (defaults to real `~/.freya/` `FREYA_ME_PLACEMENTS`). */
  readonly placements?: readonly MeWidgetPlacement[];
  /** Frequent settings rows (defaults to built-in order). */
  readonly frequentSettings?: readonly MeFrequentSettingRow[];
  /** Optional initial state overrides for headless parity testing. */
  readonly initialEditing?: boolean;
  readonly initialShowAllWidgets?: boolean;
  /** Optional back button state. */
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  /** Navigation & action callbacks. */
  readonly onNavigateTab?: (tab: PtiloMeNavTabId) => void;
  readonly onOpenLibrarySection?: (section: number) => void;
  readonly onOpenDetail?: (item: MeLibraryPreviewItem) => void;
  readonly onOpenAuth?: () => void;
  readonly onImportCredentials?: () => void;
  readonly onOpenProfile?: () => void;
  readonly onOpenRecommendHistory?: () => void;
  readonly onOpenSimilarity?: () => void;
  readonly onOpenFollowingUsers?: () => void;
  readonly onOpenDownloadDirectory?: () => void;
  readonly onRefreshDownloads?: () => void;
  readonly onRetryAllFailedDownloads?: () => void;
  readonly onToggleSidebarExpanded?: () => void;
  readonly onOpenSettings?: () => void;
  readonly topBarBubble?: () => import("nsh").JSX.Element | null;
  readonly onOpenTopBarCustomizer?: () => void;
}

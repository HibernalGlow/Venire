import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
/**
 * Shell-level Quick Review page matching Flutter `PtiloQuickReviewPage`:
 * - Wired to Rust `quick_review.*` RPCs via `ptiloQuickReviewClient.ts` + 1:1 `QuickReviewController`
 * - Persists `~/.freya/` (`ptilo_settings_kv`) keys:
 *   `quickReview.controlConfig`, `quickReview.presentation`,
 *   `ptiloExtensions.completeBatchAdvances`, `quickReview.autoEnterReview`
 * - Renders Expressive Header (`SiteTitle` scroll-to-hide on feeds + mobile back button),
 *   Start Card, real `PtiloMasonryGrid` + `RecommendArtworkCard` + `Tree__PtiloSpringStackReviewStageState_build`,
 *   floating Control Dial / `QuickReviewBottomBar`, Options + Control Dial Customizer drawer,
 *   and End-Batch confirmation Dialog.
 */
import { cleanup, computed, effect, signal, untracked, View, type JSX } from "nsh";
import { resolvePtiloGridSpacing } from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { PtiloFeedDensityPopover } from "../../packages/venire-ui/src/components/discover/PtiloFeedDensityPanel";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree__QuickReviewExpressiveHeader_build,
  Tree__QuickReviewStartCard_build,
  type QuickReviewHeaderActionSpec,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_chrome";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  parseQuickReviewControlConfig,
  QUICK_REVIEW_STORAGE_KEYS,
  resolveQuickReviewPresentation,
  serializeQuickReviewControlConfig,
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewPresentationMode,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import {
  bindFeedDensityPanelProps,
  createFeedDensityCruxController,
} from "../src/feedDensityCruxBridge";
import {
  QuickReviewController,
  QuickReviewLayout,
  QuickReviewMedia,
  QuickReviewMediaLabel,
  QuickReviewPreferences as QuickReviewPreferencesModel,
  QuickReviewReadState,
  QuickReviewResetScope as QuickReviewResetScopeEnum,
  QuickReviewSource,
  QuickReviewSourceLabel,
} from "../src/flutter_parity/venire_quick_review/models_and_geometry";
import type {
  QuickReviewPreferences,
  QuickReviewResetScope,
} from "../src/flutter_parity/venire_quick_review/quick_review_widgets";
import type { FreyaSharedStore } from "../src/freyaSharedStore";
import { SiteChrome, SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { resolveCachedImageUrl, type LivePtiloArtwork } from "../src/ptiloBackend";
import {
  advanceQuickReviewRpc,
  endQuickReviewBatchRpc,
  loadQuickReviewStateRpc,
  markQuickReviewBatchReadRpc,
  markQuickReviewSeenPageRpc,
  markQuickReviewWorkStatusRpc,
  nextSavedQuickReviewBatchRpc,
  previousQuickReviewBatchRpc,
  quickReviewKeyForArtwork,
  resetQuickReviewRpc,
  resolveQuickReviewBatchWorks,
  saveQuickReviewPreferencesRpc,
  saveQuickReviewViewportRpc,
  startQuickReviewRpc,
  undoQuickReviewRpc,
  type QuickReviewRpcResponse,
} from "../src/ptiloQuickReviewClient";
import {
  formatQuickReviewPersistError,
  PERSIST_OPERATION_LABELS,
  PRESENTATION_LABELS,
  QuickReviewEndBatchDialog,
  QuickReviewFeedView,
  QuickReviewFloatingControls,
  QuickReviewOptionsDrawer,
  QuickReviewPersistErrorBanner,
  type QuickReviewPersistError,
} from "./ptilo_quick_review_shell_parts";
import { TopBarConfiguredActions } from "../src/topBarZoneAdapter";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";

export {
  formatQuickReviewPersistError,
  type QuickReviewPersistError,
} from "./ptilo_quick_review_shell_parts";

const PRESENTATION_CYCLE: readonly QuickReviewPresentationMode[] = [
  "masonry",
  "grid",
  "social",
  "stack",
];

export interface PtiloQuickReviewShellPageProps {
  readonly store: FreyaSharedStore;
  readonly isCompact: boolean;
  readonly artworks: readonly LivePtiloArtwork[];
  readonly bookmarkedIds: readonly string[];
  readonly keptIds: readonly string[];
  readonly bubbleCount?: number;
  readonly accountId?: () => number;
  readonly hasAccount?: () => boolean;
  readonly backendReady?: () => boolean;
  readonly isDark?: () => boolean;
  readonly viewportWidth?: () => number;
  readonly onBack?: () => void;
  readonly onOpenDetail: (id: string, item?: LivePtiloArtwork, page?: number) => void;
  readonly onOpenReader?: (art: LivePtiloArtwork, page?: number) => void | Promise<void>;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark: (id: string, item?: LivePtiloArtwork) => void;
  readonly onToggleKeep: (art: LivePtiloArtwork) => void;
  readonly onOpenBubbles?: () => void;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onPersistError?: (error: QuickReviewPersistError) => void;
}

export function PtiloQuickReviewShellPage(
  props: PtiloQuickReviewShellPageProps,
): JSX.Element {
  const { store } = props;
  const chrome = SiteChrome();
  const theme = useVenireExpressiveTheme();
  const material = SystemMaterial();
  const scheme = () => theme().colors;
  const isDark = () => (props.isDark ? props.isDark() : store.isDark());
  const accountId = () => props.accountId?.() ?? 0;
  const hasAccount = () => props.hasAccount?.() ?? accountId() > 0;
  const backendReady = () => props.backendReady?.() ?? false;

  const pageWidth = signal(0);
  const effectiveWidth = () => pageWidth() || props.viewportWidth?.() || (props.isCompact ? 390 : 1120);
  const hPad = () => (props.isCompact ? 12 : 20);

  const fallbackConfig = parseQuickReviewControlConfig(
    FREYA_PTILO_DEFAULTS.quickReview.controlConfig as unknown as Record<string, unknown>,
  );
  const readConfig = (): PtiloQuickReviewControlConfig => {
    const raw = store.stringValue(QUICK_REVIEW_STORAGE_KEYS.controlConfig, "");
    return raw ? parseQuickReviewControlConfig(raw) : fallbackConfig;
  };
  const readPresentation = (): QuickReviewPresentationMode =>
    resolveQuickReviewPresentation(
      (k) => store.stringValue(k, ""),
      (k, fb) => store.boolValue(k, fb),
      FREYA_PTILO_DEFAULTS.quickReview.presentation,
    );

  const initialPresentation = readPresentation();
  const localConfig = signal<PtiloQuickReviewControlConfig>(readConfig());
  const localPresentation = signal<QuickReviewPresentationMode>(initialPresentation);
  const localAutoAdvance = signal(
    store.boolValue(
      QUICK_REVIEW_STORAGE_KEYS.autoAdvance,
      FREYA_PTILO_DEFAULTS.layout.quickReviewAutoAdvance,
    ),
  );
  const localAutoEnter = signal(
    store.boolValue(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview, true),
  );

  const densityCrux = createFeedDensityCruxController(store, { destination: "quickReview" });
  const cardConfig = computed(() => store.cardDensityConfig());
  const showDensityPopover = signal(false);
  const showOptionsPanel = signal(false);
  const endBatchConfirmOpen = signal(false);
  const persistBusy = signal(false);
  const userEndedBatch = signal(false);
  const activeIndex = signal(0);
  const lastPersistError = signal<QuickReviewPersistError | null>(null);
  const batchWorks = signal<readonly LivePtiloArtwork[]>([]);
  const resolvedStackCovers = signal<Readonly<Record<string, string>>>({});
  const workCache = new Map<string, LivePtiloArtwork>();

  const ctrl = new QuickReviewController({
    accountId: accountId(),
    useStackMode: initialPresentation === "stack",
    autoAdvance: localAutoAdvance(),
  });
  const ctrlVersion = signal(0);
  const onCtrlChanged = () => ctrlVersion.update((v) => v + 1);
  ctrl.addListener(onCtrlChanged);

  let loadEpoch = 0;
  cleanup(() => {
    loadEpoch++;
    ctrl.removeListener(onCtrlChanged);
    ctrl.dispose();
  });

  const candidateIdsFromProps = (): readonly string[] =>
    props.artworks.map((a) => quickReviewKeyForArtwork(a));

  const syncBatchWorks = async (
    workIds: readonly string[],
    rawWorks?: readonly Record<string, unknown>[],
    fetchMissing = true,
  ) => {
    const epoch = loadEpoch;
    const resolved = await resolveQuickReviewBatchWorks({
      workIds,
      rawWorks,
      knownPool: props.artworks,
      cache: workCache,
      fetchMissingDetails: fetchMissing && backendReady(),
    });
    if (epoch !== loadEpoch) return;
    batchWorks.set(resolved);
    const savedIdx = ctrl.currentBatch?.currentIndex ?? 0;
    activeIndex.set(
      resolved.length > 0 ? Math.max(0, Math.min(savedIdx, resolved.length - 1)) : 0,
    );
  };

  const applyRpcResponse = async (
    res: QuickReviewRpcResponse,
    targetAccount: number,
  ): Promise<boolean> => {
    if (res.error) {
      ctrl.setExternalError(res.error);
      return false;
    }
    if (res.state) {
      try {
        ctrl.restoreFromJson(res.state, targetAccount);
      } catch {
        // Fallback when backend returns state for default guest account 0
        ctrl.restoreFromJson(res.state, Number(res.state.accountId ?? targetAccount));
      }
    }
    const batchIds =
      ctrl.currentBatch?.workIds ??
      (Array.isArray(res.currentBatch?.workIds)
        ? res.currentBatch!.workIds.map((w) => String(w))
        : []);
    if (batchIds.length > 0) {
      await syncBatchWorks(batchIds, res.works, true);
    } else {
      batchWorks.set([]);
      activeIndex.set(0);
    }
    return true;
  };

  const runAction = async (fn: () => Promise<void>) => {
    await ctrl.runBusyAction(fn);
  };

  const handleStartBatch = (refresh = false) => {
    userEndedBatch.set(false);
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = await startQuickReviewRpc(acct, refresh);
        await applyRpcResponse(res, acct);
        return;
      }
      const candidates = candidateIdsFromProps();
      ctrl.startBatch(candidates);
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    });
  };

  const handlePreviousBatch = () => {
    if (!ctrl.canGoPreviousBatch) return;
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = await previousQuickReviewBatchRpc(acct);
        await applyRpcResponse(res, acct);
        return;
      }
      ctrl.previousBatch();
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    });
  };

  const handleNextBatch = () => {
    userEndedBatch.set(false);
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = ctrl.canGoNextSavedBatch
          ? await nextSavedQuickReviewBatchRpc(acct)
          : await advanceQuickReviewRpc(acct);
        await applyRpcResponse(res, acct);
        return;
      }
      ctrl.nextBatch(candidateIdsFromProps());
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    });
  };

  const handleCompleteBatch = () => {
    if (!ctrl.currentBatch) return;
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const prevBatchId = ctrl.currentBatch?.id ?? null;
        const markRes = await markQuickReviewBatchReadRpc(acct);
        const ok = await applyRpcResponse(markRes, acct);
        if (!ok) return;
        if (localAutoAdvance()) {
          const advRes = await advanceQuickReviewRpc(acct, prevBatchId);
          await applyRpcResponse(advRes, acct);
        }
        return;
      }
      ctrl.completeBatch(candidateIdsFromProps(), localAutoAdvance());
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    });
  };

  const handleConfirmEndBatch = () => {
    endBatchConfirmOpen.set(false);
    userEndedBatch.set(true);
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = await endQuickReviewBatchRpc(acct);
        await applyRpcResponse(res, acct);
        return;
      }
      ctrl.endBatch();
      batchWorks.set([]);
      activeIndex.set(0);
    });
  };

  const handleUndo = () => {
    if (!ctrl.canUndo) return;
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = await undoQuickReviewRpc(acct);
        await applyRpcResponse(res, acct);
        return;
      }
      ctrl.undoLast();
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    });
  };

  const handleSavePreferences = async (next: QuickReviewPreferences): Promise<boolean> => {
    const model = new QuickReviewPreferencesModel({
      layout: next.layout as QuickReviewLayout,
      source: next.source as QuickReviewSource,
      batchSize: next.batchSize,
      filterRead: next.filterRead,
      includePartialImages: next.includePartialImages,
      media: next.media as QuickReviewMedia,
      openDetailOnImageTap: next.openDetailOnImageTap,
    });
    if (backendReady()) {
      let ok = false;
      await runAction(async () => {
        const acct = accountId();
        const res = await saveQuickReviewPreferencesRpc(acct, model.toJson());
        ok = await applyRpcResponse(res, acct);
        if (ok && localAutoEnter() && !ctrl.currentBatch) {
          const startRes = await startQuickReviewRpc(acct, false);
          await applyRpcResponse(startRes, acct);
        }
      });
      if (ok) showOptionsPanel.set(false);
      return ok;
    }
    ctrl.savePreferences(model);
    if (localAutoEnter() && props.artworks.length > 0) {
      ctrl.startBatch(candidateIdsFromProps());
      await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
    } else {
      batchWorks.set([]);
    }
    showOptionsPanel.set(false);
    return true;
  };

  const handleResetRead = (scope: QuickReviewResetScope) => {
    showOptionsPanel.set(false);
    void runAction(async () => {
      if (backendReady()) {
        const acct = accountId();
        const res = await resetQuickReviewRpc(acct, scope);
        await applyRpcResponse(res, acct);
        if (localAutoEnter() && !ctrl.currentBatch) {
          const startRes = await startQuickReviewRpc(acct, false);
          await applyRpcResponse(startRes, acct);
        }
        return;
      }
      ctrl.resetRead(
        scope === "currentBatch"
          ? QuickReviewResetScopeEnum.currentBatch
          : QuickReviewResetScopeEnum.account,
      );
      if (localAutoEnter() && props.artworks.length > 0) {
        ctrl.startBatch(candidateIdsFromProps());
        await syncBatchWorks(ctrl.currentBatch?.workIds ?? [], undefined, false);
      } else {
        batchWorks.set([]);
      }
    });
  };

  const handleTapWork = (art: LivePtiloArtwork, page = 0) => {
    const key = quickReviewKeyForArtwork(art);
    const pageCount = art.pageCount ?? art.pageUrls?.length ?? 1;
    ctrl.markPageSeen(key, page, pageCount, art.sourceLabel.toLowerCase(), "illust");
    if (backendReady()) {
      void markQuickReviewSeenPageRpc(
        accountId(),
        key,
        page,
        pageCount,
        art.sourceLabel.toLowerCase(),
        "illust",
      ).catch(() => {});
    }
    if (ctrl.preferences.openDetailOnImageTap) {
      props.onOpenDetail(art.id, art, page);
    }
  };

  const handleSkipWork = (art: LivePtiloArtwork) => {
    const key = quickReviewKeyForArtwork(art);
    ctrl.markWorkStatus(key, QuickReviewReadState.skipped);
    if (backendReady()) {
      void markQuickReviewWorkStatusRpc(accountId(), key, QuickReviewReadState.skipped).catch(
        () => {},
      );
    }
  };

  const handleToggleBookmark = (art: LivePtiloArtwork) => {
    props.onToggleBookmark(art.id, art);
    const key = quickReviewKeyForArtwork(art);
    const pageCount = art.pageCount ?? art.pageUrls?.length ?? 1;
    ctrl.recordBookmarked(key, pageCount);
  };

  const handleAdvanceIndex = (nextIdx: number) => {
    activeIndex.set(nextIdx);
    const batch = ctrl.currentBatch;
    if (!batch) return;
    ctrl.saveViewportForBatch({
      targetBatchId: batch.id,
      scrollIndex: nextIdx,
      scrollOffset: 0,
      currentIndex: nextIdx,
    });
    if (backendReady()) {
      void saveQuickReviewViewportRpc(accountId(), batch.id, {
        currentIndex: nextIdx,
        scrollIndex: nextIdx,
      }).catch(() => {});
    }
  };

  // Boot & account/backend reactive sync
  effect(() => {
    const acct = accountId();
    const ready = backendReady();
    const epoch = ++loadEpoch;
    void untracked(async () => {
      if (ready) {
        await runAction(async () => {
          const res = await loadQuickReviewStateRpc(acct);
          if (epoch !== loadEpoch) return;
          await applyRpcResponse(res, acct);
          if (!ctrl.currentBatch && localAutoEnter() && !userEndedBatch()) {
            const startRes = await startQuickReviewRpc(acct, false);
            if (epoch !== loadEpoch) return;
            await applyRpcResponse(startRes, acct);
          }
        });
      } else {
        if (!ctrl.currentBatch && localAutoEnter() && !userEndedBatch() && props.artworks.length > 0) {
          ctrl.startBatch(candidateIdsFromProps());
        }
        if (ctrl.currentBatch) {
          await syncBatchWorks(ctrl.currentBatch.workIds, undefined, false);
        }
      }
    });
  });

  // Resolve cached Pixiv cover URLs when in stack mode so images never 403
  effect(() => {
    if (localPresentation() !== "stack") return;
    const works = batchWorks();
    if (works.length === 0) return;
    const existing = untracked(resolvedStackCovers);
    const epoch = loadEpoch;
    for (const art of works.slice(0, 12)) {
      if (existing[art.id]) continue;
      const raw =
        (typeof art.cover === "string" && art.cover.trim()) ||
        art.previewUrl ||
        art.pagePreviewUrls?.[0] ||
        art.pageUrls?.[0];
      if (!raw) continue;
      void resolveCachedImageUrl(raw, art.sourceLabel)
        .then((resolved) => {
          if (epoch !== loadEpoch || !resolved) return;
          resolvedStackCovers.update((prev) =>
            prev[art.id] === resolved ? prev : { ...prev, [art.id]: resolved },
          );
        })
        .catch(() => {});
    }
  });

  // Settings persistence helpers
  const persistSettingAsync = async (
    key: string,
    operation: string,
    value: string | boolean,
  ): Promise<boolean> => {
    persistBusy.set(true);
    try {
      await store.setSettingValue(key, value);
      const current = lastPersistError();
      if (current && current.key === key) lastPersistError.set(null);
      return true;
    } catch (err: unknown) {
      const record = formatQuickReviewPersistError(key, operation, err);
      lastPersistError.set(record);
      props.onPersistError?.(record);
      return false;
    } finally {
      persistBusy.set(false);
    }
  };

  const persistConfig = (next: PtiloQuickReviewControlConfig) => {
    localConfig.set(next);
    const encoded = JSON.stringify(
      serializeQuickReviewControlConfig(next, { includeLegacySlots: true }),
    );
    void persistSettingAsync(QUICK_REVIEW_STORAGE_KEYS.controlConfig, "controlConfig", encoded);
  };

  const persistPresentationAsync = async (
    mode: QuickReviewPresentationMode,
  ): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.presentation,
      "presentation",
      mode,
    );
    if (ok) {
      localPresentation.set(mode);
      ctrl.setUseStackMode(mode === "stack");
    }
    return ok;
  };

  const persistAutoAdvanceAsync = async (enabled: boolean): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.autoAdvance,
      "autoAdvance",
      enabled,
    );
    if (ok) {
      localAutoAdvance.set(enabled);
      ctrl.setAutoAdvance(enabled);
    }
    return ok;
  };

  const persistAutoEnterAsync = async (enabled: boolean): Promise<boolean> => {
    const ok = await persistSettingAsync(
      QUICK_REVIEW_STORAGE_KEYS.autoEnterReview,
      "autoEnterReview",
      enabled,
    );
    if (ok) localAutoEnter.set(enabled);
    return ok;
  };

  const cyclePresentation = () => {
    const idx = PRESENTATION_CYCLE.indexOf(localPresentation());
    const next = PRESENTATION_CYCLE[(idx + 1) % PRESENTATION_CYCLE.length] ?? "masonry";
    void persistPresentationAsync(next);
  };

  const handleDispatchDialAction = (action: QuickReviewDialActionId) => {
    switch (action) {
      case "complete_batch":
        handleCompleteBatch();
        break;
      case "next_batch":
        handleNextBatch();
        break;
      case "previous_batch":
        handlePreviousBatch();
        break;
      case "end_batch":
        endBatchConfirmOpen.set(true);
        break;
      case "open_bubbles":
        props.onOpenBubbles?.();
        break;
      case "toggle_layout":
        cyclePresentation();
        break;
      case "open_settings":
        showOptionsPanel.set(true);
        break;
      default:
        break;
    }
  };

  const bookmarkedSet = computed(() => new Set(props.bookmarkedIds));
  const keptSet = computed(() => new Set(props.keptIds));
  const densityView = () => densityCrux.view();

  // Reactive readouts tied to `ctrlVersion()`
  const snapshot = computed(() => {
    void ctrlVersion();
    const prefs = ctrl.preferences;
    const batch = ctrl.currentBatch;
    return {
      hasActiveBatch: batch !== null,
      reviewedCount: ctrl.reviewedCount,
      totalCount: batch?.totalItemCount ?? batchWorks().length,
      batchIndex: ctrl.batchIndex,
      batchHistoryCount: ctrl.batchHistoryCount,
      canGoPreviousBatch: ctrl.canGoPreviousBatch,
      canGoNextSavedBatch: ctrl.canGoNextSavedBatch,
      canUndo: ctrl.canUndo,
      busy: ctrl.busy,
      error: ctrl.error,
      mediaLabel: QuickReviewMediaLabel[prefs.media] ?? "仅图片",
      sourceLabel: hasAccount()
        ? (QuickReviewSourceLabel[prefs.source] ?? "关注动态")
        : "本地历史",
      preferences: {
        layout: prefs.layout,
        source: prefs.source,
        batchSize: prefs.batchSize,
        filterRead: prefs.filterRead,
        includePartialImages: prefs.includePartialImages,
        media: prefs.media,
        openDetailOnImageTap: prefs.openDetailOnImageTap,
      } satisfies QuickReviewPreferences,
    };
  });

  const persistError = () => lastPersistError();
  const persistErrorText = () => {
    const err = persistError();
    if (!err) return null;
    return `保存设置失败（${PERSIST_OPERATION_LABELS[err.operation] ?? err.operation}）：${err.message}，请重试或稍后再试。`;
  };

  const headerActions = (): readonly QuickReviewHeaderActionSpec[] => {
    const s = snapshot();
    const mode = localPresentation();
    const actions: QuickReviewHeaderActionSpec[] = [
      {
        id: "undo",
        label: "撤销",
        enabled: s.canUndo && !s.busy,
        onPress: handleUndo,
      },
      {
        id: "layout",
        label: PRESENTATION_LABELS[mode],
        enabled: !s.busy,
        onPress: cyclePresentation,
      },
      ...(mode !== "stack"
        ? [
            {
              id: "density",
              label: "密度",
              enabled: !s.busy,
              onPress: () => showDensityPopover.update((v) => !v),
            } satisfies QuickReviewHeaderActionSpec,
          ]
        : []),
      {
        id: "settings",
        label: "设置",
        enabled: !s.busy,
        onPress: () => showOptionsPanel.set(true),
      },
    ];
    if (props.onOpenBubbles) {
      const count = props.bubbleCount ?? 0;
      actions.push({
        id: "bubbles",
        label: count > 0 ? `气泡(${count})` : "气泡",
        enabled: true,
        onPress: props.onOpenBubbles,
      });
    }
    return actions;
  };

  const renderHeader = () => {
    const s = snapshot();
    return (
      <Tree__QuickReviewExpressiveHeader_build
        title="快速回顾"
        reviewedCount={s.reviewedCount}
        totalCount={s.totalCount}
        batchIndex={s.batchIndex}
        batchHistoryCount={s.batchHistoryCount}
        hasActiveBatch={s.hasActiveBatch}
        busy={s.busy || persistBusy()}
        hasAccount={hasAccount()}
        isPhone={props.isCompact}
        mediaLabel={s.mediaLabel}
        sourceLabel={s.hasActiveBatch ? `${s.sourceLabel} · ${s.mediaLabel}` : null}
        showBackButton={props.isCompact && Boolean(props.onBack)}
        onBack={props.onBack}
        actions={headerActions()}
        actionsSlot={() => {
          const s = snapshot();
          const mode = localPresentation();
          const bubbleCount = props.bubbleCount ?? 0;
          return (
            <TopBarConfiguredActions
              testID="quick-review-topbar-actions"
              zoneConfig={() => store.resolveTopBarConfigForPage("quickReview")}
              ruleSource="topBarActions"
              size={() => 32}
              spacing={2}
              showCustomizeInOverflow={Boolean(props.onOpenTopBarCustomizer)}
              onOpenCustomize={props.onOpenTopBarCustomizer}
              actions={[
                {
                  id: "undo",
                  testID: "quick-review-action-undo",
                  label: "撤销",
                  defaultPlacement: "visible",
                  onPress: s.canUndo && !s.busy ? handleUndo : undefined,
                  renderIcon: () => <VenireGlyph name="undo" size={15} />,
                },
                {
                  id: "layout",
                  testID: "quick-review-action-layout",
                  label: PRESENTATION_LABELS[mode],
                  defaultPlacement: "visible",
                  onPress: !s.busy ? cyclePresentation : undefined,
                  renderIcon: () => <VenireGlyph name="dashboard" size={15} />,
                },
                ...(mode !== "stack"
                  ? [
                      {
                        id: "density",
                        testID: "quick-review-action-density",
                        label: "密度",
                        defaultPlacement: "visible" as const,
                        onPress: !s.busy ? () => showDensityPopover.update((v) => !v) : undefined,
                        renderIcon: () => <VenireGlyph name="sliders" size={15} />,
                      },
                    ]
                  : []),
                {
                  id: "settings",
                  testID: "quick-review-action-settings",
                  label: "设置",
                  defaultPlacement: "visible",
                  onPress: !s.busy ? () => showOptionsPanel.set(true) : undefined,
                  renderIcon: () => <VenireGlyph name="settings" size={15} />,
                },
                ...(props.onOpenBubbles
                  ? [
                      {
                        id: "bubbles",
                        testID: "quick-review-action-bubbles",
                        label: bubbleCount > 0 ? `气泡(${bubbleCount})` : "气泡",
                        defaultPlacement: "visible" as const,
                        onPress: props.onOpenBubbles,
                        renderIcon: () => <VenireGlyph name="workspaces" size={15} />,
                      },
                    ]
                  : []),
              ]}
            />
          );
        }}
        onOpenCustomize={props.onOpenTopBarCustomizer}
      />
    );
  };

  const isStackMode = () => localPresentation() === "stack";
  const showFeedChromeHeader = () => Boolean(chrome) && !isStackMode();

  return (
    <View
      testID="ptilo-quick-review-shell-page"
      onLayout={({ bounds }) => pageWidth.set(bounds.size.width)}
      accessibilityLabel="快速回顾壳层页面"
      accessibilityState={{ disabled: false }}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        position: "relative",
        backgroundColor: material.content(scheme().surface),
      }}
    >
      {!chrome || showFeedChromeHeader() ? (
        <SiteTitle>
          <View style={{ paddingHorizontal: hPad(), paddingTop: 6 }}>{renderHeader()}</View>
        </SiteTitle>
      ) : (
        <View style={{ paddingHorizontal: hPad(), paddingTop: props.isCompact ? 8 : 6 }}>
          {renderHeader()}
        </View>
      )}

      {persistErrorText() ? (
        <QuickReviewPersistErrorBanner
          isCompact={props.isCompact}
          errorText={persistErrorText()!}
          onDismiss={() => lastPersistError.set(null)}
        />
      ) : null}


      {!snapshot().hasActiveBatch ? (
        <SiteScroll class="flex-1">
          <View
            style={{
              flex: 1,
              width: "100%",
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: hPad(),
              paddingVertical: props.isCompact ? 20 : 36,
            }}
          >
            <Tree__QuickReviewStartCard_build
              sourceLabel={snapshot().sourceLabel}
              mediaLabel={snapshot().mediaLabel}
              batchSize={snapshot().preferences.batchSize}
              filterRead={snapshot().preferences.filterRead}
              includePartialImages={snapshot().preferences.includePartialImages}
              hasAccount={hasAccount()}
              compact={props.isCompact}
              enabled={!snapshot().busy}
              canGoPreviousBatch={snapshot().canGoPreviousBatch}
              error={snapshot().error}
              onStart={() => handleStartBatch(false)}
              onPreviousBatch={handlePreviousBatch}
              onSettings={() => showOptionsPanel.set(true)}
            />
          </View>
        </SiteScroll>
      ) : isStackMode() ? (
        <View style={{ flex: 1, minHeight: 0, width: "100%" }}>
          <QuickReviewFeedView
            presentation="stack"
            isCompact={props.isCompact}
            isDark={isDark}
            contentWidth={Math.max(240, effectiveWidth() - hPad() * 2)}
            busy={snapshot().busy}
            works={batchWorks()}
            currentIndex={activeIndex()}
            bookmarkedSet={bookmarkedSet()}
            keptSet={keptSet()}
            resolvedStackCovers={resolvedStackCovers()}
            gridSpacing={resolvePtiloGridSpacing(densityView().grid_spacing_dp ?? 10)}
            cornerRadius={densityView().corner_radius_dp ?? cardConfig().cornerRadiusDp}
            cardMinWidth={densityView().masonry_min_width_dp ?? 210}
            densityOffset={densityView().density_offset ?? 0}
            aspectMode={densityView().aspect_mode ?? "masonry"}
            infoStyle={densityView().info_style ?? "overlay"}
            showTags={densityView().card_show_tags ?? true}
            showAiBadge={cardConfig().cardShowAiBadge}
            enableMultiCarousel={densityView().masonry_multi_image_carousel ?? true}
            getReadBadge={(art) => {
              void ctrlVersion();
              return ctrl.readBadgeLabel(
                quickReviewKeyForArtwork(art),
                art.pageCount ?? art.pageUrls?.length ?? 1,
                bookmarkedSet().has(art.id),
              );
            }}
            onAdvanceIndex={handleAdvanceIndex}
            onTapWork={handleTapWork}
            onOpenDetail={(art, page) => props.onOpenDetail(art.id, art, page)}
            onOpenReader={props.onOpenReader}
            onOpenArtist={props.onOpenArtist}
            onToggleBookmark={handleToggleBookmark}
            onToggleKeep={props.onToggleKeep}
            onSkipWork={handleSkipWork}
            onStartNextBatch={handleNextBatch}
            onOpenSettings={() => showOptionsPanel.set(true)}
          />
          <QuickReviewFloatingControls
            presentation="stack"
            isCompact={props.isCompact}
            hasActiveBatch={snapshot().hasActiveBatch}
            enabled={!snapshot().busy && !persistBusy()}
            canGoPreviousBatch={snapshot().canGoPreviousBatch}
            canGoNextSavedBatch={snapshot().canGoNextSavedBatch}
            bubbleCount={props.bubbleCount ?? 0}
            controlConfig={localConfig()}
            onPreviousBatch={handlePreviousBatch}
            onNextBatch={handleNextBatch}
            onCompleteBatch={handleCompleteBatch}
            onEndBatch={() => endBatchConfirmOpen.set(true)}
            onOpenBubbles={props.onOpenBubbles}
            onDispatchDialAction={handleDispatchDialAction}
          />
        </View>
      ) : (
        <View style={{ flex: 1, minHeight: 0, width: "100%", position: "relative" }}>
          <SiteScroll class="flex-1">
            <View
              style={{
                paddingLeft: hPad(),
                paddingRight: hPad(),
                paddingTop: showFeedChromeHeader() ? 8 : 6,
                paddingBottom: 92,
              }}
            >
              <QuickReviewFeedView
                presentation={localPresentation()}
                isCompact={props.isCompact}
                isDark={isDark}
                contentWidth={Math.max(240, effectiveWidth() - hPad() * 2)}
                busy={snapshot().busy}
                works={batchWorks()}
                currentIndex={activeIndex()}
                bookmarkedSet={bookmarkedSet()}
                keptSet={keptSet()}
                resolvedStackCovers={resolvedStackCovers()}
                gridSpacing={resolvePtiloGridSpacing(densityView().grid_spacing_dp ?? 10)}
                cornerRadius={densityView().corner_radius_dp ?? cardConfig().cornerRadiusDp}
                cardMinWidth={densityView().masonry_min_width_dp ?? 210}
                densityOffset={densityView().density_offset ?? 0}
                aspectMode={densityView().aspect_mode ?? "masonry"}
                infoStyle={densityView().info_style ?? "overlay"}
                showTags={densityView().card_show_tags ?? true}
                showAiBadge={cardConfig().cardShowAiBadge}
                enableMultiCarousel={densityView().masonry_multi_image_carousel ?? true}
                getReadBadge={(art) => {
                  void ctrlVersion();
                  return ctrl.readBadgeLabel(
                    quickReviewKeyForArtwork(art),
                    art.pageCount ?? art.pageUrls?.length ?? 1,
                    bookmarkedSet().has(art.id),
                  );
                }}
                onAdvanceIndex={handleAdvanceIndex}
                onTapWork={handleTapWork}
                onOpenDetail={(art, page) => props.onOpenDetail(art.id, art, page)}
                onOpenReader={props.onOpenReader}
                onOpenArtist={props.onOpenArtist}
                onToggleBookmark={handleToggleBookmark}
                onToggleKeep={props.onToggleKeep}
                onSkipWork={handleSkipWork}
                onStartNextBatch={handleNextBatch}
                onOpenSettings={() => showOptionsPanel.set(true)}
              />
            </View>
          </SiteScroll>
          <QuickReviewFloatingControls
            presentation={localPresentation()}
            isCompact={props.isCompact}
            hasActiveBatch={snapshot().hasActiveBatch}
            enabled={!snapshot().busy && !persistBusy()}
            canGoPreviousBatch={snapshot().canGoPreviousBatch}
            canGoNextSavedBatch={snapshot().canGoNextSavedBatch}
            bubbleCount={props.bubbleCount ?? 0}
            controlConfig={localConfig()}
            onPreviousBatch={handlePreviousBatch}
            onNextBatch={handleNextBatch}
            onCompleteBatch={handleCompleteBatch}
            onEndBatch={() => endBatchConfirmOpen.set(true)}
            onOpenBubbles={props.onOpenBubbles}
            onDispatchDialAction={handleDispatchDialAction}
          />
        </View>
      )}

      <QuickReviewOptionsDrawer
        open={showOptionsPanel()}
        isCompact={props.isCompact}
        preferences={snapshot().preferences}
        hasAccount={hasAccount()}
        hasBatch={snapshot().hasActiveBatch}
        busy={snapshot().busy || persistBusy()}
        presentation={localPresentation()}
        autoAdvance={localAutoAdvance()}
        autoEnterReview={localAutoEnter()}
        controlConfig={localConfig()}
        saveError={() => lastPersistError()?.message ?? snapshot().error}
        onDismiss={() => showOptionsPanel.set(false)}
        onPresentationChange={async (next) => {
          if (next !== "stack" && next !== "masonry" && next !== "grid" && next !== "social") {
            return false;
          }
          return await persistPresentationAsync(next);
        }}
        onAutoAdvanceChange={persistAutoAdvanceAsync}
        onAutoEnterReviewChange={persistAutoEnterAsync}
        onSavePreferences={handleSavePreferences}
        onResetRead={handleResetRead}
        onConfigChange={persistConfig}
        onResetConfig={() => persistConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
      />

      <PtiloFeedDensityPopover
        testID="quick-review-density-popover"
        open={showDensityPopover}
        onOpenChange={(open) => showDensityPopover.set(open)}
        anchorTop={props.isCompact ? 62 : 58}
        anchorRight={hPad}
        {...bindFeedDensityPanelProps(densityCrux)}
        showTimeline={false}
        showDesktopOnly={!props.isCompact}
        showWeightedWall={false}
      />

      <QuickReviewEndBatchDialog
        open={endBatchConfirmOpen()}
        reviewedCount={snapshot().reviewedCount}
        totalCount={snapshot().totalCount}
        onCancel={() => endBatchConfirmOpen.set(false)}
        onConfirm={handleConfirmEndBatch}
      />
    </View>
  );
}

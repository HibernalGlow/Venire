import { readerLayerVisible } from "./src/PtiloReaderHost";
import { isSkwirVideoPath } from "./src/skwirOpenContract";
/**
 * Embedded Wulfperl / Skwir sidebar tab inside Venire's NSH shell.
 *
 * - Desktop macOS with `libvenire_skwir_view.dylib`: mounts the original
 *   borderless Skwir `NSView` (`dev.venire/skwir`) and routes `open` events
 *   (images, CBZ/ZIP/CBR/RAR archives, folders) into NSH `RossiNativeReader`,
 *   restoring the exact native Skwir return context on exit.
 * - Cross-platform / fallback browser: roots & volumes + Skwir tag facets +
 *   natural-sorted grid/list browser with click-to-open into `RossiNativeReader`,
 *   sibling book navigation, and full return-context restoration.
 * - Android / Ptilo builds remain 100% isolated from Skwir binaries via
 *   `#[cfg(target_os = "macos")]` in `ext/venire-skwir-native`.
 */

import {
  cleanup,
  computed,
  effect,
  nativeComponent,
  untracked,
  platform,
  signal,
  Text,
  View,
  type NativeComponentRef,
} from "nsh";
import { SkwirNative } from "venire-skwir-native";
import { SiteChrome } from "./src/MobileSiteChrome";
import { nativeWorkspaceViewStyle } from "./src/nativeWorkspaceView";
import type { RossiImageDetailPayload } from "../packages/reader-kit/src/rossi";
import { useVenireExpressiveTheme } from "../packages/venire-ui/src/components/expressive";
import {
  editLocalTag,
  fetchAvailableRoots,
  fetchSkwirTagIndex,
  getWulfperlStatus,
  listLocalDirectory,
  openWulfperlSource,
  type SkwirDisplayTag,
  type SkwirTagIndexResult,
  type WulfperlFileEntry,
  type WulfperlRootLocation,
  type WulfperlSourceInfo,
} from "./src/wulfperlBackend";
import {
  buildSkwirSetOptionsCommand,
  buildSkwirThemePalette,
  dispatchSkwirEvent,
  isNavigableSkwirPath,
  type SkwirBookNavigation,
} from "./src/skwirOpenContract";
import {
  SkwirReaderSessionController,
  resolveSkwirEntryClickAction,
  type SkwirReaderLaunchRequest,
  type SkwirReaderOrigin,
  type SkwirReaderReturnContext,
  type SkwirViewMode,
} from "./src/skwirReaderBridge";
import { loadRossiShelf, recordBreezeReadingProgress } from "./src/rossiBackend";
import {
  WULFPERL_HISTORY_PLUGIN_ID,
  extractWulfperlProgressItems,
  extractWulfperlTitle,
  formatWulfperlChapterTitle,
} from "./src/wulfperlHistorySync";
import { WulfperlSkwirReaderPane } from "./src/WulfperlSkwirReaderPane";
import {
  WulfperlSkwirBrowserPane,
  WulfperlSkwirSidebarPane,
} from "./src/WulfperlSkwirSections";
import {
  WULFPERL_LABELS,
  buildWulfperlToolbarActionA11yLabel,
  canMountSkwirNativeView,
  filterWulfperlEntries,
  formatTagAdded,
  formatTagRemoved,
  formatWulfperlNativeFailureBanner,
} from "./src/wulfperlTabViewHelpers";
import {
  resolveSkwirPauseCacheAction,
  type SkwirRootsBootState,
} from "./src/skwirSessionCache";

/** The original Skwir macOS `NSView`, mounted only when the dylib is present. */
const SkwirNativeView = nativeComponent<
  {
    suspended?: boolean;
    compact?: boolean;
    path?: string;
    theme?: Record<string, unknown> | string;
    locale?: string;
  },
  { event: Record<string, unknown> }
>("dev.venire/skwir", {
  props: ["path", "theme", "locale", "suspended", "compact"],
  events: ["event"],
});

// The sidebar owns one lazy view. Search, selection and in-flight results
// stay with Skwir's original browser, never copied into a second store.
export function createSkwirMount(routes: {
  isRossiWorkspace?: () => boolean;
  skwirEnabled: () => boolean;
  selectedNav: () => string;
}) {
  const active = computed(() => !!routes.isRossiWorkspace?.() && routes.skwirEnabled() &&
    routes.selectedNav() === "wulfperl");
  const mounted = computed<boolean>(previous => routes.skwirEnabled() && (previous || active()));
  return {active, mounted};
}

export interface WulfperlSkwirTabViewProps {
  readonly active?: () => boolean;
  readonly compact: boolean;
  readonly viewportWidth?: () => number;
  readonly switcherOpen?: () => boolean;
  readonly isDark: () => boolean;
  readonly onToggleTheme: () => void;
  readonly locale?: string;
  readonly themeSeedColor?: string;
  readonly amoledBlack?: boolean;
  readonly isEnergy?: boolean;
  readonly penetrationEnabled?: boolean;
  readonly openFolderInNewTab?: boolean;
  readonly matchedPagesOnly?: boolean;
  readonly onLocationChanged?: (location: string) => void;
  readonly onToggleFavorite?: (path: string, name: string, isDirectory: boolean) => void;
  readonly onOptionsChanged?: (opts: {
    readonly penetrationEnabled?: boolean;
    readonly openFolderInNewTab?: boolean;
    readonly archiveAction?: string;
    readonly matchedPagesOnly?: boolean;
  }) => void;
  readonly onOpenReader?: (
    request: SkwirReaderLaunchRequest,
    source: WulfperlSourceInfo,
  ) => void;
  readonly onReaderClosed?: (context: SkwirReaderReturnContext) => void;
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
}

export function WulfperlSkwirTabView(props: WulfperlSkwirTabViewProps) {
  const status = getWulfperlStatus();
  const nativeAvailable =
    canMountSkwirNativeView(platform, true) && SkwirNative.available();
  const nativeMode = signal(nativeAvailable);
  const nativeStatus = signal<"idle" | "ready" | "failed">(nativeAvailable ? "idle" : "failed");
  const nativeError = signal<string | null>(null);
  let nativeRef: NativeComponentRef | null = null;
  let lastNativeLocation = "";

  const roots = signal<readonly WulfperlRootLocation[]>([]);
  const currentDir = signal("");
  const parentDir = signal<string | null>(null);
  const entries = signal<readonly WulfperlFileEntry[]>([]);
  const dirLoading = signal(false);
  const dirError = signal<string | null>(null);

  const tagIndex = signal<SkwirTagIndexResult | null>(null);
  const selectedTag = signal<string | null>(null);
  const searchQuery = signal("");
  const viewMode = signal<SkwirViewMode>("grid");

  // Unified Skwir → NSH Reader session state (Rossi-compatible)
  const readerSession = new SkwirReaderSessionController();
  const activeSource = signal<WulfperlSourceInfo | null>(null);
  const launch = signal<SkwirReaderLaunchRequest | null>(null);
  const active = props.active ?? (() => true);
  const suspended = () => !active() || !!launch() || readerLayerVisible();
  const newTagDraft = signal("");
  const tagEditFeedback = signal<string | null>(null);

  let dirSeq = 0;
  let pendingDirectory: string | null = null;
  let rootsBootState: SkwirRootsBootState = "idle";
  let disposed = false;
  cleanup(() => { disposed = true; dirSeq++; nativeRef = null; });

  const siteChrome = SiteChrome();
  const expressiveTheme = useVenireExpressiveTheme();
  const c = () => expressiveTheme().colors;
  const dark = () => props.isDark();
  const bg = () => (dark() && props.amoledBlack ? "#000000" : c().surface);
  const cardBg = () => c().surfaceContainerLow;
  const panelBg = () => c().surfaceContainerLowest;
  const borderColor = () => c().outlineVariant;
  const surfaceHigh = () => c().surfaceContainerHigh;
  const textPrimary = () => c().onSurface;
  const textMuted = () => c().onSurfaceVariant;
  const accent = () => c().primary;
  const accentSoft = () => c().secondaryContainer;

  const skwirTheme = (): Record<string, unknown> => {
    const colors = c();
    return buildSkwirThemePalette(dark(), {
      accent: colors.primary,
      accentInk: colors.onPrimary,
      bg: dark() && props.amoledBlack ? "#000000" : colors.surface,
      surface: colors.surfaceContainerLow,
      sidebar: colors.surfaceContainerLowest,
      text: colors.onSurface,
      textMuted: colors.onSurfaceVariant,
      border: colors.outlineVariant,
      outlineVariant: colors.primary,
      selection: colors.secondaryContainer,
      selectionText: colors.onSecondaryContainer,
      error: colors.error,
    });
  };

  const sectionColors = () => ({
    cardBg: cardBg(),
    panelBg: panelBg(),
    borderColor: borderColor(),
    surfaceHigh: surfaceHigh(),
    textPrimary: textPrimary(),
    textMuted: textMuted(),
    accent: accent(),
    accentSoft: accentSoft(),
  });

  const loadTagIndex = (rootPath: string) => {
    if (!status.available || !rootPath || suspended() || nativeMode()) return;
    const seq = dirSeq;
    void fetchSkwirTagIndex(rootPath, "", 20)
      .then((idx) => { if (seq === dirSeq) tagIndex.set(idx); })
      .catch(() => { if (seq === dirSeq) tagIndex.set(null); });
  };

  const openDirectory = (path: string, restore = false) => {
    if (!status.available || !path || nativeMode()) return;
    pendingDirectory = path;
    if (suspended()) return;
    const seq = ++dirSeq;
    dirLoading.set(true);
    dirError.set(null);
    if (!restore) selectedTag.set(null);

    void listLocalDirectory(path, false)
      .then((res) => {
        if (seq !== dirSeq) return;
        currentDir.set(res.path);
        parentDir.set(res.parentPath ?? null);
        entries.set(res.entries);
        loadTagIndex(res.path);
      })
      .catch((err) => {
        if (seq !== dirSeq) return;
        dirError.set(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (seq === dirSeq) {
          pendingDirectory = null;
          dirLoading.set(false);
        }
      });
  };

  const syncHistoryToSkwir = () => {
    try {
      const shelf = loadRossiShelf("history", "", "", 200);
      if (shelf.failed || !shelf.rows.length) return;
      const items = extractWulfperlProgressItems(shelf.rows);
      if (items.length > 0) {
        nativeRef?.command("syncReadingProgress", { items });
      }
    } catch {
      // Ignore when Rossi storage is unavailable in standalone tests.
    }
  };

  const recordSkwirProgress = (
    request: SkwirReaderLaunchRequest,
    pageIndex: number,
    pageCount?: number,
  ) => {
    // Never overwrite the full archive's reading progress with a tag-matched subset count.
    if (request.matchedOnly) return;
    const resolvedCount = pageCount && pageCount > 0 ? pageCount : undefined;
    try {
      recordBreezeReadingProgress({
        pluginId: WULFPERL_HISTORY_PLUGIN_ID,
        comicId: request.source,
        title: extractWulfperlTitle(request.source),
        chapterId: request.initialPageName || "local",
        chapterTitle: formatWulfperlChapterTitle(pageIndex, resolvedCount),
        chapterOrder: 0,
        pageIndex,
        pageCount: resolvedCount,
      });
    } catch {
      // Ignore if Breeze storage is not initialized.
    }
    nativeRef?.command("recordReadingProgress", {
      path: request.source,
      pageIndex,
      pageCount: resolvedCount,
    });
    if (request.initialPageName) {
      const entryPath = `${request.source.replace(/\/$/, "")}/${request.initialPageName}`;
      nativeRef?.command("recordReadingProgress", {
        path: entryPath,
        pageIndex,
        pageCount: resolvedCount,
      });
    }
  };

  const executeReaderLaunch = (request: SkwirReaderLaunchRequest | null) => {
    if (!request) return;
    activeSource.set(null);
    tagEditFeedback.set(null);
    launch.set(request);
  };

  // Open metadata only after the first native page event, off the launch path.
  const reportPage = (request: SkwirReaderLaunchRequest, page: number, pageCount?: number) => {
    if (launch()?.epoch !== request.epoch) return;
    const first = readerSession.snapshot.phase === "opening";
    readerSession.acceptNativePage(request.epoch, page);
    recordSkwirProgress(request, page, pageCount);
    // The embedded pane reads pages directly. Only the metadata callback
    // consumes the full page list, which would otherwise reopen the archive.
    if (!first || !props.onOpenReader || !status.available || request.matchedOnly || request.mediaPaths?.length || isSkwirVideoPath(request.source)) return;
    void openWulfperlSource(request.source).then(src => {
      if (launch()?.epoch !== request.epoch) return;
      activeSource.set(src);
      props.onOpenReader?.(request, src);
    }).catch(err => {
      if (launch()?.epoch === request.epoch) tagEditFeedback.set(String(err));
    });
  };

  const openReaderSource = (
    path: string,
    opts?: {
      readonly origin?: SkwirReaderOrigin;
      readonly initialPageName?: string;
      readonly bookNavigation?: SkwirBookNavigation | null;
      readonly bookNavigationJson?: string;
      readonly mediaPaths?: readonly string[];
      readonly matchedOnly?: boolean;
      readonly matchedPages?: readonly string[];
    },
  ) => {
    const origin: SkwirReaderOrigin = opts?.origin ?? (nativeMode() ? "native" : "browser");
    const location = origin === "native" ? lastNativeLocation || currentDir() : currentDir();
    const request = readerSession.beginOpen({
      source: path,
      initialPageName: opts?.initialPageName,
      bookNavigation: opts?.bookNavigation,
      bookNavigationJson: opts?.bookNavigationJson,
      origin,
      location,
      selectedTag: selectedTag(),
      searchQuery: searchQuery(),
      viewMode: viewMode(),
    });
    executeReaderLaunch(
      request
        ? {
            ...request,
            ...(opts?.mediaPaths ? { mediaPaths: opts.mediaPaths } : {}),
            ...(opts?.matchedOnly ? { matchedOnly: true } : {}),
            ...(opts?.matchedPages?.length ? { matchedPages: opts.matchedPages } : {}),
          }
        : null,
    );
  };

  const stepReaderBook = (delta: -1 | 1) => {
    const request = readerSession.prepareBookStep(delta);
    executeReaderLaunch(request);
  };

  const closeReader = () => {
    launch.set(null);
    const plan = readerSession.closeAndBuildRestorePlan(nativeAvailable);
    activeSource.set(null);
    tagEditFeedback.set(null);

    if (!plan) return;
    selectedTag.set(plan.selectedTag);
    searchQuery.set(plan.searchQuery);
    viewMode.set(plan.viewMode);
    if (plan.currentDir) {
      currentDir.set(plan.currentDir);
    }
    nativeMode.set(plan.nativeMode);
    if (plan.syncNativeLocation && plan.syncNativeLocation !== lastNativeLocation) {
      nativeRef?.command("navigate", { path: plan.syncNativeLocation });
    }
    props.onReaderClosed?.(plan.returnContext);
  };

  const handleSelectRoot = (root: WulfperlRootLocation) => {
    if (nativeMode()) {
      nativeRef?.command(
        root.kind === "archive" ? "openTab" : "navigate",
        { path: root.path },
      );
    }
    if (root.kind === "archive") {
      openReaderSource(root.path, { origin: nativeMode() ? "native" : "browser" });
    } else {
      openDirectory(root.path);
    }
  };

  const handleEntryPress = (
    item: WulfperlFileEntry,
    opts?: { readonly openFolderAsComic?: boolean; readonly forceEnter?: boolean },
  ) => {
    const decision = resolveSkwirEntryClickAction(item, currentDir(), filteredEntries(), {
      penetrationEnabled: props.penetrationEnabled,
      openFolderAsComic: opts?.openFolderAsComic,
      forceEnter: opts?.forceEnter,
    });
    if (decision.action === "browse_directory") {
      openDirectory(decision.path);
    } else if (decision.action === "open_reader") {
      openReaderSource(decision.source, {
        origin: "browser",
        initialPageName: decision.initialPageName,
        bookNavigation: decision.bookNavigation,
      });
    }
  };

  const handleAddTag = () => {
    const src = activeSource();
    const rawTag = newTagDraft().trim();
    if (!src || !rawTag || !status.available) return;
    const epoch = launch()?.epoch;
    void editLocalTag(src.path, rawTag, true)
      .then((updated) => {
        if (launch()?.epoch !== epoch) return;
        activeSource.set({ ...src, tags: updated });
        newTagDraft.set("");
        tagEditFeedback.set(formatTagAdded(rawTag));
      })
      .catch((err) => {
        if (launch()?.epoch !== epoch) return;
        tagEditFeedback.set(err instanceof Error ? err.message : String(err));
      });
  };

  const handleRemoveTag = (tag: SkwirDisplayTag) => {
    const src = activeSource();
    if (!src || !status.available) return;
    const epoch = launch()?.epoch;
    void editLocalTag(src.path, tag.raw, false)
      .then((updated) => {
        if (launch()?.epoch !== epoch) return;
        activeSource.set({ ...src, tags: updated });
        tagEditFeedback.set(formatTagRemoved(tag.short || tag.text));
      })
      .catch((err) => {
        if (launch()?.epoch !== epoch) return;
        tagEditFeedback.set(err instanceof Error ? err.message : String(err));
      });
  };

  const boot = () => {
    if (rootsBootState !== "idle") return;
    rootsBootState = "loading";
    if (!status.available) {
      rootsBootState = "ready";
      return;
    }

    const seq = ++dirSeq;
    void fetchAvailableRoots()
      .then((list) => {
        if (disposed || seq !== dirSeq) return;
        rootsBootState = "ready";
        roots.set(list);
        const restore = pendingDirectory || currentDir();
        if (restore) {
          openDirectory(restore, restore === currentDir());
          return;
        }
        const preferred =
          list.find((r) => r.kind === "folder" && r.path.endsWith("/Pictures")) ??
          list.find((r) => r.kind === "folder" && r.path.endsWith("/Downloads")) ??
          list.find((r) => r.kind === "folder");
        if (preferred) {
          openDirectory(preferred.path);
        } else if (active() && !nativeMode() && list[0]?.kind === "archive") {
          openReaderSource(list[0].path, { origin: "browser" });
        }
      })
      .catch((err) => {
        if (!disposed && seq === dirSeq) {
          rootsBootState = "idle";
          dirError.set(err instanceof Error ? err.message : String(err));
        }
      });
  };

  // Skwir owns native navigation, including query: locations. A late
  // fallback scan must never send it back to Pictures or Downloads.
  effect(() => {
    const native = nativeMode();
    const paused = suspended();
    const hasReaderLaunch = !!launch();
    if (!native) nativeRef = null;
    untracked(() => {
      if (native || paused) {
        // Native RPCs already dispatched may finish. Invalidate their
        // replies before they can repopulate a hidden list or start a scan.
        dirSeq++;
        dirLoading.set(false);
        const decision = resolveSkwirPauseCacheAction({
          nativeMode: native,
          suspended: paused,
          hasReaderLaunch,
          entryCount: entries().length,
          currentDir: currentDir(),
          pendingDirectory,
          rootsBootState,
        });
        pendingDirectory = decision.nextPendingDirectory;
        rootsBootState = decision.nextRootsBootState;
        if (!decision.keepEntries) entries.set([]);
        if (!decision.keepTagIndex) tagIndex.set(null);
        return;
      }
      if (rootsBootState === "idle") boot();
      else if (rootsBootState === "ready" && pendingDirectory) {
        openDirectory(pendingDirectory, pendingDirectory === currentDir());
      } else if (rootsBootState === "ready" && currentDir() && !tagIndex()) {
        loadTagIndex(currentDir());
      }
    });
  });

  const filteredEntries = computed(() =>
    filterWulfperlEntries(entries(), searchQuery(), selectedTag()));

  const renderReaderView = (request: SkwirReaderLaunchRequest) => (
    <WulfperlSkwirReaderPane
      compact={props.compact}
      request={request}
      siblings={filteredEntries()}
      source={activeSource}
      newTagDraft={newTagDraft()}
      tagEditFeedback={tagEditFeedback()}
      colors={{
        cardBg: cardBg(),
        borderColor: borderColor(),
        surfaceHigh: surfaceHigh(),
        textPrimary: textPrimary(),
        textMuted: textMuted(),
        accent: accent(),
        accentSoft: accentSoft(),
      }}
      onClose={closeReader}
      onPageChange={(page, pageCount) => reportPage(request, page, pageCount)}
      onStepBook={stepReaderBook}
      onTagDraftChange={(val) => newTagDraft.set(val)}
      onAddTag={handleAddTag}
      onRemoveTag={handleRemoveTag}
      onImageTapDetail={props.onImageTapDetail}
    />
  );

  // The native path prop issues a navigate command. Seed it once when
  // entering from the fallback pane, never echo location events into it.
  const renderNativePane = (initialPath?: string) => (
    <View
      class="flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: bg() }}
    >
      <SkwirNativeView
        ref={(node) => {
          nativeRef = node;
        }}
        testID="wulfperl-skwir-native"
        suspended={suspended()}
        compact={props.compact}
        path={initialPath}
        theme={skwirTheme()}
        locale={props.locale}
        onEvent={(e) => {
          if (disposed || !nativeMode()) return;
          dispatchSkwirEvent(e, {
            onReady: () => {
              nativeStatus.set("ready");
              nativeError.set(null);
              nativeRef?.command(
                "setOptions",
                buildSkwirSetOptionsCommand({
                  locale: props.locale,
                  penetrationEnabled: props.penetrationEnabled,
                  openFolderInNewTab: props.openFolderInNewTab,
                  matchedPagesOnly: props.matchedPagesOnly,
                  theme: skwirTheme(),
                }),
              );
              syncHistoryToSkwir();
            },
            onLocation: (loc) => {
              lastNativeLocation = loc;
              if (isNavigableSkwirPath(loc)) {
                currentDir.set(loc);
                if (active()) siteChrome?.reset();
              }
              if (active()) props.onLocationChanged?.(loc);
            },
            onScroll: ({ offsetY, contentHeight, viewportHeight }) => {
              if (suspended()) return;
              siteChrome?.onScroll({
                zoomScale: 1,
                offset: { x: 0, y: offsetY },
                size: { width: 0, height: viewportHeight },
                contentSize: { width: 0, height: contentHeight },
              });
            },
            onOpen: (source, initialPageName, bookNavigationJson, mediaPaths, matchedOnly, matchedPages) => {
              if (suspended()) return;
              openReaderSource(source, {
                origin: "native",
                initialPageName,
                bookNavigationJson,
                mediaPaths,
                matchedOnly,
                matchedPages,
              });
            },
            onToggleFavorite: (path, name, isDirectory) => {
              if (active()) props.onToggleFavorite?.(path, name, isDirectory);
            },
            onOptionChanged: (opts) => {
              if (active()) props.onOptionsChanged?.(opts);
            },
            onClose: () => {
              if (active()) nativeMode.set(false);
            },
            onFailed: (reason) => {
              nativeStatus.set("failed");
              nativeError.set(reason);
            },
          });
        }}
        style={nativeWorkspaceViewStyle(!active() || !!props.switcherOpen?.())}
      />
      {nativeStatus() === "failed" ? (
        <View
          class="px-[10px] py-[6px] flex-row items-center justify-between gap-[8px]"
          style={{
            backgroundColor: cardBg(),
            borderTopWidth: 1,
            borderColor: dark() ? "#FF6B6B" : "#D9304E",
          }}
        >
          <Text
            class="text-[10px] leading-[13px] font-semibold flex-1"
            style={{ color: dark() ? "#FF6B6B" : "#D9304E" }}
          >
            {formatWulfperlNativeFailureBanner(nativeError())}
          </Text>
          <View
            role="button"
            accessibilityLabel={buildWulfperlToolbarActionA11yLabel("switchFallback")}
            onPress={() => nativeMode.set(false)}
            class="px-[8px] py-[2px] rounded-[6px]"
            style={{
              backgroundColor: surfaceHigh(),
              borderWidth: 1,
              borderColor: borderColor(),
            }}
          >
            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: textPrimary() }}>
              {WULFPERL_LABELS.native.switchFallback}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      class={props.compact ? "flex-1 flex-col overflow-hidden" : "flex-1 flex-row overflow-hidden"}
      testID="wulfperl-workspace"
      accessibilityElementsHidden={!active()}
      style={{
        backgroundColor: bg(),
        display: active() ? undefined : "none",
        pointerEvents: active() ? "auto" : "none",
      }}
    >
      <View class={props.compact ? "flex-1 flex-col overflow-hidden" : "flex-1 flex-row overflow-hidden"}
        style={{pointerEvents: suspended() ? "none" : "auto"}}>
        <If when={nativeAvailable && nativeMode()} else={
          <>
            <WulfperlSkwirSidebarPane
              compact={props.compact}
              nativeAvailable={nativeAvailable}
              nativeMode={nativeMode()}
              skwirEnabled={status.skwirEnabled}
              roots={roots()}
              currentDir={currentDir()}
              activeSourcePath={activeSource()?.path ?? null}
              tagIndex={tagIndex()}
              selectedTag={selectedTag()}
              colors={sectionColors()}
              onSelectNativeMode={(native) => nativeMode.set(native)}
              onSelectRoot={handleSelectRoot}
              onSelectTag={(tag) => selectedTag.set(tag)}
            />
            <WulfperlSkwirBrowserPane
              compact={props.compact}
              viewportWidth={props.viewportWidth}
              isDark={dark()}
              currentDir={currentDir()}
              parentDir={parentDir()}
              active={() => !suspended()}
              items={filteredEntries}
              dirLoading={dirLoading()}
              dirError={dirError()}
              searchQuery={searchQuery()}
              viewMode={viewMode()}
              demoArchivePath={status.demoArchivePath ?? null}
              colors={sectionColors()}
              onGoParent={openDirectory}
              onReadCurrentDir={(path) => openReaderSource(path, { origin: "browser" })}
              onOpenDemoArchive={(path) => openReaderSource(path, { origin: "browser" })}
              onToggleViewMode={() => viewMode.update((m) => (m === "grid" ? "list" : "grid"))}
              onToggleTheme={props.onToggleTheme}
              onSearchQueryChange={(val) => searchQuery.set(val)}
              onEntryPress={handleEntryPress}
            />
          </>
        }>
          {() => renderNativePane(untracked(currentDir) || undefined)}
        </If>
      </View>
      {active() && launch() ? renderReaderView(launch()!) : null}
    </View>
  );
}

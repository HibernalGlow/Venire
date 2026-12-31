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
  nativeComponent,
  platform,
  signal,
  Text,
  View,
  type NativeComponentRef,
} from "nsh";
import { SkwirNative } from "venire-skwir-native";
import { SiteChrome, SiteTitle, SiteTitleWorkspaceAnchor } from "./src/MobileSiteChrome";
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

/** The original Skwir macOS `NSView`, mounted only when the dylib is present. */
const SkwirNativeView = nativeComponent<
  { suspended?: boolean; path?: string; theme?: Record<string, unknown> | string; locale?: string },
  { event: Record<string, unknown> }
>("dev.venire/skwir", {
  props: ["path", "theme", "locale", "suspended"],
  events: ["event"],
});

export interface WulfperlSkwirTabViewProps {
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
  readonly onLocationChanged?: (location: string) => void;
  readonly onToggleFavorite?: (path: string, name: string, isDirectory: boolean) => void;
  readonly onOptionsChanged?: (opts: {
    readonly penetrationEnabled?: boolean;
    readonly openFolderInNewTab?: boolean;
    readonly archiveAction?: string;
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
  const suspended = () => !!launch() || readerLayerVisible();
  const newTagDraft = signal("");
  const tagEditFeedback = signal<string | null>(null);

  let dirSeq = 0;
  let booted = false;

  const siteChrome = SiteChrome();
  const compactBottomPad = () => (props.compact ? (siteChrome?.contentBottomPadding() ?? 0) : 0);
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
    if (!status.available || !rootPath) return;
    void fetchSkwirTagIndex(rootPath, "", 20)
      .then((idx) => tagIndex.set(idx))
      .catch(() => tagIndex.set(null));
  };

  const openDirectory = (path: string) => {
    if (!status.available || !path) return;
    const seq = ++dirSeq;
    dirLoading.set(true);
    dirError.set(null);
    selectedTag.set(null);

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
        if (seq === dirSeq) dirLoading.set(false);
      });
  };

  const executeReaderLaunch = (request: SkwirReaderLaunchRequest | null) => {
    if (!request) return;
    activeSource.set(null);
    tagEditFeedback.set(null);
    launch.set(request);
  };

  // Open metadata only after the first native page event, off the launch path.
  const reportPage = (request: SkwirReaderLaunchRequest, page: number) => {
    if (launch()?.epoch !== request.epoch) return;
    const first = readerSession.snapshot.phase === "opening";
    readerSession.acceptNativePage(request.epoch, page);
    if (!first || !status.available || request.mediaPaths?.length || isSkwirVideoPath(request.source)) return;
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
    executeReaderLaunch(request && opts?.mediaPaths ? {...request,mediaPaths:opts.mediaPaths} : request);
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
    if (booted) return;
    booted = true;
    if (!status.available) return;

    void fetchAvailableRoots()
      .then((list) => {
        roots.set(list);
        const preferred =
          list.find((r) => r.kind === "folder" && r.path.endsWith("/Pictures")) ??
          list.find((r) => r.kind === "folder" && r.path.endsWith("/Downloads")) ??
          list.find((r) => r.kind === "folder");
        if (preferred) {
          openDirectory(preferred.path);
        } else if (list[0] && list[0].kind === "archive") {
          openReaderSource(list[0].path, { origin: "browser" });
        }
      })
      .catch((err) => {
        dirError.set(err instanceof Error ? err.message : String(err));
      });
  };

  boot();

  const filteredEntries = (): readonly WulfperlFileEntry[] =>
    filterWulfperlEntries(entries(), searchQuery(), selectedTag());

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
      onPageChange={page => reportPage(request, page)}
      onStepBook={stepReaderBook}
      onTagDraftChange={(val) => newTagDraft.set(val)}
      onAddTag={handleAddTag}
      onRemoveTag={handleRemoveTag}
      onImageTapDetail={props.onImageTapDetail}
    />
  );

  const renderNativePane = () => (
    <View
      class="flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: bg(), paddingBottom: compactBottomPad() }}
    >
      {props.compact ? (
        <SiteTitle>
          <View
            class="px-[12px] py-[8px] flex-row items-center justify-between gap-[8px]"
            style={{
              backgroundColor: cardBg(),
              borderBottomWidth: 1,
              borderColor: borderColor(),
            }}
          >
            <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ flexShrink: 0 }}>
                <Text class="text-[16px] leading-[20px] font-extrabold" style={{ color: textPrimary() }}>
                  Skwir
                </Text>
              </SiteTitleWorkspaceAnchor>
              {currentDir() ? (
                <Text
                  class="text-[11px] leading-[14px] flex-1"
                  style={{ color: textMuted(), minWidth: 0, numberOfLines: 1 }}
                >
                  {currentDir()}
                </Text>
              ) : null}
            </View>
            <View
              role="button"
              accessibilityLabel={buildWulfperlToolbarActionA11yLabel("switchFallback")}
              onPress={() => nativeMode.set(false)}
              class="h-[28px] px-[10px] rounded-[8px] items-center justify-center shrink-0"
              style={{ backgroundColor: surfaceHigh(), borderWidth: 1, borderColor: borderColor() }}
            >
              <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textPrimary() }}>
                目录视图
              </Text>
            </View>
          </View>
        </SiteTitle>
      ) : null}
      <SkwirNativeView
        ref={(node) => {
          nativeRef = node;
        }}
        testID="wulfperl-skwir-native"
        suspended={suspended()}
        path={currentDir() || undefined}
        theme={skwirTheme()}
        locale={props.locale}
        onEvent={(e) => {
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
                  theme: skwirTheme(),
                }),
              );
            },
            onLocation: (loc) => {
              lastNativeLocation = loc;
              if (isNavigableSkwirPath(loc)) currentDir.set(loc);
              props.onLocationChanged?.(loc);
            },
            onOpen: (source, initialPageName, bookNavigationJson, mediaPaths) => {
              if (suspended()) return;
              openReaderSource(source, {
                origin: "native",
                initialPageName,
                bookNavigationJson,
                mediaPaths,
              });
            },
            onToggleFavorite: (path, name, isDirectory) => {
              props.onToggleFavorite?.(path, name, isDirectory);
            },
            onOptionChanged: (opts) => {
              props.onOptionsChanged?.(opts);
            },
            onClose: () => {
              nativeMode.set(false);
            },
            onFailed: (reason) => {
              nativeStatus.set("failed");
              nativeError.set(reason);
            },
          });
        }}
        style={nativeWorkspaceViewStyle(props.switcherOpen?.() ?? false)}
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
      style={{ backgroundColor: bg() }}
    >
      <View class={props.compact ? "flex-1 flex-col overflow-hidden" : "flex-1 flex-row overflow-hidden"}
        style={{pointerEvents: suspended() ? "none" : "auto"}}>
      {nativeAvailable && nativeMode() ? (
        renderNativePane()
      ) : (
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
            items={filteredEntries()}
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
      )}
      </View>
      {launch() ? renderReaderView(launch()!) : null}
    </View>
  );
}

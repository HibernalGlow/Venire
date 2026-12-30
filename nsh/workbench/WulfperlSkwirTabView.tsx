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
  Image,
  nativeComponent,
  Scroll,
  signal,
  Text,
  View,
  type NativeComponentRef,
} from "nsh";
import { Input } from "nsh/base";
import { SkwirNative } from "venire-skwir-native";
import type { RossiImageDetailPayload } from "../packages/reader-kit/src/rossi";
import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";
import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  editLocalTag,
  fetchAvailableRoots,
  fetchSkwirTagIndex,
  getWulfperlStatus,
  listLocalDirectory,
  openWulfperlSource,
  type SkwirDisplayTag,
  type SkwirTagFacet,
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
  WULFPERL_LABELS,
  buildWulfperlClearTagFilterA11yLabel,
  buildWulfperlEntryCardA11yLabel,
  buildWulfperlModeSwitchA11yLabel,
  buildWulfperlOpenDirAsComicA11yLabel,
  buildWulfperlRootItemA11yLabel,
  buildWulfperlTagFacetA11yLabel,
  buildWulfperlThemeToggleA11yLabel,
  buildWulfperlToolbarActionA11yLabel,
  buildWulfperlViewSwitchA11yLabel,
  filterWulfperlEntries,
  formatClearTagFilter,
  formatTagAdded,
  formatTagRemoved,
  formatWulfperlCardTitle,
  formatWulfperlDirectoryStatus,
  formatWulfperlEntryStatus,
  formatWulfperlListTrailingStatus,
  formatWulfperlNativeFailureBanner,
  formatWulfperlSidebarTagStatus,
  formatWulfperlTagChipText,
  getModeLabel,
  getThemeToggleLabel,
  getViewSwitchLabel,
  getWulfperlEntryBadgeMeta,
  normalizeWulfperlSafeUrl,
} from "./src/wulfperlTabViewHelpers";

/** The original Skwir macOS `NSView`, mounted only when the dylib is present. */
const SkwirNativeView = nativeComponent<
  { path?: string; theme?: Record<string, unknown> | string },
  { event: Record<string, unknown> }
>("dev.venire/skwir", {
  props: ["path", "theme"],
  events: ["event"],
});

export interface WulfperlSkwirTabViewProps {
  readonly compact: boolean;
  readonly isDark: () => boolean;
  readonly onToggleTheme: () => void;
  readonly locale?: string;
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
  const nativeAvailable = SkwirNative.available();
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
  const newTagDraft = signal("");
  const tagEditFeedback = signal<string | null>(null);

  let dirSeq = 0;
  let booted = false;

  const dark = () => props.isDark();
  const palette = () => (dark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light);
  const bg = () => palette().canvas;
  const cardBg = () => palette().surfaceLow;
  const panelBg = () => palette().sidebarBg;
  const borderColor = () => palette().outlineHairline;
  const surfaceHigh = () => palette().surfaceHigh;
  const textPrimary = () => palette().onSurface;
  const textMuted = () => palette().onSurfaceVariant;
  const accent = () => (dark() ? "#3AD17A" : "#0B8A42");
  const accentSoft = () => (dark() ? "rgba(58,209,122,0.16)" : "rgba(11,138,66,0.12)");

  const skwirTheme = (): Record<string, unknown> => buildSkwirThemePalette(dark());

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
    if (!first || !status.available) return;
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
    executeReaderLaunch(request);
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

  const renderSidebarPane = () => (
    <View
      class={props.compact ? "w-full px-[12px] py-[10px] gap-[10px]" : "w-[236px] h-full p-[12px] gap-[14px] shrink-0"}
      style={{
        backgroundColor: panelBg(),
        borderRightWidth: props.compact ? 0 : 1,
        borderBottomWidth: props.compact ? 1 : 0,
        borderColor: borderColor(),
      }}
    >
      {nativeAvailable ? (
        <View class="flex-row gap-[6px]">
          <View
            role="button"
            accessibilityLabel={buildWulfperlModeSwitchA11yLabel("nativeSkwir")}
            accessibilityState={{ selected: nativeMode() }}
            onPress={() => nativeMode.set(true)}
            class="flex-1 px-[10px] py-[7px] rounded-[9px] items-center"
            style={{
              backgroundColor: nativeMode() ? accentSoft() : surfaceHigh(),
              borderWidth: 1,
              borderColor: nativeMode() ? accent() : "transparent",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{ color: nativeMode() ? accent() : textMuted() }}
            >
              {getModeLabel("nativeSkwir")}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={buildWulfperlModeSwitchA11yLabel("wulfperlReader")}
            accessibilityState={{ selected: !nativeMode() }}
            onPress={() => nativeMode.set(false)}
            class="flex-1 px-[10px] py-[7px] rounded-[9px] items-center"
            style={{
              backgroundColor: !nativeMode() ? accentSoft() : surfaceHigh(),
              borderWidth: 1,
              borderColor: !nativeMode() ? accent() : "transparent",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{ color: !nativeMode() ? accent() : textMuted() }}
            >
              {getModeLabel("wulfperlReader")}
            </Text>
          </View>
        </View>
      ) : null}

      <View class="gap-[6px]">
        <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textMuted() }}>
          {WULFPERL_LABELS.sidebar.rootsTitle}
        </Text>
        <Scroll horizontal={props.compact}>
          <View class={props.compact ? "flex-row gap-[6px]" : "flex-col gap-[4px]"}>
            {roots().map((root) => {
              const active =
                currentDir() === root.path || activeSource()?.path === root.path;
              return (
                <View
                  role="button"
                  accessibilityLabel={buildWulfperlRootItemA11yLabel(root)}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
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
                  }}
                  class="px-[10px] py-[7px] rounded-[10px] flex-row items-center gap-[8px]"
                  style={{
                    backgroundColor: active ? accentSoft() : "transparent",
                    borderWidth: 1,
                    borderColor: active ? accent() : "transparent",
                  }}
                >
                  <VenireGlyph
                    name={root.kind === "archive" ? "book" : "folder"}
                    size={15}
                    color={() => (active ? accent() : textMuted())}
                  />
                  <Text
                    class="text-[12px] leading-[16px] font-semibold"
                    style={{ color: active ? accent() : textPrimary() }}
                  >
                    {formatWulfperlCardTitle(root.label, 0)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Scroll>
      </View>

      <View class="gap-[6px] flex-1">
        <View class="flex-row items-center justify-between">
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textMuted() }}>
            {WULFPERL_LABELS.sidebar.tagsTitle}
          </Text>
          <Text class="text-[10px] leading-[14px]" style={{ color: textMuted() }}>
            {formatWulfperlSidebarTagStatus(tagIndex(), status.skwirEnabled)}
          </Text>
        </View>

        {selectedTag() ? (
          <View
            role="button"
            accessibilityLabel={buildWulfperlClearTagFilterA11yLabel(selectedTag()!)}
            accessibilityState={{ disabled: false }}
            onPress={() => selectedTag.set(null)}
            class="px-[8px] py-[4px] rounded-[8px] self-start"
            style={{ backgroundColor: accentSoft() }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: accent() }}>
              {formatClearTagFilter(selectedTag()!)}
            </Text>
          </View>
        ) : null}

        <Scroll class="flex-1">
          <View class="flex-row flex-wrap gap-[6px]">
            {(tagIndex()?.facets ?? []).length > 0 ? (
              (tagIndex()?.facets ?? []).map((facet: SkwirTagFacet) => {
                const active = selectedTag() === facet.raw;
                return (
                  <View
                    role="button"
                    accessibilityLabel={buildWulfperlTagFacetA11yLabel(facet, active)}
                    accessibilityState={{ selected: active }}
                    onPress={() => selectedTag.set(active ? null : facet.raw)}
                    class="px-[8px] py-[4px] rounded-full flex-row items-center gap-[4px]"
                    style={{
                      backgroundColor: active ? accentSoft() : surfaceHigh(),
                      borderWidth: 1,
                      borderColor: active ? accent() : "transparent",
                    }}
                  >
                    <Text
                      class="text-[11px] leading-[14px] font-semibold"
                      style={{ color: active ? accent() : textPrimary() }}
                    >
                      {formatWulfperlTagChipText(facet)}
                    </Text>
                    <Text class="text-[10px] leading-[14px]" style={{ color: textMuted() }}>
                      {String(facet.count)}
                    </Text>
                  </View>
                );
              })
            ) : (
              <View
                class="w-full px-[10px] py-[8px] rounded-[10px] gap-[3px]"
                style={{
                  backgroundColor: cardBg(),
                  borderWidth: 1,
                  borderColor: borderColor(),
                }}
              >
                <Text class="text-[11px] leading-[15px] font-bold" style={{ color: textPrimary() }}>
                  暂无本地标签
                </Text>
                <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
                  {WULFPERL_LABELS.sidebar.emptyTags}
                </Text>
              </View>
            )}
          </View>
        </Scroll>
      </View>
    </View>
  );

  const renderReaderView = (request: SkwirReaderLaunchRequest) => (
    <WulfperlSkwirReaderPane
      request={request}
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

  const renderBrowserPane = () => {
    const items = filteredEntries();
    const hasImagesInDir = items.some((i) => i.isImage);
    const isGrid = viewMode() === "grid";
    return (
      <View class="flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <View
          class="px-[14px] py-[10px] flex-row items-center justify-between gap-[10px] flex-wrap"
          style={{
            backgroundColor: cardBg(),
            borderBottomWidth: 1,
            borderColor: borderColor(),
          }}
        >
          <View class="flex-row items-center gap-[8px]">
            <View
              class="w-[30px] h-[30px] rounded-[10px] items-center justify-center"
              style={{ backgroundColor: accentSoft() }}
            >
              <VenireGlyph name="folder" size={16} color={accent} />
            </View>
            <View class="flex-col">
              <Text class="text-[15px] leading-[19px] font-extrabold" style={{ color: textPrimary() }}>
                {WULFPERL_LABELS.browser.title}
              </Text>
              <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                {currentDir() || WULFPERL_LABELS.browser.subtitleFallback}
              </Text>
            </View>
          </View>

          <View class="flex-row items-center gap-[6px] flex-wrap">
            {parentDir() ? (
              <View
                role="button"
                accessibilityLabel={buildWulfperlToolbarActionA11yLabel("goParent")}
                onPress={() => openDirectory(parentDir()!)}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: surfaceHigh() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                  {WULFPERL_LABELS.browser.goParent}
                </Text>
              </View>
            ) : null}
            {hasImagesInDir && currentDir() ? (
              <View
                role="button"
                accessibilityLabel={buildWulfperlToolbarActionA11yLabel("readCurrentDir")}
                onPress={() => openReaderSource(currentDir(), { origin: "browser" })}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: accentSoft() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: accent() }}>
                  {WULFPERL_LABELS.browser.readCurrentDir}
                </Text>
              </View>
            ) : null}
            {status.demoArchivePath ? (
              <View
                role="button"
                accessibilityLabel={buildWulfperlToolbarActionA11yLabel("openDemoCbz")}
                onPress={() => openReaderSource(status.demoArchivePath!, { origin: "browser" })}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: accentSoft() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: accent() }}>
                  {WULFPERL_LABELS.browser.openDemoCbz}
                </Text>
              </View>
            ) : null}
            <View
              role="button"
              accessibilityLabel={buildWulfperlViewSwitchA11yLabel(isGrid)}
              accessibilityState={{ selected: !isGrid }}
              onPress={() => viewMode.update((m) => (m === "grid" ? "list" : "grid"))}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: surfaceHigh() }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                {getViewSwitchLabel(isGrid)}
              </Text>
            </View>
            <View
              role="button"
              accessibilityLabel={buildWulfperlThemeToggleA11yLabel(dark())}
              accessibilityState={{ checked: dark() }}
              onPress={props.onToggleTheme}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: surfaceHigh() }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                {getThemeToggleLabel(dark())}
              </Text>
            </View>
          </View>
        </View>

        {/* Search & status strip */}
        <View
          class="px-[14px] py-[8px] flex-row items-center justify-between gap-[10px]"
          style={{ borderBottomWidth: 1, borderColor: borderColor() }}
        >
          <Input
            value={searchQuery()}
            accessibilityLabel={buildWulfperlToolbarActionA11yLabel("searchInput")}
            onChange={(e) => searchQuery.set(e.value)}
            placeholder={WULFPERL_LABELS.browser.searchPlaceholder}
            class="flex-1 h-[32px] px-[10px] rounded-[9px] text-[12px]"
            style={{ backgroundColor: cardBg(), color: textPrimary() }}
          />
          <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textMuted() }}>
            {formatWulfperlDirectoryStatus(dirLoading(), items.length)}
          </Text>
        </View>

        {/* Directory entries */}
        <Scroll class="flex-1">
          <View class="p-[14px] gap-[10px]">
            {dirError() ? (
              <Text class="text-[12px] leading-[17px]" style={{ color: dark() ? "#FF6B6B" : "#D9304E" }}>
                {dirError()!}
              </Text>
            ) : items.length === 0 && !dirLoading() ? (
              <View
                class="p-[20px] rounded-[14px] items-center justify-center gap-[8px]"
                style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: borderColor() }}
              >
                <Text class="text-[13px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                  {WULFPERL_LABELS.browser.emptyTitle}
                </Text>
                <Text class="text-[12px] leading-[17px]" style={{ color: textMuted() }}>
                  {WULFPERL_LABELS.browser.emptyHint}
                </Text>
              </View>
            ) : isGrid ? (
              <View class="flex-row flex-wrap gap-[10px]">
                {items.slice(0, 120).map((item) => {
                  const badge = getWulfperlEntryBadgeMeta(item, accent());
                  const safePreviewUri = normalizeWulfperlSafeUrl(item.previewUri);
                  return (
                    <View
                      role="button"
                      accessibilityLabel={buildWulfperlEntryCardA11yLabel(item)}
                      onPress={() => handleEntryPress(item)}
                      class={props.compact ? "w-[162px] rounded-[12px] overflow-hidden" : "w-[184px] rounded-[12px] overflow-hidden"}
                      style={{
                        backgroundColor: cardBg(),
                        borderWidth: 1,
                        borderColor: borderColor(),
                      }}
                    >
                      <View
                        class="w-full h-[112px] items-center justify-center relative"
                        style={{ backgroundColor: surfaceHigh() }}
                      >
                        {safePreviewUri ? (
                          <Image
                            src={safePreviewUri}
                            class="w-full h-full"
                            style={{ objectFit: "cover" }}
                          />
                        ) : (
                          <VenireGlyph
                            name={badge.glyph}
                            size={28}
                            color={() => badge.color}
                          />
                        )}
                        <View
                          class="absolute top-[6px] left-[6px] px-[6px] py-[2px] rounded-[6px]"
                          style={{
                            backgroundColor: surfaceHigh(),
                            borderWidth: 1,
                            borderColor: borderColor(),
                          }}
                        >
                          <Text class="text-[10px] leading-[13px] font-bold" style={{ color: textPrimary() }}>
                            {badge.label}
                          </Text>
                        </View>
                        {item.isDir ? (
                          <View
                            role="button"
                            accessibilityLabel={buildWulfperlOpenDirAsComicA11yLabel(item.name)}
                            onPress={() => handleEntryPress(item, { openFolderAsComic: true })}
                            class="absolute top-[6px] right-[6px] px-[6px] py-[2px] rounded-[6px]"
                            style={{ backgroundColor: accentSoft() }}
                          >
                            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: accent() }}>
                              {WULFPERL_LABELS.entry.read}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View class="p-[8px] gap-[4px]">
                        <Text
                          class="text-[12px] leading-[16px] font-bold"
                          style={{ color: textPrimary() }}
                        >
                          {formatWulfperlCardTitle(item.name)}
                        </Text>
                        <Text class="text-[10px] leading-[13px]" style={{ color: textMuted() }}>
                          {formatWulfperlEntryStatus(item)}
                        </Text>
                        {item.tags.length > 0 ? (
                          <View class="flex-row flex-wrap gap-[4px] pt-[2px]">
                            {item.tags.slice(0, 3).map((t) => {
                              const chip = formatWulfperlTagChipText(t);
                              return chip ? (
                                <View
                                  class="px-[6px] py-[1px] rounded-full"
                                  style={{ backgroundColor: accentSoft() }}
                                >
                                  <Text class="text-[10px] leading-[13px]" style={{ color: accent() }}>
                                    {chip}
                                  </Text>
                                </View>
                              ) : null;
                            })}
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View class="flex-col gap-[6px]">
                {items.slice(0, 200).map((item) => {
                  const badge = getWulfperlEntryBadgeMeta(item, accent());
                  return (
                    <View
                      role="button"
                      accessibilityLabel={buildWulfperlEntryCardA11yLabel(item)}
                      onPress={() => handleEntryPress(item)}
                      class="px-[12px] py-[9px] rounded-[10px] flex-row items-center justify-between gap-[10px]"
                      style={{
                        backgroundColor: cardBg(),
                        borderWidth: 1,
                        borderColor: borderColor(),
                      }}
                    >
                      <View class="flex-row items-center gap-[10px] flex-1">
                        <VenireGlyph
                          name={badge.glyph}
                          size={16}
                          color={() => badge.color}
                        />
                        <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                          {formatWulfperlCardTitle(item.name)}
                        </Text>
                      </View>
                      <View class="flex-row items-center gap-[8px]">
                        {item.isDir ? (
                          <View
                            role="button"
                            accessibilityLabel={buildWulfperlOpenDirAsComicA11yLabel(item.name)}
                            onPress={() => handleEntryPress(item, { openFolderAsComic: true })}
                            class="px-[7px] py-[2px] rounded-[6px]"
                            style={{ backgroundColor: accentSoft() }}
                          >
                            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: accent() }}>
                              {WULFPERL_LABELS.entry.read}
                            </Text>
                          </View>
                        ) : null}
                        {item.tags.slice(0, 2).map((t) => {
                          const chip = formatWulfperlTagChipText(t);
                          return chip ? (
                            <Text class="text-[10px] leading-[13px]" style={{ color: accent() }}>
                              {chip}
                            </Text>
                          ) : null;
                        })}
                        <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                          {formatWulfperlListTrailingStatus(item)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </Scroll>
      </View>
    );
  };

  const renderNativePane = () => (
    <View class="flex-1 flex-col overflow-hidden" style={{ backgroundColor: bg() }}>
      <SkwirNativeView
        ref={(node) => {
          nativeRef = node;
        }}
        testID="wulfperl-skwir-native"
        path={currentDir() || undefined}
        theme={skwirTheme()}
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
            onOpen: (source, initialPageName, bookNavigationJson) => {
              openReaderSource(source, {
                origin: "native",
                initialPageName,
                bookNavigationJson,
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
        style={{ flex: 1, width: "100%", height: "100%" }}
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
      style={{ backgroundColor: bg(), paddingTop: props.compact ? 36 : 0 }}
    >
      {nativeAvailable && nativeMode() ? (
        renderNativePane()
      ) : (
        <>
          {renderSidebarPane()}
          {renderBrowserPane()}
        </>
      )}
      {launch() ? renderReaderView(launch()!) : null}
    </View>
  );
}

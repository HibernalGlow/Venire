/**
 * Embedded Wulfperl / Skwir sidebar tab inside Venire's NSH shell.
 *
 * - Desktop macOS with `libvenire_skwir_view.dylib`: mounts the original
 *   borderless Skwir `NSView` (`dev.venire/skwir`) and routes `open` events
 *   (images, CBZ/ZIP/CBR/RAR archives, folders) into NSH `RossiReaderView`,
 *   restoring the exact native Skwir return context on exit.
 * - Cross-platform / fallback browser: roots & volumes + Skwir tag facets +
 *   natural-sorted grid/list browser with click-to-open into `RossiReaderView`,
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
import {
  editLocalTag,
  fetchAvailableRoots,
  fetchSkwirTagIndex,
  formatBytes,
  getWulfperlStatus,
  listLocalDirectory,
  openWulfperlSource,
  renderWulfperlPage,
  type SkwirDisplayTag,
  type SkwirTagFacet,
  type SkwirTagIndexResult,
  type WulfperlFileEntry,
  type WulfperlRenderedPage,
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
  const bookNavigation = signal<SkwirBookNavigation | null>(null);
  const currentPageIndex = signal(0);
  const readerEpoch = signal(0);
  const renderedPages = signal<Readonly<Record<number, WulfperlRenderedPage>>>({});
  const readerLoading = signal(false);
  const readerError = signal<string | null>(null);
  const newTagDraft = signal("");
  const tagEditFeedback = signal<string | null>(null);
  const inFlightPages = new Set<string>();

  let dirSeq = 0;
  let booted = false;

  const dark = () => props.isDark();
  const bg = () => (dark() ? "#0B0C0E" : "#F5F7FA");
  const cardBg = () => (dark() ? "#15171B" : "#FFFFFF");
  const panelBg = () => (dark() ? "#101215" : "#EEF1F6");
  const borderColor = () => (dark() ? "rgba(255,255,255,0.09)" : "rgba(24,26,31,0.10)");
  const surfaceHigh = () => (dark() ? "#1F2229" : "#E4E8F0");
  const textPrimary = () => (dark() ? "#F2F4F8" : "#16181D");
  const textMuted = () => (dark() ? "#9097A3" : "#5D6472");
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

  const ensurePageRendered = (
    source: WulfperlSourceInfo,
    pageIndex: number,
    epoch: number,
    maxWidth = 1600,
    isPrimary = false,
  ) => {
    if (!status.available || source.pageCount <= 0) return;
    const clamped = Math.max(0, Math.min(pageIndex, source.pageCount - 1));
    if (renderedPages()[clamped]) return;
    const inflightKey = `${epoch}:${clamped}`;
    if (inFlightPages.has(inflightKey)) return;
    inFlightPages.add(inflightKey);
    if (isPrimary) {
      readerLoading.set(true);
      readerError.set(null);
    }

    void renderWulfperlPage(source.path, clamped, maxWidth)
      .then((rendered) => {
        if (!readerSession.recordRenderedPage(epoch, rendered)) return;
        renderedPages.set(readerSession.snapshot.renderedPages);
      })
      .catch((err) => {
        if (isPrimary && epoch === readerEpoch()) {
          readerError.set(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        inFlightPages.delete(inflightKey);
        if (isPrimary && epoch === readerEpoch()) {
          readerLoading.set(false);
        }
      });
  };

  const executeReaderLaunch = (request: SkwirReaderLaunchRequest | null) => {
    if (!status.available || !request) return;
    inFlightPages.clear();
    readerEpoch.set(request.epoch);
    bookNavigation.set(request.bookNavigation);
    renderedPages.set({});
    readerLoading.set(true);
    readerError.set(null);
    tagEditFeedback.set(null);
    nativeMode.set(false);

    void openWulfperlSource(request.source)
      .then((src) => {
        const completed = readerSession.completeOpen(
          request.epoch,
          src,
          request.initialPageName,
        );
        if (!completed) return;
        activeSource.set(src);
        currentPageIndex.set(completed.initialPageIndex);
        props.onOpenReader?.(request, src);
        if (src.pageCount > 0) {
          ensurePageRendered(src, completed.initialPageIndex, request.epoch, 1600, true);
        } else {
          readerLoading.set(false);
          readerError.set("该来源没有可显示的图像页");
        }
      })
      .catch((err) => {
        if (!readerSession.failOpen(request.epoch)) return;
        readerLoading.set(false);
        readerError.set(err instanceof Error ? err.message : String(err));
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
    inFlightPages.clear();
    const plan = readerSession.closeAndBuildRestorePlan(nativeAvailable);
    activeSource.set(null);
    bookNavigation.set(null);
    renderedPages.set({});
    readerLoading.set(false);
    readerError.set(null);
    tagEditFeedback.set(null);

    if (!plan) return;
    selectedTag.set(plan.selectedTag);
    searchQuery.set(plan.searchQuery);
    viewMode.set(plan.viewMode);
    if (plan.currentDir) {
      currentDir.set(plan.currentDir);
    }
    nativeMode.set(plan.nativeMode);
    if (plan.syncNativeLocation) {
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
    void editLocalTag(src.path, rawTag, true)
      .then((updated) => {
        activeSource.set({ ...src, tags: updated });
        newTagDraft.set("");
        tagEditFeedback.set(`已添加标签 #${rawTag}`);
      })
      .catch((err) => {
        tagEditFeedback.set(err instanceof Error ? err.message : String(err));
      });
  };

  const handleRemoveTag = (tag: SkwirDisplayTag) => {
    const src = activeSource();
    if (!src || !status.available) return;
    void editLocalTag(src.path, tag.raw, false)
      .then((updated) => {
        activeSource.set({ ...src, tags: updated });
        tagEditFeedback.set(`已移除标签 #${tag.short || tag.text}`);
      })
      .catch((err) => {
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

  const filteredEntries = (): readonly WulfperlFileEntry[] => {
    const q = searchQuery().trim().toLowerCase();
    const tagFilter = selectedTag();
    return entries().filter((item) => {
      if (tagFilter) {
        const hit = item.tags.some(
          (t) => t.raw === tagFilter || t.text === tagFilter || t.short === tagFilter,
        );
        if (!hit) return false;
      }
      if (q.length > 0) {
        const inName = item.name.toLowerCase().includes(q);
        const inTag = item.tags.some(
          (t) =>
            t.text.toLowerCase().includes(q) ||
            t.short.toLowerCase().includes(q) ||
            t.raw.toLowerCase().includes(q),
        );
        if (!inName && !inTag) return false;
      }
      return true;
    });
  };

  const entryBadge = (item: WulfperlFileEntry): { label: string; color: string } => {
    if (item.isDir) return { label: "目录", color: "#3186FF" };
    if (item.isArchive) return { label: "归档", color: "#FF9F1C" };
    if (item.isImage) return { label: "图像", color: "#00B853" };
    if (item.isVideo) return { label: "视频", color: "#A259FF" };
    return { label: "音频", color: "#FF5E7E" };
  };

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
              原版 Skwir
            </Text>
          </View>
          <View
            role="button"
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
              Wulfperl 阅读器
            </Text>
          </View>
        </View>
      ) : null}

      <View class="gap-[6px]">
        <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textMuted() }}>
          WULFPERL 位置与卷
        </Text>
        <Scroll horizontal={props.compact}>
          <View class={props.compact ? "flex-row gap-[6px]" : "flex-col gap-[4px]"}>
            {roots().map((root) => {
              const active =
                currentDir() === root.path || activeSource()?.path === root.path;
              return (
                <View
                  role="button"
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
                    {root.label}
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
            SKWIR 本地标签
          </Text>
          <Text class="text-[10px] leading-[14px]" style={{ color: textMuted() }}>
            {tagIndex()
              ? `${tagIndex()!.source === "tsi" ? "TagSpaces 索引" : "实时扫描"} · ${tagIndex()!.uniqueTags}`
              : status.skwirEnabled
                ? "Skwir 就绪"
                : "仅名称"}
          </Text>
        </View>

        {selectedTag() ? (
          <View
            role="button"
            onPress={() => selectedTag.set(null)}
            class="px-[8px] py-[4px] rounded-[8px] self-start"
            style={{ backgroundColor: accentSoft() }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: accent() }}>
              {`清除筛选: #${selectedTag()}`}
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
                      {`#${facet.short || facet.text}`}
                    </Text>
                    <Text class="text-[10px] leading-[14px]" style={{ color: textMuted() }}>
                      {String(facet.count)}
                    </Text>
                  </View>
                );
              })
            ) : (
              <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
                当前目录暂无 TagSpaces / NameTag 标签，进入含标签目录或打开示例归档即可筛选。
              </Text>
            )}
          </View>
        </Scroll>
      </View>
    </View>
  );

  const renderReaderView = (src: WulfperlSourceInfo) => (
    <WulfperlSkwirReaderPane
      source={src}
      currentPageIndex={currentPageIndex()}
      epoch={readerEpoch()}
      bookNavigation={bookNavigation()}
      renderedPages={renderedPages()}
      readerLoading={readerLoading()}
      readerError={readerError()}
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
      onPageChange={(nextIdx) => {
        const clamped = readerSession.setPageIndex(nextIdx);
        currentPageIndex.set(clamped);
        ensurePageRendered(src, clamped, readerEpoch(), 1600, true);
      }}
      onPrefetchRequest={(tasks, reqEpoch) => {
        for (const task of tasks) {
          ensurePageRendered(src, task.pageIndex, reqEpoch, 1400, false);
        }
      }}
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
                Wulfperl / Skwir
              </Text>
              <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                {currentDir() || "本地图库与漫画直读引擎"}
              </Text>
            </View>
          </View>

          <View class="flex-row items-center gap-[6px] flex-wrap">
            {parentDir() ? (
              <View
                role="button"
                onPress={() => openDirectory(parentDir()!)}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: surfaceHigh() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                  返回上级
                </Text>
              </View>
            ) : null}
            {hasImagesInDir && currentDir() ? (
              <View
                role="button"
                onPress={() => openReaderSource(currentDir(), { origin: "browser" })}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: accentSoft() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: accent() }}>
                  阅读当前目录
                </Text>
              </View>
            ) : null}
            {status.demoArchivePath ? (
              <View
                role="button"
                onPress={() => openReaderSource(status.demoArchivePath!, { origin: "browser" })}
                class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
                style={{ backgroundColor: accentSoft() }}
              >
                <Text class="text-[12px] leading-[16px] font-bold" style={{ color: accent() }}>
                  打开示例 CBZ
                </Text>
              </View>
            ) : null}
            <View
              role="button"
              onPress={() => viewMode.update((m) => (m === "grid" ? "list" : "grid"))}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: surfaceHigh() }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                {viewMode() === "grid" ? "列表视图" : "网格视图"}
              </Text>
            </View>
            <View
              role="button"
              onPress={props.onToggleTheme}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: surfaceHigh() }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                {dark() ? "浅色" : "深色"}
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
            onChange={(e) => searchQuery.set(e.value)}
            placeholder="过滤文件名或 Skwir 标签…"
            class="flex-1 h-[32px] px-[10px] rounded-[9px] text-[12px]"
            style={{ backgroundColor: cardBg(), color: textPrimary() }}
          />
          <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textMuted() }}>
            {dirLoading() ? "扫描中…" : `${items.length} 项`}
          </Text>
        </View>

        {/* Directory entries */}
        <Scroll class="flex-1">
          <View class="p-[14px] gap-[10px]">
            {dirError() ? (
              <Text class="text-[12px] leading-[17px]" style={{ color: "#FF6B6B" }}>
                {dirError()!}
              </Text>
            ) : items.length === 0 && !dirLoading() ? (
              <View
                class="p-[20px] rounded-[14px] items-center justify-center gap-[8px]"
                style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: borderColor() }}
              >
                <Text class="text-[13px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                  当前目录暂无匹配的媒体或子目录
                </Text>
                <Text class="text-[12px] leading-[17px]" style={{ color: textMuted() }}>
                  点击上方「打开示例 CBZ」或在左侧切换本地卷 / 目录即可浏览。
                </Text>
              </View>
            ) : viewMode() === "grid" ? (
              <View class="flex-row flex-wrap gap-[10px]">
                {items.slice(0, 120).map((item) => {
                  const badge = entryBadge(item);
                  return (
                    <View
                      role="button"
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
                        {item.previewUri ? (
                          <Image
                            src={item.previewUri}
                            class="w-full h-full"
                            style={{ objectFit: "cover" }}
                          />
                        ) : (
                          <VenireGlyph
                            name={item.isDir ? "folder" : item.isArchive ? "book" : "apps"}
                            size={28}
                            color={() => badge.color}
                          />
                        )}
                        <View
                          class="absolute top-[6px] left-[6px] px-[6px] py-[2px] rounded-[6px]"
                          style={{ backgroundColor: "rgba(0,0,0,0.62)" }}
                        >
                          <Text class="text-[10px] leading-[13px] font-bold" style={{ color: "#FFFFFF" }}>
                            {badge.label}
                          </Text>
                        </View>
                        {item.isDir ? (
                          <View
                            role="button"
                            accessibilityLabel={`直接阅读目录 ${item.name}`}
                            onPress={() => handleEntryPress(item, { openFolderAsComic: true })}
                            class="absolute top-[6px] right-[6px] px-[6px] py-[2px] rounded-[6px]"
                            style={{ backgroundColor: accentSoft() }}
                          >
                            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: accent() }}>
                              阅读
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View class="p-[8px] gap-[4px]">
                        <Text
                          class="text-[12px] leading-[16px] font-bold"
                          style={{ color: textPrimary() }}
                        >
                          {item.name}
                        </Text>
                        <Text class="text-[10px] leading-[13px]" style={{ color: textMuted() }}>
                          {item.isDir ? (item.hasChildren ? "包含子项" : "空目录") : formatBytes(item.size)}
                        </Text>
                        {item.tags.length > 0 ? (
                          <View class="flex-row flex-wrap gap-[4px] pt-[2px]">
                            {item.tags.slice(0, 3).map((t) => (
                              <View
                                class="px-[6px] py-[1px] rounded-full"
                                style={{ backgroundColor: accentSoft() }}
                              >
                                <Text class="text-[10px] leading-[13px]" style={{ color: accent() }}>
                                  {`#${t.short || t.text}`}
                                </Text>
                              </View>
                            ))}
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
                  const badge = entryBadge(item);
                  return (
                    <View
                      role="button"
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
                          name={item.isDir ? "folder" : item.isArchive ? "book" : "apps"}
                          size={16}
                          color={() => badge.color}
                        />
                        <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                          {item.name}
                        </Text>
                      </View>
                      <View class="flex-row items-center gap-[8px]">
                        {item.isDir ? (
                          <View
                            role="button"
                            accessibilityLabel={`直接阅读目录 ${item.name}`}
                            onPress={() => handleEntryPress(item, { openFolderAsComic: true })}
                            class="px-[7px] py-[2px] rounded-[6px]"
                            style={{ backgroundColor: accentSoft() }}
                          >
                            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: accent() }}>
                              阅读
                            </Text>
                          </View>
                        ) : null}
                        {item.tags.slice(0, 2).map((t) => (
                          <Text class="text-[10px] leading-[13px]" style={{ color: accent() }}>
                            {`#${t.short || t.text}`}
                          </Text>
                        ))}
                        <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                          {item.isDir ? badge.label : formatBytes(item.size)}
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
          class="px-[10px] py-[6px] flex-row items-center justify-between"
          style={{ backgroundColor: "#D9304E" }}
        >
          <Text class="text-[10px] leading-[13px]" style={{ color: "#FFFFFF" }}>
            {`原版 Skwir 原生视图不可用：${nativeError() ?? "unknown"}`}
          </Text>
          <View
            role="button"
            onPress={() => nativeMode.set(false)}
            class="px-[8px] py-[2px] rounded-[6px]"
            style={{ backgroundColor: "rgba(0,0,0,0.28)" }}
          >
            <Text class="text-[10px] leading-[13px] font-bold" style={{ color: "#FFFFFF" }}>
              切回回退视图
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
      {activeSource() ? (
        renderReaderView(activeSource()!)
      ) : nativeAvailable && nativeMode() ? (
        renderNativePane()
      ) : (
        <>
          {renderSidebarPane()}
          {renderBrowserPane()}
        </>
      )}
    </View>
  );
}

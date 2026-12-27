import {
  colorScheme,
  keymap,
  mount,
  Scroll,
  setColorScheme,
  signal,
  Text,
  View,
} from "nsh";
import {
  getDownloadScheme,
  type PtiloDownloadGrouping,
  type PtiloDownloadHistoryFileFilter,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import {
  PtiloDownloadThumbnailAdapter,
  type PtiloResolvedLocalImage,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter";
import {
  PtiloDownloadCompactStatsBar,
  PtiloDownloadConfirmDialog,
  PtiloDownloadTaskStatusCard,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus";
import {
  PtiloDownloadHistoryControlsAdapter,
  PtiloDownloadHistoryTileAdapter,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadHistoryAdapter";
import { PtiloSaveWhileReadingSettingsSectionAdapter } from "../../../../packages/venire-ui/src/components/downloads/PtiloSaveWhileReadingAdapter";
import {
  PtiloDownloadNomediaEntryTileAdapter,
  PtiloDownloadRootEntryTileAdapter,
  PtiloDownloadSelectableOptionTileAdapter,
  type FreyaDownloadRootEntry,
  type FreyaNomediaEntry,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter";
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  PtiloDownloadAutomationSettingsSectionAdapter,
  type PtiloDownloadAutomationConfig,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import {
  PtiloQuickReviewControlDialAdapter,
  PtiloQuickReviewHeaderAdapter,
  PtiloQuickReviewStartCardAdapter,
} from "../../../../packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter";
import {
  PtiloWebMediaItemModel,
} from "../../../../packages/venire-ui/src/components/web_media/ptilo_web_media_models";
import {
  PtiloBrowserTabViewAdapter,
  PtiloWebMediaRejectionDialogAdapter,
} from "../../../../packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter";
import {
  dispatchPtiloGestureAction,
  PtiloGestureCommandLayerAdapter,
  type PtiloGestureActionId,
  type PtiloGestureArtworkRef,
} from "../../../../packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter";

// Isolated mock fixtures — NO real downloads, NO real filesystem deletes.
const MOCK_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "task-active-1",
    title: "夏夜星轨 · 4K 原图",
    workId: 152134512,
    status: "downloading",
    outputPath: "/virtual/mock/starlight.png",
    progress: 0.45,
    totalBytes: 4 * 1024 * 1024,
    downloadedBytes: Math.round(1.8 * 1024 * 1024),
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "152134512",
    mediaUrl: "https://example.invalid/starlight.jpg",
    updatedAt: 1735300000000,
  },
  {
    taskId: "task-paused-2",
    title: "月下独酌",
    workId: 146166511,
    status: "paused",
    outputPath: "",
    progress: 0.2,
    totalBytes: 2 * 1024 * 1024,
    downloadedBytes: 400 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "146166511",
    mediaUrl: "https://example.invalid/moon.jpg",
    updatedAt: 1735299000000,
  },
  {
    taskId: "task-failed-3",
    title: "断网重连测试",
    workId: 153006759,
    status: "failed",
    outputPath: "",
    progress: 0.62,
    totalBytes: 5 * 1024 * 1024,
    downloadedBytes: 3 * 1024 * 1024,
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    nativeId: "153006759",
    mediaUrl: "ftp://invalid-scheme/not-http.png",
    errorMessage: "HTTP 503 服务暂时不可用",
    updatedAt: 1735298000000,
  },
  {
    taskId: "task-cancelled-4",
    title: "",
    workId: 9001,
    status: "cancelled",
    outputPath: "",
    progress: Number.NaN,
    totalBytes: 0,
    downloadedBytes: 0,
    sourceId: "x",
    sourceDisplayName: "X / Twitter",
    nativeId: "9001",
    mediaUrl: "",
    errorMessage: "",
    updatedAt: 1735297000000,
  },
  {
    taskId: "task-done-5",
    title: "CCさくらさん",
    workId: 152134519,
    status: "completed",
    outputPath: "/virtual/mock/sakura.png",
    progress: 1,
    totalBytes: Math.round(7.1 * 1024 * 1024),
    downloadedBytes: Math.round(7.1 * 1024 * 1024),
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "152134519",
    mediaUrl: "https://example.invalid/sakura.jpg",
    updatedAt: 1735296000000,
  },
  {
    taskId: "task-done-empty-path-6",
    title: "无本地路径已完成项",
    workId: 152134520,
    status: "completed",
    outputPath: "   ",
    progress: 1,
    totalBytes: 1024 * 1024,
    downloadedBytes: 1024 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "152134520",
    mediaUrl: "",
    updatedAt: 1735295000000,
  },
];

const MOCK_HISTORY: readonly PtiloDownloadHistoryItem[] = [
  {
    taskId: "hist-1",
    title: "CCさくらさん",
    canonicalKey: "pixiv:152134512",
    nativeId: "152134512",
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    destFilePath: "/virtual/mock/sakura.png",
    mediaUrl: "https://example.invalid/sakura.jpg",
    status: "completed",
    totalBytes: Math.round(7.1 * 1024 * 1024),
    downloadedBytes: Math.round(7.1 * 1024 * 1024),
    lastDownloadedAt: 1735296760000,
    downloadCount: 3,
    fileExists: true,
    canRedownload: true,
  },
  {
    taskId: "hist-2",
    title: "",
    canonicalKey: "danbooru:153006759",
    nativeId: "153006759",
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    destFilePath: "/virtual/mock/missing.png",
    mediaUrl: "",
    status: "completed",
    totalBytes: Math.round(7.2 * 1024 * 1024),
    downloadedBytes: 0,
    lastDownloadedAt: 1735200000000,
    downloadCount: 1,
    fileExists: false,
    canRedownload: false,
    clearedFromQueueAt: 1735250000000,
  },
];

const MOCK_LOCAL_SWATCHES: Record<string, PtiloResolvedLocalImage> = {
  "/virtual/mock/starlight.png": {
    path: "/virtual/mock/starlight.png",
    width: 1200,
    height: 1600,
    previewSwatchColor: "#3D5A47",
  },
  "/virtual/mock/sakura.png": {
    path: "/virtual/mock/sakura.png",
    width: 1080,
    height: 1440,
    previewSwatchColor: "#6A4C6E",
  },
};

function mockResolveLocalImage(rawPath: string): PtiloResolvedLocalImage | null {
  return MOCK_LOCAL_SWATCHES[rawPath.trim()] ?? null;
}

const MOCK_REJECTED_ITEMS: readonly PtiloWebMediaItemModel[] = [
  new PtiloWebMediaItemModel({
    url: "blob:https://example.invalid/1234",
    kind: "image",
    pageUrl: "https://example.invalid/post/1",
    pageTitle: "Sample",
    headers: { Cookie: "secret=1" },
  }),
  new PtiloWebMediaItemModel({
    url: "https://example.invalid/video.m3u8",
    kind: "video",
    pageUrl: "https://example.invalid/post/1",
    pageTitle: "Sample",
    drmProtected: true,
  }),
];

function App() {
  setColorScheme("dark");
  const isDark = () => colorScheme() === "dark";
  const scheme = () => getDownloadScheme(isDark());

  const activeSection = signal<"downloads" | "history" | "storage" | "quick_review" | "web_media" | "gesture">("downloads");
  const filterIdx = signal(0);
  const grouping = signal<PtiloDownloadGrouping>("none");
  const lastEvent = signal("none");
  const lastSize = signal("none");
  const confirmOpen = signal(false);
  const confirmCount = signal(0);
  const pendingDeleteTaskId = signal("");

  const historyQuery = signal("");
  const historyFilter = signal<PtiloDownloadHistoryFileFilter>("all");
  const swrSites = signal<readonly string[]>(["x", "pixiv"]);

  const qrError = signal<string | null>(null);
  const qrEnabled = signal(true);
  const qrHasBatch = signal(true);
  const qrCanPrev = signal(false);
  const qrBusy = signal(false);

  const browserActive = signal(false);
  const showRejections = signal(true);

  const gestureArtwork = signal<PtiloGestureArtworkRef | null>(null);
  const gestureHudMsg = signal("");
  const thumbSimLocalErr = signal(false);
  const storageMutating = signal(false);
  const storageSelectedMode = signal<"default" | "saf">("default");
  const storageRoots = signal<readonly FreyaDownloadRootEntry[]>([
    {
      rootId: "root-default",
      label: "应用默认目录",
      location: "/virtual/mock/downloads",
      kind: "appDefault",
      isActive: true,
      permissionOk: true,
    },
    {
      rootId: "root-saf-1",
      label: "SD 卡图库",
      location: "content://virtual.saf/tree/primary:Pictures",
      kind: "androidSafTree",
      isActive: false,
      permissionOk: false,
    },
  ]);
  const nomediaEntries = signal<readonly FreyaNomediaEntry[]>([
    { id: "nm-1", label: "主下载目录", path: "/virtual/mock/downloads/.nomedia", hasNomedia: true, locked: false },
    { id: "nm-locked", label: "系统受保护目录", path: "/virtual/mock/system/.nomedia", hasNomedia: false, locked: true },
  ]);
  const automationCfg = signal<PtiloDownloadAutomationConfig>({
    ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  });

  const logEvent = (ev: string) => lastEvent.set(ev);

  keymap.bind({
    t: () => setColorScheme(isDark() ? "light" : "dark"),
  });

  const cycleGrouping = () => {
    grouping.update((g) => (g === "none" ? "work" : g === "work" ? "source" : "none"));
    logEvent(`grouping:${grouping()}`);
  };

  const triggerGesture = (actionId: PtiloGestureActionId) => {
    const handled = dispatchPtiloGestureAction(actionId, {
      activeArtwork: gestureArtwork(),
      onToggleBookmark: (art) => logEvent(`gesture:bookmark:${art.id}`),
      onToggleWatchLater: (art) => logEvent(`gesture:watchLater:${art.id}`),
      onToggleKeep: (art) => logEvent(`gesture:keep:${art.id}`),
      onScrollToTop: () => logEvent("gesture:scrollToTop"),
      onNavigateBack: () => logEvent("gesture:back"),
      onRefreshCurrent: () => logEvent("gesture:refresh"),
      onOpenSearch: () => logEvent("gesture:search"),
      onOpenSettings: () => logEvent("gesture:settings"),
      onShowMessage: (msg) => gestureHudMsg.set(msg),
    });
    if (!handled) gestureHudMsg.set("unhandled");
  };

  const tabBtn = (id: "downloads" | "history" | "storage" | "quick_review" | "web_media" | "gesture", label: string) => (
    <View
      testID={`lane-g-tab-${id}`}
      role="button"
      onPress={() => activeSection.set(id)}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: activeSection() === id ? scheme().primaryContainer : scheme().surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: activeSection() === id ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
        }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <View
      testID="lane-g-root"
      style={{
        flex: 1,
        backgroundColor: scheme().surface,
        padding: 14,
        rowGap: 10,
      }}
    >
      {/* Top switch bar + telemetry readout for tests */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
        {tabBtn("downloads", "下载中心")}
        {tabBtn("history", "历史与边看边存")}
        {tabBtn("storage", "存储与自动化")}
        {tabBtn("quick_review", "快速回顾")}
        {tabBtn("web_media", "网页媒体")}
        {tabBtn("gesture", "手势命令")}
        <View
          testID="lane-g-theme-toggle"
          role="button"
          onPress={() => setColorScheme(isDark() ? "light" : "dark")}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: scheme().secondaryContainer,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            {isDark() ? "深色主题" : "浅色主题"}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", columnGap: 12 }}>
        <Text testID="lane-g-last-event" style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
          {`event:${lastEvent()}`}
        </Text>
        <Text testID="lane-g-last-size" style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
          {`size:${lastSize()}`}
        </Text>
        <Text testID="lane-g-confirm-count" style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
          {`confirmed:${confirmCount()}`}
        </Text>
      </View>

      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: "column", rowGap: 12, paddingBottom: 24 }}>
          <If when={activeSection() === "downloads"}>
            <View style={{ flexDirection: "column", rowGap: 10 }}>
              <PtiloDownloadCompactStatsBar
                testID="lane-g-stats-bar"
                isDark={isDark}
                runningCount={2}
                completedCount={2}
                failedCount={2}
                historyCount={MOCK_HISTORY.length}
                speedBytesPerSec={1280 * 1024}
                storageBytes={5.7 * 1024 * 1024 * 1024}
                selectedFilterIndex={filterIdx}
                onSelectFilterIndex={(idx) => {
                  filterIdx.set(idx);
                  logEvent(`filter:${idx}`);
                }}
                onOpenHistory={() => {
                  filterIdx.set(4);
                  logEvent("openHistory");
                }}
                grouping={grouping}
                onCycleGrouping={cycleGrouping}
              />

              {/* Dedicated thumbnail fallback probe row */}
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
                <PtiloDownloadThumbnailAdapter
                  testID="thumb-local-fallback-probe"
                  task={MOCK_TASKS[0]}
                  isDark={isDark}
                  width={80}
                  height={80}
                  resolveLocalImage={mockResolveLocalImage}
                  simulateLocalError={thumbSimLocalErr}
                  onImageSize={(sz) => lastSize.set(`${sz.width}x${sz.height}`)}
                  onResolvedTier={(tier) => {
                    if (tier === "network") logEvent("thumb:fallback-network");
                  }}
                />
                <PtiloDownloadThumbnailAdapter
                  testID="thumb-null-task"
                  task={null}
                  isDark={isDark}
                  width={80}
                  height={80}
                  placeholderLabel="空占位"
                />
                <View
                  testID="toggle-thumb-local-err"
                  role="button"
                  onPress={() => thumbSimLocalErr.update((v) => !v)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: scheme().surfaceContainerHigh,
                  }}
                >
                  <Text style={{ fontSize: 11, color: scheme().onSurface }}>
                    切换本地图失败
                  </Text>
                </View>
              </View>

              <Each of={MOCK_TASKS} key={(t) => t.taskId}>
                {(t) => (
                  <PtiloDownloadTaskStatusCard
                    testID={`card-${t().taskId}`}
                    task={t}
                    isDark={isDark}
                    resolveLocalImage={mockResolveLocalImage}
                    onOpenDetail={(item) => logEvent(`detail:${item.taskId}`)}
                    onOpenFile={(path) => logEvent(`openFile:${path}`)}
                    onTogglePause={(id) => logEvent(`togglePause:${id}`)}
                    onCancel={(id) => logEvent(`cancel:${id}`)}
                    onRetry={(id) => logEvent(`retry:${id}`)}
                    onRedownload={(item) => logEvent(`redownload:${item.taskId}`)}
                    onDeleteRecord={(id) => logEvent(`deleteRecord:${id}`)}
                    onRequestDeleteWithFiles={(item) => {
                      pendingDeleteTaskId.set(item.taskId);
                      confirmOpen.set(true);
                      logEvent(`requestDelete:${item.taskId}`);
                    }}
                  />
                )}
              </Each>

              <PtiloDownloadConfirmDialog
                testID="lane-g-delete-confirm"
                open={confirmOpen}
                isDark={isDark}
                title="连同文件删除"
                body={`将移除隔离测试任务 ${pendingDeleteTaskId()}（不操作真实磁盘）`}
                confirmLabel="确认删除"
                danger={true}
                onCancel={() => {
                  confirmOpen.set(false);
                  logEvent(`cancelDelete:${pendingDeleteTaskId()}`);
                }}
                onConfirm={() => {
                  confirmOpen.set(false);
                  confirmCount.update((c) => c + 1);
                  logEvent(`confirmDelete:${pendingDeleteTaskId()}`);
                }}
              />
            </View>
          </If>

          <If when={activeSection() === "history"}>
            <View style={{ flexDirection: "column", rowGap: 10 }}>
              <PtiloDownloadHistoryControlsAdapter
                testID="lane-g-history-controls"
                isDark={isDark}
                query={historyQuery}
                onSearchChanged={(v) => {
                  historyQuery.set(v);
                  logEvent(`historyQuery:${v}`);
                }}
                fileFilter={historyFilter}
                onFileFilterChanged={(next) => {
                  historyFilter.set(next);
                  logEvent(`historyFilter:${next}`);
                }}
                totalCount={() => MOCK_HISTORY.length}
                existingCount={() => 1}
                missingCount={() => 1}
                onClearHistory={() => logEvent("clearHistory")}
              />

              <Each of={MOCK_HISTORY} key={(item) => item.taskId}>
                {(item) => (
                  <PtiloDownloadHistoryTileAdapter
                    item={item}
                    isDark={isDark}
                    nowMs={1735300000000}
                    resolveLocalImage={mockResolveLocalImage}
                    onOpenDetail={(it) => logEvent(`histDetail:${it.taskId}`)}
                    onOpenFile={(path) => logEvent(`histOpen:${path}`)}
                    onRedownload={(it) => logEvent(`histRedownload:${it.taskId}`)}
                    onDeleteEntry={(id) => logEvent(`histDelete:${id}`)}
                  />
                )}
              </Each>

              <PtiloSaveWhileReadingSettingsSectionAdapter
                isDark={isDark}
                enabledSiteIds={swrSites}
                extraSiteIds={["  PIXIV ", "Kemono"]}
                onToggle={(siteId, enabled) => {
                  swrSites.update((prev) =>
                    enabled ? [...prev, siteId] : prev.filter((id) => id !== siteId),
                  );
                  logEvent(`swr:${siteId}:${enabled}`);
                }}
              />
            </View>
          </If>

          <If when={activeSection() === "quick_review"}>
            <View style={{ flexDirection: "column", rowGap: 10 }}>
              <View style={{ flexDirection: "row", columnGap: 6 }}>
                <View
                  testID="qr-toggle-error"
                  role="button"
                  onPress={() => qrError.update((e) => (e ? null : "网络连接超时，请重试"))}
                  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <Text style={{ fontSize: 11, color: scheme().onSurface }}>切换回顾错误</Text>
                </View>
                <View
                  testID="qr-toggle-prev"
                  role="button"
                  onPress={() => qrCanPrev.update((v) => !v)}
                  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <Text style={{ fontSize: 11, color: scheme().onSurface }}>切换上一批</Text>
                </View>
                <View
                  testID="qr-toggle-enabled"
                  role="button"
                  onPress={() => qrEnabled.update((v) => !v)}
                  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <Text style={{ fontSize: 11, color: scheme().onSurface }}>切换禁用态</Text>
                </View>
              </View>

              <PtiloQuickReviewHeaderAdapter
                isDark={isDark}
                showBackButton={true}
                onBack={() => logEvent("qr:back")}
                onOpenSettings={() => logEvent("qr:settings")}
                state={() => ({
                  hasActiveBatch: qrHasBatch(),
                  reviewedCount: 3,
                  totalItemCount: 10,
                  batchIndex: 2,
                  batchHistoryCount: 4,
                  busy: qrBusy(),
                  hasAccount: true,
                  mediaLabel: "插画",
                  preferenceSourceLabel: "推荐",
                })}
              />

              <PtiloQuickReviewStartCardAdapter
                isDark={isDark}
                state={() => ({
                  mediaLabel: "插画",
                  preferenceSourceLabel: "推荐",
                  batchSize: 20,
                  filterRead: true,
                  includePartialImages: true,
                  hasAccount: true,
                  canGoPreviousBatch: qrCanPrev(),
                  enabled: qrEnabled(),
                  error: qrError(),
                })}
                onStart={() => logEvent(qrError() ? "qr:retry" : "qr:start")}
                onPreviousBatch={() => logEvent("qr:prevBatch")}
                onSettings={() => logEvent("qr:openSettings")}
              />

              <PtiloQuickReviewControlDialAdapter
                isDark={isDark}
                isPhone={() => false}
                enabled={qrEnabled}
                hasActiveBatch={qrHasBatch}
                canGoPreviousBatch={qrCanPrev}
                bubbleCount={() => 2}
                onDispatchAction={(act) => logEvent(`qrDial:${act}`)}
              />
            </View>
          </If>

          <If when={activeSection() === "web_media"}>
            <View style={{ flexDirection: "column", rowGap: 10 }}>
              <View
                testID="toggle-browser-active"
                role="button"
                onPress={() => browserActive.update((v) => !v)}
                style={{
                  alignSelf: "flex-start",
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: scheme().secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
                  {browserActive() ? "切离浏览器页" : "激活浏览器页"}
                </Text>
              </View>

              <PtiloBrowserTabViewAdapter
                active={browserActive}
                isDark={isDark}
                initialUrl="https://user:pass@example.invalid/blocked"
                onExitBrowser={() => logEvent("browser:exit")}
              />

              <PtiloWebMediaRejectionDialogAdapter
                rejectedItems={() => (showRejections() ? MOCK_REJECTED_ITEMS : [])}
                isDark={isDark}
                onAcknowledge={() => {
                  showRejections.set(false);
                  logEvent("webMedia:ack");
                }}
              />
            </View>
          </If>

          <If when={activeSection() === "gesture"}>
            <View style={{ flexDirection: "column", rowGap: 10 }}>
              <PtiloGestureCommandLayerAdapter
                isDark={isDark}
                enabled={() => true}
                showLiveHud={() => true}
                isReaderOpen={() => false}
                activeArtwork={gestureArtwork}
                lastHudMessage={gestureHudMsg}
                onDispatchAction={triggerGesture}
              >
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                  <View
                    testID="gesture-set-artwork"
                    role="button"
                    onPress={() =>
                      gestureArtwork.update((cur) =>
                        cur
                          ? null
                          : { id: "art-101", numericId: 101, sourceId: "pixiv", isBookmarked: false, isWatchLater: true, isKept: false },
                      )
                    }
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
                      {gestureArtwork() ? "清空当前作品" : "选中测试作品"}
                    </Text>
                  </View>
                  <View
                    testID="gesture-btn-bookmark"
                    role="button"
                    onPress={() => triggerGesture("ptilo.bookmark_current")}
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                  >
                    <Text style={{ fontSize: 11, color: scheme().onSurface }}>触发画圈收藏</Text>
                  </View>
                  <View
                    testID="gesture-btn-watch-later"
                    role="button"
                    onPress={() => triggerGesture("ptilo.watch_later_current")}
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                  >
                    <Text style={{ fontSize: 11, color: scheme().onSurface }}>触发稍后再看</Text>
                  </View>
                  <View
                    testID="gesture-btn-back"
                    role="button"
                    onPress={() => triggerGesture("ptilo.navigate_back")}
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                  >
                    <Text style={{ fontSize: 11, color: scheme().onSurface }}>触发返回</Text>
                  </View>
                </View>
              </PtiloGestureCommandLayerAdapter>
            </View>
          </If>

          <If when={() => activeSection() === "storage"}>
            <View testID="lane-g-storage-panel" style={{ rowGap: 10 }}>
              <View style={{ flexDirection: "row", columnGap: 8 }}>
                <View
                  testID="storage-toggle-mutating"
                  role="button"
                  onPress={() => storageMutating.update((v) => !v)}
                  style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <Text style={{ fontSize: 11, color: scheme().onSurface }}>
                    {storageMutating() ? "状态: 变更中(禁用)" : "状态: 可操作"}
                  </Text>
                </View>
              </View>

              <PtiloDownloadSelectableOptionTileAdapter
                testID="storage-opt-saf"
                selected={() => storageSelectedMode() === "saf"}
                icon="storage"
                title="SAF 外部目录模式"
                subtitle="通过系统授权读写指定目录（隔离模拟）"
                disabled={storageMutating}
                isDark={isDark}
                onTap={() => {
                  storageSelectedMode.set("saf");
                  logEvent("storage:select:saf");
                }}
              />

              {storageRoots().map((root) => (
                <PtiloDownloadRootEntryTileAdapter
                  root={() => root}
                  mutating={storageMutating}
                  isDark={isDark}
                  onActivateRoot={(r) => {
                    storageRoots.update((list) =>
                      list.map((item) => ({ ...item, isActive: item.rootId === r.rootId })),
                    );
                    logEvent(`storage:activate:${r.rootId}`);
                  }}
                  onVerifySafHealth={(r) => {
                    logEvent(`storage:verifySaf:${r.rootId}`);
                  }}
                />
              ))}

              {nomediaEntries().map((entry) => (
                <PtiloDownloadNomediaEntryTileAdapter
                  entry={() => entry}
                  mutating={storageMutating}
                  isDark={isDark}
                  onToggleNomedia={(e) => {
                    nomediaEntries.update((list) =>
                      list.map((item) =>
                        item.id === e.id ? { ...item, hasNomedia: !item.hasNomedia } : item,
                      ),
                    );
                    logEvent(`storage:nomedia:${e.id}:${!e.hasNomedia}`);
                  }}
                />
              ))}

              <PtiloDownloadAutomationSettingsSectionAdapter
                config={automationCfg}
                isDark={isDark}
                onChange={(next) => {
                  automationCfg.set(next);
                  logEvent(
                    `automation:r=${next.maxRetries}:t=${next.trigger}:react=${next.autoReact}:${next.autoReactEmojiIds.join(",")}`,
                  );
                }}
              />
            </View>
          </If>
        </View>
      </Scroll>
    </View>
  );
}

mount(App);

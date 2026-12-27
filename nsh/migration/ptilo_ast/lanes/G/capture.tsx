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
  type PtiloDownloadHistoryItem,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import { type PtiloResolvedLocalImage } from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter";
import {
  PtiloDownloadCompactStatsBar,
  PtiloDownloadTaskStatusCard,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus";
import {
  PtiloDownloadHistoryControlsAdapter,
  PtiloDownloadHistoryTileAdapter,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadHistoryAdapter";
import { PtiloSaveWhileReadingSettingsSectionAdapter } from "../../../../packages/venire-ui/src/components/downloads/PtiloSaveWhileReadingAdapter";
import {
  PtiloQuickReviewControlDialAdapter,
  PtiloQuickReviewHeaderAdapter,
  PtiloQuickReviewStartCardAdapter,
} from "../../../../packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter";
import { PtiloWebMediaItemModel } from "../../../../packages/venire-ui/src/components/web_media/ptilo_web_media_models";
import {
  PtiloBrowserUnavailableStateAdapter,
  PtiloWebMediaRejectionDialogAdapter,
} from "../../../../packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter";
import { PtiloGestureCommandLayerAdapter } from "../../../../packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter";

const SWATCHES: Record<string, PtiloResolvedLocalImage> = {
  "/virtual/mock/sakura.png": { path: "/virtual/mock/sakura.png", width: 1080, height: 1440, previewSwatchColor: "#6A4C6E" },
  "/virtual/mock/starlight.png": { path: "/virtual/mock/starlight.png", width: 1200, height: 1600, previewSwatchColor: "#3D5A47" },
  "/virtual/mock/camera.png": { path: "/virtual/mock/camera.png", width: 960, height: 1280, previewSwatchColor: "#3B526B" },
};

const resolveMock = (raw: string) => SWATCHES[raw.trim()] ?? null;

const CAPTURE_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "c1",
    title: "夏夜星轨 · 4K 原图",
    workId: 152134512,
    status: "downloading",
    outputPath: "/virtual/mock/starlight.png",
    progress: 0.64,
    totalBytes: 4 * 1024 * 1024,
    downloadedBytes: Math.round(2.56 * 1024 * 1024),
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "152134512",
    mediaUrl: "https://example.invalid/starlight.jpg",
    updatedAt: 1735300000000,
  },
  {
    taskId: "c2",
    title: "断网重连测试",
    workId: 153006759,
    status: "failed",
    outputPath: "",
    progress: 0.42,
    totalBytes: 5 * 1024 * 1024,
    downloadedBytes: 2.1 * 1024 * 1024,
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    nativeId: "153006759",
    mediaUrl: "https://example.invalid/fallback.jpg",
    errorMessage: "HTTP 503 服务暂时不可用",
    updatedAt: 1735298000000,
  },
  {
    taskId: "c3",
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
    mediaUrl: "",
    updatedAt: 1735296000000,
  },
];

const CAPTURE_HISTORY: readonly PtiloDownloadHistoryItem[] = [
  {
    taskId: "h1",
    title: "CCさくらさん",
    canonicalKey: "pixiv:152134512",
    nativeId: "152134512",
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    destFilePath: "/virtual/mock/sakura.png",
    mediaUrl: "",
    status: "completed",
    totalBytes: Math.round(7.1 * 1024 * 1024),
    downloadedBytes: Math.round(7.1 * 1024 * 1024),
    lastDownloadedAt: 1735296760000,
    downloadCount: 3,
    fileExists: true,
    canRedownload: true,
  },
  {
    taskId: "h2",
    title: "#153006759",
    canonicalKey: "pixiv:153006759",
    nativeId: "153006759",
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    destFilePath: "/virtual/mock/camera.png",
    mediaUrl: "",
    status: "completed",
    totalBytes: Math.round(7.2 * 1024 * 1024),
    downloadedBytes: Math.round(7.2 * 1024 * 1024),
    lastDownloadedAt: 1735200000000,
    downloadCount: 1,
    fileExists: false,
    canRedownload: true,
  },
];

const CAPTURE_REJECTED: readonly PtiloWebMediaItemModel[] = [
  new PtiloWebMediaItemModel({
    url: "blob:https://example.invalid/1",
    kind: "image",
    pageUrl: "https://example.invalid",
    pageTitle: "Demo",
  }),
  new PtiloWebMediaItemModel({
    url: "https://example.invalid/v.m3u8",
    kind: "video",
    pageUrl: "https://example.invalid",
    pageTitle: "Demo",
    drmProtected: true,
  }),
];

function CaptureApp() {
  setColorScheme("dark");
  const isDark = () => colorScheme() === "dark";
  const scheme = () => getDownloadScheme(isDark());
  const page = signal<0 | 1 | 2>(0);
  const compact = signal(false);

  keymap.bind({
    t: () => setColorScheme(isDark() ? "light" : "dark"),
    v: () => page.update((p) => (p === 0 ? 1 : p === 1 ? 2 : 0)),
    m: () => compact.update((v) => !v),
  });

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 18, rowGap: 12 }}>
      <Scroll style={{ flex: 1 }}>
        <If when={page() === 0}>
          <View style={{ flexDirection: "column", rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              下载中心 · 缩略图 / 进度 / 状态提示
            </Text>
            <PtiloDownloadCompactStatsBar
              isDark={isDark}
              compact={compact}
              runningCount={1}
              completedCount={3}
              failedCount={1}
              historyCount={2}
              speedBytesPerSec={1280 * 1024}
              storageBytes={5.7 * 1024 * 1024 * 1024}
              selectedFilterIndex={0}
              onSelectFilterIndex={() => {}}
              onOpenHistory={() => {}}
              grouping="none"
              onCycleGrouping={() => {}}
            />
            <Each of={CAPTURE_TASKS} key={(t) => t.taskId}>
              {(t) => (
                <PtiloDownloadTaskStatusCard
                  task={t}
                  isDark={isDark}
                  resolveLocalImage={resolveMock}
                  onTogglePause={() => {}}
                  onCancel={() => {}}
                  onRetry={() => {}}
                  onOpenFile={() => {}}
                  onRedownload={() => {}}
                />
              )}
            </Each>
          </View>
        </If>

        <If when={page() === 1}>
          <View style={{ flexDirection: "column", rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              下载记录与分站点边看边存
            </Text>
            <PtiloDownloadHistoryControlsAdapter
              isDark={isDark}
              compact={compact}
              query={() => ""}
              onSearchChanged={() => {}}
              fileFilter={() => "all"}
              onFileFilterChanged={() => {}}
              totalCount={() => 2}
              existingCount={() => 1}
              missingCount={() => 1}
              onClearHistory={() => {}}
            />
            <Each of={CAPTURE_HISTORY} key={(it) => it.taskId}>
              {(it) => (
                <PtiloDownloadHistoryTileAdapter
                  item={it}
                  isDark={isDark}
                  wide={() => !compact()}
                  nowMs={1735300000000}
                  resolveLocalImage={resolveMock}
                  onOpenFile={() => {}}
                  onRedownload={() => {}}
                  onDeleteEntry={() => {}}
                />
              )}
            </Each>
            <View
              style={{
                padding: 14,
                borderRadius: 16,
                backgroundColor: scheme().surfaceContainerLow,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              <PtiloSaveWhileReadingSettingsSectionAdapter
                isDark={isDark}
                enabledSiteIds={() => ["x", "pixiv", "telegram"]}
                onToggle={() => {}}
              />
            </View>
          </View>
        </If>

        <If when={page() === 2}>
          <View style={{ flexDirection: "column", rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              快速回顾 / 网页媒体 / 手势命令
            </Text>
            <PtiloQuickReviewHeaderAdapter
              isDark={isDark}
              showBackButton={true}
              onBack={() => {}}
              onOpenSettings={() => {}}
              state={() => ({
                hasActiveBatch: true,
                reviewedCount: 4,
                totalItemCount: 10,
                batchIndex: 2,
                batchHistoryCount: 4,
                busy: false,
                hasAccount: true,
                mediaLabel: "插画",
                preferenceSourceLabel: "推荐",
              })}
            />
            <PtiloQuickReviewStartCardAdapter
              isDark={isDark}
              compact={true}
              state={() => ({
                mediaLabel: "插画",
                preferenceSourceLabel: "推荐",
                batchSize: 20,
                filterRead: true,
                includePartialImages: true,
                hasAccount: true,
                canGoPreviousBatch: true,
                enabled: true,
                error: "网络连接超时，请重试",
              })}
              onStart={() => {}}
              onPreviousBatch={() => {}}
              onSettings={() => {}}
            />
            <PtiloQuickReviewControlDialAdapter
              isDark={isDark}
              isPhone={compact}
              enabled={() => true}
              hasActiveBatch={() => true}
              canGoPreviousBatch={() => true}
              bubbleCount={() => 2}
              onDispatchAction={() => {}}
            />
            <PtiloGestureCommandLayerAdapter
              isDark={isDark}
              enabled={() => true}
              showLiveHud={() => true}
              activeArtwork={() => ({ id: "152134512", numericId: 152134512, sourceId: "pixiv" })}
              lastHudMessage={() => "已收藏当前作品"}
              onDispatchAction={() => {}}
            >
              <PtiloWebMediaRejectionDialogAdapter
                rejectedItems={() => CAPTURE_REJECTED}
                isDark={isDark}
                onAcknowledge={() => {}}
              />
            </PtiloGestureCommandLayerAdapter>
            <PtiloBrowserUnavailableStateAdapter isDark={isDark} />
          </View>
        </If>
      </Scroll>
    </View>
  );
}

mount(CaptureApp);

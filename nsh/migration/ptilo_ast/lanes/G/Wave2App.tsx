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
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  PtiloDownloadAutomationSettingsSectionAdapter,
  type PtiloDownloadAutomationConfig,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import {
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  PtiloDownloadPathPlannerCardAdapter,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter";
import {
  PtiloDownloadMigrationWizardDialogAdapter,
  PtiloDownloadStoragePanelAdapter,
  type FreyaDownloadRootsSnapshot,
  type FreyaMigrationPlan,
  type FreyaMigrationReport,
  type FreyaNomediaEntry,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapter";
import { PtiloDownloadsViewAdapter } from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter";
import {
  PtiloDragThresholdIndicatorPill,
  PtiloSpringStackReviewStageAdapter,
  type PtiloQuickReviewArtworkItem,
} from "../../../../packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter";
import { PtiloStackReviewPlaygroundPaneAdapter } from "../../../../packages/venire-ui/src/components/quick_review/PtiloStackReviewPlaygroundAdapter";
import {
  PtiloQuickReviewPageAdapter,
  PtiloScopedQuickReviewAdapter,
} from "../../../../packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter";
import { PtiloBrowserBubbleAdapter } from "../../../../packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter";

const W2_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "w2-1",
    title: "星夜协奏曲",
    workId: 2001,
    status: "paused",
    outputPath: "",
    progress: 0.35,
    totalBytes: 2 * 1024 * 1024,
    downloadedBytes: 700 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "2001",
    mediaUrl: "https://example.invalid/2001.jpg",
    updatedAt: 1735300000000,
  },
  {
    taskId: "w2-2",
    title: "失败重试样本",
    workId: 2002,
    status: "failed",
    outputPath: "",
    progress: 0.1,
    totalBytes: 1024 * 1024,
    downloadedBytes: 100 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "2002",
    mediaUrl: "",
    errorMessage: "Timeout",
    updatedAt: 1735299000000,
  },
  {
    taskId: "w2-3",
    title: "已完成样本",
    workId: 2003,
    status: "completed",
    outputPath: "/virtual/mock/done.png",
    progress: 1,
    totalBytes: 3 * 1024 * 1024,
    downloadedBytes: 3 * 1024 * 1024,
    sourceId: "rossi",
    sourceDisplayName: "Rossi",
    nativeId: "2003",
    mediaUrl: "",
    isFromRossi: true,
    updatedAt: 1735298000000,
  },
];

const W2_HISTORY: readonly PtiloDownloadHistoryItem[] = [
  {
    taskId: "w2-h1",
    title: "已完成历史记录",
    canonicalKey: "pixiv:2003",
    nativeId: "2003",
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    destFilePath: "/virtual/mock/done.png",
    mediaUrl: "",
    status: "completed",
    totalBytes: 3 * 1024 * 1024,
    downloadedBytes: 3 * 1024 * 1024,
    lastDownloadedAt: 1735296000000,
    downloadCount: 2,
    fileExists: true,
    canRedownload: true,
  },
];

const W2_ARTWORKS: readonly PtiloQuickReviewArtworkItem[] = [
  { id: "qr-a1", numericId: 301, title: "天南星与医生", artistId: "ar-1", artistName: "拉皮斯", topColor: "#3D4F3B" },
  { id: "qr-a2", numericId: 302, title: "你醒了吗，还是仍在梦中？", artistId: "ar-2", artistName: "灰色灰", topColor: "#2E435A" },
  { id: "qr-a3", numericId: 303, title: "酒神女 醺儿（预告）", artistId: "ar-3", artistName: "白色专辑", topColor: "#5A3D4F" },
];

const INITIAL_ROOTS: FreyaDownloadRootsSnapshot = {
  deliveryMode: "direct_visible",
  androidUnifiedDownloads: false,
  androidMediaStoreTargets: { image: "Pictures/Freya", document: "Download/Freya/ptilo" },
  roots: [
    { rootId: "root-default", label: "默认目录", kind: "fs_path", location: "/virtual/downloads/default", isActive: true, permissionOk: true },
    { rootId: "root-archive", label: "归档盘", kind: "fs_path", location: "/virtual/downloads/archive", isActive: false, permissionOk: true },
    { rootId: "root-saf", label: "SAF 外置卡", kind: "android_saf_tree", location: "content://saf/tree/1", isActive: false, permissionOk: false },
  ],
};

const INITIAL_NOMEDIA: readonly FreyaNomediaEntry[] = [
  { role: "app_data", path: "/virtual/.freya/app_data", hasNomedia: true, locked: true },
  { role: "downloads", path: "/virtual/downloads/default", hasNomedia: false, locked: false },
];

function Wave2App() {
  setColorScheme("dark");
  const isDark = () => colorScheme() === "dark";
  const scheme = () => getDownloadScheme(isDark());

  const tab = signal<"automation_planner" | "storage" | "downloads_view" | "quick_review_full" | "browser_bubble">("automation_planner");
  const lastEvent = signal("none");

  const autoCfg = signal<PtiloDownloadAutomationConfig>(DEFAULT_DOWNLOAD_AUTOMATION_CONFIG);
  const pathTpl = signal(K_PTILO_DEFAULT_PATH_TEMPLATE);
  const prevPathTpl = signal<string | null>("{id}.{ext}");

  const storageSnap = signal<FreyaDownloadRootsSnapshot | null>(INITIAL_ROOTS);
  const nomedia = signal<readonly FreyaNomediaEntry[]>(INITIAL_NOMEDIA);
  const wizardOpen = signal(false);
  const wizardTarget = signal("root-archive");
  const wizardDeleteSrc = signal(false);
  const wizardPlan = signal<FreyaMigrationPlan | null>({
    sourceDir: "/virtual/downloads/default",
    targetDir: "/virtual/downloads/archive",
    fileCount: 12,
    totalBytes: 42 * 1024 * 1024,
    skippedMissingCount: 1,
    conflictCount: 2,
  });
  const wizardReport = signal<FreyaMigrationReport | null>(null);

  const stageIdx = signal(0);
  const bookmarked = signal<ReadonlySet<string>>(new Set());
  const kept = signal<ReadonlySet<number>>(new Set());
  const scopedOpen = signal(false);
  const qrHasBatch = signal(true);

  const bubbleFloating = signal(false);
  const bubbleCompact = signal(true);

  keymap.bind({
    t: () => setColorScheme(isDark() ? "light" : "dark"),
  });

  const navBtn = (
    id: "automation_planner" | "storage" | "downloads_view" | "quick_review_full" | "browser_bubble",
    label: string,
  ) => (
    <View
      testID={`w2-tab-${id}`}
      role="button"
      onPress={() => tab.set(id)}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: tab() === id ? scheme().primaryContainer : scheme().surfaceContainerHigh,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: tab() === id ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
        }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 14, rowGap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        {navBtn("automation_planner", "联动与路径")}
        {navBtn("storage", "存储与迁移")}
        {navBtn("downloads_view", "下载中心整页")}
        {navBtn("quick_review_full", "回顾卡堆与页")}
        {navBtn("browser_bubble", "浏览器气泡")}
      </View>

      <Text testID="w2-last-event" style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
        {`event:${lastEvent()}`}
      </Text>

      <Scroll style={{ flex: 1 }}>
        <View style={{ rowGap: 12, paddingBottom: 24 }}>
          <If when={tab() === "automation_planner"}>
            <View style={{ rowGap: 12 }}>
              <PtiloDownloadAutomationSettingsSectionAdapter
                config={autoCfg}
                isDark={isDark}
                onChange={(next) => {
                  autoCfg.set(next);
                  lastEvent.set(`auto:retries=${next.maxRetries},react=${next.autoReact},emojis=${next.autoReactEmojiIds.join("+")}`);
                }}
              />
              <PtiloDownloadPathPlannerCardAdapter
                template={pathTpl}
                previousTemplate={prevPathTpl}
                isDark={isDark}
                onApply={(tpl) => {
                  prevPathTpl.set(pathTpl());
                  pathTpl.set(tpl);
                  lastEvent.set(`applyTpl:${tpl}`);
                }}
                onRollback={() => {
                  const prev = prevPathTpl();
                  if (prev) {
                    pathTpl.set(prev);
                    lastEvent.set(`rollbackTpl:${prev}`);
                  }
                }}
              />
            </View>
          </If>

          <If when={tab() === "storage"}>
            <View style={{ rowGap: 12 }}>
              <PtiloDownloadStoragePanelAdapter
                snapshot={storageSnap}
                nomediaEntries={nomedia}
                isAndroid={() => true}
                isDark={isDark}
                onRefresh={() => lastEvent.set("storage:refresh")}
                onSetDeliveryMode={(mode) => {
                  storageSnap.update((s) => (s ? { ...s, deliveryMode: mode } : s));
                  lastEvent.set(`delivery:${mode}`);
                }}
                onSetAndroidUnified={(u) => {
                  storageSnap.update((s) => (s ? { ...s, androidUnifiedDownloads: u } : s));
                  lastEvent.set(`unified:${u}`);
                }}
                onCreateUnifiedDir={() => lastEvent.set("storage:createUnified")}
                onActivateRoot={(rootId) => {
                  storageSnap.update((s) =>
                    s ? { ...s, roots: s.roots.map((r) => ({ ...r, isActive: r.rootId === rootId })) } : s,
                  );
                  lastEvent.set(`activateRoot:${rootId}`);
                }}
                onVerifySafHealth={(rootId) => lastEvent.set(`verifySaf:${rootId}`)}
                onPickSafRoot={() => lastEvent.set("pickSaf")}
                onOpenMigrationWizard={() => {
                  wizardOpen.set(true);
                  lastEvent.set("openMigration");
                }}
                onToggleNomedia={(path, hidden) => {
                  nomedia.update((list) =>
                    list.map((e) => (e.path === path ? { ...e, hasNomedia: hidden } : e)),
                  );
                  lastEvent.set(`nomedia:${path}:${hidden}`);
                }}
              />

              <PtiloDownloadMigrationWizardDialogAdapter
                open={wizardOpen}
                isDark={isDark}
                eligibleTargets={() =>
                  (storageSnap()?.roots ?? []).filter((r) => r.kind === "fs_path" && r.permissionOk)
                }
                selectedTargetRootId={wizardTarget}
                deleteSourceAfterVerify={wizardDeleteSrc}
                loadingPlan={() => false}
                executing={() => false}
                plan={wizardPlan}
                report={wizardReport}
                onSelectTargetRoot={(id) => {
                  wizardTarget.set(id);
                  lastEvent.set(`migTarget:${id}`);
                }}
                onToggleDeleteSource={(v) => {
                  wizardDeleteSrc.set(v);
                  lastEvent.set(`migDelSrc:${v}`);
                }}
                onRescan={() => lastEvent.set("migRescan")}
                onExecute={() => {
                  wizardReport.set({
                    completed: false,
                    migratedCount: 8,
                    planFileCount: 12,
                    bytesCopied: 24 * 1024 * 1024,
                    resumedSkippedCount: 2,
                    deletedSourceCount: 0,
                    failedCount: 1,
                  });
                  lastEvent.set(`migExec:${wizardTarget()}`);
                }}
                onClose={() => {
                  wizardOpen.set(false);
                  lastEvent.set("migClose");
                }}
              />
            </View>
          </If>

          <If when={tab() === "downloads_view"}>
            <PtiloDownloadsViewAdapter
              tasks={() => W2_TASKS}
              history={() => W2_HISTORY}
              activeSiteName="Pixiv"
              hasRossiSite={true}
              pathTemplate={pathTpl}
              previousPathTemplate={prevPathTpl}
              speedBytesPerSec={() => 512 * 1024}
              storageBytes={() => 5 * 1024 * 1024}
              isDark={isDark}
              onApplyPathTemplate={(tpl) => {
                pathTpl.set(tpl);
                lastEvent.set(`dvTpl:${tpl}`);
              }}
              onRetryAllFailed={() => lastEvent.set("dv:retryAll")}
              onClearCompleted={(ids) => lastEvent.set(`dv:clearCompleted:${ids.join(",")}`)}
              onClearHistory={(ids) => lastEvent.set(`dv:clearHistory:${ids.join(",")}`)}
              onRetry={(id) => lastEvent.set(`dv:retry:${id}`)}
              onCancel={(id) => lastEvent.set(`dv:cancel:${id}`)}
            />
          </If>

          <If when={tab() === "quick_review_full"}>
            <View style={{ rowGap: 12 }}>
              <PtiloDragThresholdIndicatorPill
                progress={() => 0.72}
                target={() => "expandStack"}
                hasNext={() => true}
                isDark={isDark}
              />
              <PtiloSpringStackReviewStageAdapter
                artworks={() => W2_ARTWORKS}
                currentIndex={stageIdx}
                onAdvanceIndex={(i) => {
                  stageIdx.set(i);
                  lastEvent.set(`stageIdx:${i}`);
                }}
                bookmarkedIds={bookmarked}
                keptIds={kept}
                isDark={isDark}
                onOpenDetail={(art) => lastEvent.set(`stageDetail:${art.id}`)}
                onOpenArtist={(id, name) => lastEvent.set(`stageArtist:${id}:${name}`)}
                onToggleBookmark={(art) => {
                  const next = new Set(bookmarked());
                  if (next.has(art.id)) next.delete(art.id);
                  else next.add(art.id);
                  bookmarked.set(next);
                  lastEvent.set(`stageBm:${art.id}`);
                }}
                onToggleKeep={(art) => {
                  const next = new Set(kept());
                  if (next.has(art.numericId)) next.delete(art.numericId);
                  else next.add(art.numericId);
                  kept.set(next);
                  lastEvent.set(`stageKeep:${art.numericId}`);
                }}
              />

              <PtiloStackReviewPlaygroundPaneAdapter
                isDark={isDark}
                embedded={false}
                onBack={() => lastEvent.set("pg:back")}
                onStackModeChanged={(en) => lastEvent.set(`pg:stackMode:${en}`)}
              />

              <PtiloQuickReviewPageAdapter
                artworks={() => W2_ARTWORKS}
                hasActiveBatch={qrHasBatch}
                reviewedCount={() => 1}
                canGoPreviousBatch={() => true}
                canUndo={() => true}
                isDark={isDark}
                onStartBatch={() => qrHasBatch.set(true)}
                onCompleteBatch={() => lastEvent.set("qrPage:complete")}
                onNextBatch={() => lastEvent.set("qrPage:next")}
                onPreviousBatch={() => lastEvent.set("qrPage:prev")}
                onEndBatchConfirmed={() => {
                  qrHasBatch.set(false);
                  lastEvent.set("qrPage:endConfirmed");
                }}
                onUndo={() => lastEvent.set("qrPage:undo")}
                onCycleLayout={(mode) => lastEvent.set(`qrPage:layout:${mode}`)}
                onOpenSettings={() => lastEvent.set("qrPage:settings")}
                onOpenDetail={(art) => lastEvent.set(`qrPage:detail:${art.id}`)}
              />

              <View
                testID="w2-toggle-scoped"
                role="button"
                onPress={() => scopedOpen.update((v) => !v)}
                style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>打开限定范围回顾</Text>
              </View>

              <If when={scopedOpen()}>
                <PtiloScopedQuickReviewAdapter
                  title="画师作品限定回顾"
                  works={() => W2_ARTWORKS}
                  isDark={isDark}
                  onOpenDetail={(art) => lastEvent.set(`scopedDetail:${art.id}`)}
                  onOpenArtist={(id) => lastEvent.set(`scopedArtist:${id}`)}
                  onClose={() => {
                    scopedOpen.set(false);
                    lastEvent.set("scopedClosed");
                  }}
                />
              </If>
            </View>
          </If>

          <If when={tab() === "browser_bubble"}>
            <View style={{ rowGap: 10 }}>
              <PtiloBrowserBubbleAdapter
                workspaceId="browser-ws-1"
                active={() => true}
                floating={bubbleFloating}
                compactWidth={bubbleCompact}
                initialUrl="https://example.invalid/gallery"
                isDark={isDark}
                onToggleFloating={() => {
                  bubbleFloating.update((v) => !v);
                  lastEvent.set(`bubbleFloat:${bubbleFloating()}`);
                }}
                onMinimizeBubble={() => lastEvent.set("bubbleMinimize")}
                onCloseBubble={(wsId) => lastEvent.set(`bubbleClose:${wsId}`)}
              />
            </View>
          </If>
        </View>
      </Scroll>
    </View>
  );
}

mount(Wave2App);

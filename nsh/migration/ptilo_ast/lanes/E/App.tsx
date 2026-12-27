import { mount, Scroll, signal, Text, View } from "nsh";
import {
  FREYA_ME_PLACEMENTS,
  type MeWidgetPlacement,
} from "../../../../packages/venire-ui/src/components/me/me_freya_board";
import { getMeScheme } from "../../../../packages/venire-ui/src/components/me/me_tokens";
import {
  PtiloDownloadActiveStrip,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/me/PtiloDownloadActiveStrip";
import {
  MeDownloadsWidget,
  MeFollowingArtistsWidget,
  MeLibraryWidget,
  MeQuickReviewWidget,
  MeStatisticsWidget,
  type MeLibraryPreviewItem,
  type MeQuickReviewLayout,
} from "../../../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
import {
  MeAppearanceWidget,
  MeCardStyleWidget,
  MeDockNavWidget,
  MeFrequentSettingsWidget,
  MeSystemQuickWidget,
  type MeCardAspectMode,
  type MeDockLabelMode,
  type MeFrequentSettingRow,
  type MeImageHostMode,
  type MeThemeMode,
} from "../../../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
import { MeTinyBadge } from "../../../../packages/venire-ui/src/components/me/PtiloMeWidgetShell";

const placementById = (id: string): MeWidgetPlacement =>
  FREYA_ME_PLACEMENTS.find((p) => p.id === id) ?? FREYA_ME_PLACEMENTS[0];

const BOOKMARK_ITEMS: readonly MeLibraryPreviewItem[] = [
  { id: "bm-101", title: "晨雾花房与白面鸮", top: "#4E6A7E", bottom: "#1E2A33" },
  { id: "bm-102", title: "雨夜霓虹站台", top: "#6A5A6E", bottom: "#27212B" },
];

const WATCH_LATER_ITEMS: readonly MeLibraryPreviewItem[] = [
  { id: "wl-201", title: "星港观测塔", top: "#4C7D87", bottom: "#1C2E33" },
];

const HISTORY_ITEMS: readonly MeLibraryPreviewItem[] = [
  { id: "hs-301", title: "青苔温室手记", top: "#5E7C4E", bottom: "#1E2A1A" },
  { id: "hs-302", title: "冬日街角咖啡", top: "#7C634E", bottom: "#2A211A" },
];

const DOWNLOAD_ACTIVE_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-done-1",
    title: "已完成作品 A",
    status: "completed",
    progress: 1,
    downloadedBytes: 2_097_152,
    totalBytes: 2_097_152,
    updatedAt: 100,
  },
  {
    taskId: "dl-fail-1",
    title: "失败作品 B",
    status: "failed",
    progress: 0.4,
    downloadedBytes: 409_600,
    totalBytes: 1_048_576,
    updatedAt: 200,
    errorMessage: "网络连接超时",
  },
  {
    taskId: "dl-active-1",
    title: "下载中作品 C",
    status: "downloading",
    progress: 0.65,
    downloadedBytes: 1_363_148,
    totalBytes: 2_097_152,
    updatedAt: 300,
  },
];

const DOWNLOAD_FAILED_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-done-1",
    title: "已完成作品 A",
    status: "completed",
    progress: 1,
    downloadedBytes: 2_097_152,
    totalBytes: 2_097_152,
    updatedAt: 100,
  },
  {
    taskId: "dl-fail-2",
    title: "失败作品 B",
    status: "failed",
    progress: 0.25,
    downloadedBytes: 262_144,
    totalBytes: 1_048_576,
    updatedAt: 400,
    errorMessage: "403 Forbidden",
  },
];

const DOWNLOAD_DONE_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-done-2",
    title: "最新完成作品 D",
    status: "completed",
    progress: 1,
    downloadedBytes: 3_145_728,
    totalBytes: 3_145_728,
    updatedAt: 500,
  },
];

const FREQUENT_ROWS: readonly MeFrequentSettingRow[] = [
  { id: "card_meta", label: "画框信息栏与质感", count: "11×" },
  { id: "feed_flow", label: "流式布局与交互 · 组件设置", count: "10×" },
];

export default function App() {
  const isDark = signal(true);
  const emptyMode = signal(false);
  const compactLib = signal(false);
  const dlScenario = signal<"active" | "failed" | "done" | "empty">("active");

  const quickLayout = signal<MeQuickReviewLayout>("masonry");
  const cardAspect = signal<MeCardAspectMode>("masonry");
  const themeMode = signal<MeThemeMode>("system");
  const dockMode = signal<MeDockLabelMode>("always");
  const sidebarExpanded = signal(false);
  const hostMode = signal<MeImageHostMode>("PIXIV");

  const lastEvent = signal("none");
  const eventCount = signal(0);

  const record = (ev: string) => {
    eventCount.set(eventCount() + 1);
    lastEvent.set(ev);
  };

  const scheme = () => getMeScheme(isDark());

  const currentTasks = (): readonly PtiloDownloadTaskSummary[] => {
    if (emptyMode() || dlScenario() === "empty") return [];
    if (dlScenario() === "failed") return DOWNLOAD_FAILED_TASKS;
    if (dlScenario() === "done") return DOWNLOAD_DONE_TASKS;
    return DOWNLOAD_ACTIVE_TASKS;
  };

  const libPlacement = (): MeWidgetPlacement =>
    compactLib()
      ? {
          ...placementById("me_library"),
          cols: 1,
          rows: 1,
          customHeightDp: 156,
          surfaceStyle: "card",
          chromeMode: "header",
        }
      : placementById("me_library");

  const dockPlacement = (): MeWidgetPlacement => ({
    ...placementById("me_dock_nav"),
    rows: 2,
    customHeightDp: 176,
  });

  return (
    <View
      testID="lane-e-root"
      class="flex-1 flex-col"
      style={{ backgroundColor: scheme().surface }}
    >
      <View class="flex-row flex-wrap items-center gap-[6px] p-[8px]">
        <Text testID="telemetry-last" style={{ color: scheme().onSurface, fontSize: 11 }}>
          {lastEvent()}
        </Text>
        <Text testID="telemetry-count" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
          {String(eventCount())}
        </Text>
        <View testID="btn-toggle-theme" role="button" onPress={() => isDark.set(!isDark())}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ToggleTheme</Text>
        </View>
        <View testID="btn-toggle-empty" role="button" onPress={() => emptyMode.set(!emptyMode())}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ToggleEmpty</Text>
        </View>
        <View testID="btn-toggle-compact" role="button" onPress={() => compactLib.set(!compactLib())}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>ToggleCompact</Text>
        </View>
        <View testID="btn-dl-active" role="button" onPress={() => dlScenario.set("active")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>DlActive</Text>
        </View>
        <View testID="btn-dl-failed" role="button" onPress={() => dlScenario.set("failed")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>DlFailed</Text>
        </View>
        <View testID="btn-dl-done" role="button" onPress={() => dlScenario.set("done")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>DlDone</Text>
        </View>
        <View testID="btn-dl-empty" role="button" onPress={() => dlScenario.set("empty")}>
          <Text style={{ color: scheme().primary, fontSize: 11 }}>DlEmpty</Text>
        </View>
      </View>

      <Scroll class="flex-1">
        <View class="flex-col gap-[12px] p-[12px]">
          <View class="flex-row items-center gap-[8px]">
            <MeTinyBadge
              testID="compat-tiny-badge"
              text={emptyMode() ? "空态 0" : "收藏 30"}
              bg={scheme().primaryContainer}
              fg={scheme().onPrimaryContainer}
            />
          </View>

          <MeLibraryWidget
            placement={libPlacement()}
            isDark={isDark}
            bookmarkCount={emptyMode() ? 0 : BOOKMARK_ITEMS.length}
            watchLaterCount={emptyMode() ? 0 : WATCH_LATER_ITEMS.length}
            historyCount={emptyMode() ? 0 : HISTORY_ITEMS.length}
            bookmarks={emptyMode() ? [] : BOOKMARK_ITEMS}
            watchLater={emptyMode() ? [] : WATCH_LATER_ITEMS}
            history={emptyMode() ? [] : HISTORY_ITEMS}
            onOpenLibrary={() => record("library:open")}
            onOpenLibrarySection={(sec) => record(`library:section:${sec}`)}
            onOpenDetail={(item) => record(`library:detail:${item.id}:${item.title}`)}
          />

          <MeDownloadsWidget
            placement={placementById("me_downloads")}
            isDark={isDark}
            tasks={currentTasks()}
            onOpenDownloads={() => record("downloads:open")}
            onOpenDirectory={() => record("downloads:dir")}
            onRefresh={() => record("downloads:refresh")}
            onRetryAllFailed={() => record("downloads:retryAll")}
            onOpenTask={(t) => record(`downloads:openTask:${t.taskId}`)}
            onRetryTask={(t) => record(`downloads:retryTask:${t.taskId}`)}
          />

          <View testID="standalone-strip-box">
            <PtiloDownloadActiveStrip
              tasks={currentTasks()}
              isDark={isDark}
              onOpen={(t) => record(`strip:open:${t.taskId}`)}
              onRetry={(t) => record(`strip:retry:${t.taskId}`)}
            />
          </View>

          <MeCardStyleWidget
            placement={placementById("me_card_style")}
            isDark={isDark}
            aspectMode={cardAspect()}
            onChangeAspectMode={(m) => {
              cardAspect.set(m);
              record(`cardStyle:aspect:${m}`);
            }}
            onOpenCardSettings={() => record("cardStyle:openSettings")}
          />

          <MeAppearanceWidget
            placement={placementById("me_appearance")}
            isDark={isDark}
            themeMode={themeMode()}
            onChangeThemeMode={(m) => {
              themeMode.set(m);
              if (m === "dark") isDark.set(true);
              if (m === "light") isDark.set(false);
              record(`appearance:mode:${m}`);
            }}
            onOpenThemeSettings={() => record("appearance:openSettings")}
          />

          <MeDockNavWidget
            placement={dockPlacement()}
            isDark={isDark}
            labelDisplayMode={dockMode()}
            onChangeLabelDisplayMode={(m) => {
              dockMode.set(m);
              record(`dock:label:${m}`);
            }}
            sidebarExpanded={sidebarExpanded()}
            onToggleSidebarExpanded={() => {
              const next = !sidebarExpanded();
              sidebarExpanded.set(next);
              record(`dock:sidebar:${next}`);
            }}
            onOpenNavSettings={() => record("dock:openSettings")}
          />

          <MeSystemQuickWidget
            placement={placementById("me_system_quick")}
            isDark={isDark}
            imageHostMode={hostMode()}
            directConnect={!emptyMode()}
            onChangeImageHostMode={(m) => {
              hostMode.set(m);
              record(`system:host:${m}`);
            }}
            onOpenNetworkSettings={() => record("system:openSettings")}
          />

          <MeQuickReviewWidget
            placement={placementById("me_quick_review")}
            isDark={isDark}
            layoutMode={quickLayout()}
            onChangeLayout={(m) => {
              quickLayout.set(m);
              record(`quickReview:layout:${m}`);
            }}
            onOpenQuickReview={() => record(`quickReview:start:${quickLayout()}`)}
          />

          <View class="flex-row gap-[12px]">
            <MeStatisticsWidget
              placement={placementById("me_statistics")}
              isDark={isDark}
              bookmarkCount={emptyMode() ? 0 : 30}
              downloadCount={emptyMode() ? 0 : 3}
              onOpenStats={() => record("stats:open")}
            />
            <MeFollowingArtistsWidget
              placement={placementById("me_following_artists")}
              isDark={isDark}
              artistCount={emptyMode() ? 0 : 41}
              onOpenFollowingUsers={() => record("following:open")}
            />
          </View>

          <MeFrequentSettingsWidget
            placement={placementById("settings:frequent")}
            isDark={isDark}
            rows={emptyMode() ? [] : FREQUENT_ROWS}
            onOpenSettings={() => record("frequent:open")}
            onSelectRow={(id, label) => record(`frequent:row:${id}:${label}`)}
          />
        </View>
      </Scroll>
    </View>
  );
}

mount(App);

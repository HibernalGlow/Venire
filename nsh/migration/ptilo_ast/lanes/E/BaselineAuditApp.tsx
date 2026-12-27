import { mount, signal, Text, View } from "nsh";
import {
  FREYA_ME_PLACEMENTS,
  getMeScheme,
  MeAppearanceWidget,
  MeCardStyleWidget,
  MeDockNavWidget,
  MeDownloadsWidget,
  MeFollowingArtistsWidget,
  MeLibraryWidget,
  MeQuickReviewWidget,
  MeStatisticsWidget,
  MeSystemQuickWidget,
  MeTinyBadge,
  PtiloDownloadActiveStrip,
  type PtiloDownloadTaskSummary,
} from "../../../../packages/venire-ui/src/components/me";

const FAILED_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "t-fail-1",
    title: "雨夜霓虹站台",
    status: "failed",
    progress: 0.4,
    downloadedBytes: 420_000,
    totalBytes: 1_000_000,
    updatedAt: 2000,
    errorMessage: "网络连接超时",
  },
];

function BaselineAuditApp() {
  const isDark = signal(true);
  const badgeCount = signal(3);
  const s = () => getMeScheme(isDark());
  const byId = (id: string) => FREYA_ME_PLACEMENTS.find((p) => p.id === id)!;

  return (
    <View
      testID="baseline_root"
      class="flex-1 flex-col gap-[8px] p-[12px]"
      style={{ backgroundColor: s().surface }}
    >
      <View class="flex-row items-center gap-[8px]">
        <View
          role="button"
          testID="toggle_theme"
          onPress={() => isDark.update((v) => !v)}
          class="px-[8px] py-[4px]"
          style={{ backgroundColor: s().surfaceContainerHigh }}
        >
          <Text style={{ color: s().onSurface }}>Theme</Text>
        </View>
        <View testID="tiny_badge_host">
          <MeTinyBadge
            text={`完成 ${badgeCount()}`}
            bg={s().primaryContainer}
            fg={s().onPrimaryContainer}
          />
        </View>
      </View>

      <MeLibraryWidget
        placement={byId("me_library")}
        isDark={isDark}
        bookmarkCount={0}
        watchLaterCount={2}
        historyCount={5}
      />

      <MeDownloadsWidget
        placement={byId("me_downloads")}
        isDark={isDark}
        tasks={FAILED_TASKS}
        completedCount={0}
        activeCount={0}
        failedCount={1}
        progressPct={0}
      />

      <MeCardStyleWidget placement={byId("me_card_style")} isDark={isDark} />
      <MeAppearanceWidget placement={byId("me_appearance")} isDark={isDark} />
      <MeDockNavWidget placement={byId("me_dock_nav")} isDark={isDark} />
      <MeSystemQuickWidget placement={byId("me_system_quick")} isDark={isDark} />
      <MeQuickReviewWidget placement={byId("me_quick_review")} isDark={isDark} />
      <MeStatisticsWidget
        placement={byId("me_statistics")}
        isDark={isDark}
        bookmarkCount={12}
        downloadCount={4}
      />
      <MeFollowingArtistsWidget
        placement={byId("me_following_artists")}
        isDark={isDark}
        artistCount={9}
      />

      <PtiloDownloadActiveStrip
        tasks={FAILED_TASKS}
        isDark={isDark}
        onOpen={() => {}}
        onRetry={() => {}}
      />
    </View>
  );
}

mount(BaselineAuditApp);

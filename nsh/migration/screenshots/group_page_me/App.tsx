import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import { PtiloMePage } from "../../../workbench/pages/PtiloMePage";

interface ViewportMode {
  readonly isDark: boolean;
  readonly isPhone: boolean;
  readonly emptyState?: boolean;
}

const MODES: readonly ViewportMode[] = [
  { isDark: true, isPhone: false },
  { isDark: true, isPhone: true },
  { isDark: false, isPhone: false },
  { isDark: false, isPhone: true },
  { isDark: true, isPhone: false, emptyState: true },
];

const FIXTURE_ACCOUNT = {
  userId: 29371886,
  userName: "canwang",
  userAccount: "user_hzas2448",
};

const FIXTURE_DOWNLOADS = [
  {
    taskId: "dl-1",
    title: "CCさくらさん",
    status: "completed",
    progress: 1.0,
    downloadedBytes: Math.round(12.4 * (1 << 20)),
    totalBytes: Math.round(12.4 * (1 << 20)),
    updatedAt: 300,
  },
];

const FIXTURE_BOOKMARKS = [
  { id: "12345678", title: "Winter Sketchbook", seedColor: "#ACD28B" },
];

function MePageHarnessApp() {
  const idx = signal(0);
  const mode = () => MODES[idx() % MODES.length];

  return (
    <View
      class="flex-1 flex-row relative"
      style={{ backgroundColor: mode().isDark ? "#11140e" : "#f9faef" }}
    >
      {/* Desktop rail spacer matching flutter_latest/ptilo/desktop/tab-me.png (59pt rail) */}
      {!mode().isPhone ? (
        <View
          style={{
            width: 59,
            backgroundColor: mode().isDark ? "#1e211a" : "#edefe4",
          }}
        />
      ) : null}
      <View
        class="flex-1"
        style={{
          paddingLeft: mode().isPhone ? 0 : 28,
          paddingRight: mode().isPhone ? 0 : 18,
          backgroundColor: mode().isDark ? "#11140e" : "#f9faef",
        }}
      >
        {mode().emptyState ? (
          <PtiloMePage
            isDark={() => mode().isDark}
            isPhone={() => mode().isPhone}
          />
        ) : (
          <PtiloMePage
            isDark={() => mode().isDark}
            isPhone={() => mode().isPhone}
            activeAccount={FIXTURE_ACCOUNT}
            bookmarkItems={FIXTURE_BOOKMARKS}
            bookmarkCount={30}
            keepCount={11}
            watchLaterCount={0}
            historyCount={187}
            downloadCount={3}
            followingArtistCount={41}
            downloadTasks={FIXTURE_DOWNLOADS}
            downloadProgressPct={100}
          />
        )}
      </View>
      <View class="absolute right-0 bottom-0 flex-row gap-[4px]" style={{ opacity: 0.001 }}>
        <Button testID="harness_next_mode" onPress={() => idx.update((n) => n + 1)}>
          NEXT_MODE
        </Button>
      </View>
    </View>
  );
}

mount(MePageHarnessApp);

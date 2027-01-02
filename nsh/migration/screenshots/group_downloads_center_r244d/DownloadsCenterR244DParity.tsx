import { mount, Scroll, signal, Text, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { PtiloDownloadCenter } from "../../../packages/venire-ui/src/components/downloads/PtiloDownloadCenter";
import type {
  CenterPage,
  CenterQuery,
  CenterTask,
} from "../../../packages/venire-ui/src/components/downloads/centerContract";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";

const NOW = 1798741526843;

const ITEMS: CenterTask[] = [
  {
    taskId: "pixiv:153006759",
    title: "CC小樱さん",
    workId: 153006759,
    status: "completed",
    outputPath: "/Users/glow/Pictures/Ptilo/Pixiv/153006759_p0.png",
    progress: 1,
    totalBytes: 1850 * 1024 * 1024,
    downloadedBytes: 1850 * 1024 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "153006759",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: [],
    updatedAt: NOW - 60_000,
    canRedownload: true,
  },
  {
    taskId: "pixiv:153006760",
    title: "青岚山谷 · 清晨光影合集",
    workId: 153006760,
    status: "completed",
    outputPath: "/Users/glow/Pictures/Ptilo/Pixiv/153006760_p0.png",
    progress: 1,
    totalBytes: 2100 * 1024 * 1024,
    downloadedBytes: 2100 * 1024 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "153006760",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: [],
    updatedAt: NOW - 120_000,
    canRedownload: true,
  },
  {
    taskId: "pixiv:153006761",
    title: "#153006759",
    workId: 153006761,
    status: "completed",
    outputPath: "/Users/glow/Pictures/Ptilo/Pixiv/153006761_p0.png",
    progress: 1,
    totalBytes: 1750 * 1024 * 1024,
    downloadedBytes: 1750 * 1024 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "153006761",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: [],
    updatedAt: NOW - 240_000,
    canRedownload: true,
  },
];

function Inner(props: { isDark: () => boolean; compact: () => boolean; onToggleTheme: () => void; onToggleWidth: () => void }) {
  const theme = useVenireExpressiveTheme();
  const query = signal<CenterQuery>({
    source: "",
    oldestFirst: false,
    tab: "all",
    status: "all",
    page: 0,
    grouping: "none",
    fileStatus: "all",
    search: "",
  });
  const page = signal<CenterPage>({
    all: 3,
    active: 0,
    running: 0,
    paused: 0,
    queued: 0,
    completed: 3,
    failed: 0,
    history: 3,
    existing: 3,
    missing: 0,
    retryable: 0,
    clearable: 3,
    bytes: Math.round(5.7 * 1024 * 1024 * 1024),
    speed: 0,
    matched: 3,
    pages: 1,
    items: ITEMS,
  });
  const w = () => (props.compact() ? 390 : 1280);
  return (
    <View style={{ width: w(), height: 800, position: "relative", backgroundColor: theme().colors.surface }}>
      <View style={{ position: "absolute", top: 0, left: 0, opacity: 0.001, zIndex: 99, flexDirection: "row" }}>
        <View role="button" testID="toggle-theme" accessibilityLabel="toggle-theme" onPress={props.onToggleTheme}>
          <Text>toggle-theme</Text>
        </View>
        <View role="button" testID="toggle-width" accessibilityLabel="toggle-width" onPress={props.onToggleWidth}>
          <Text>toggle-width</Text>
        </View>
      </View>
      <Scroll style={{ width: w(), height: 800, backgroundColor: theme().colors.surface }}>
        <View style={{ paddingHorizontal: props.compact() ? 12 : 24, paddingVertical: 12, width: "100%" }}>
          <PtiloDownloadCenter
            timelineSections={() => []}
            query={query}
            change={(patch) => query.update((cur) => ({ ...cur, ...patch }))}
            page={page}
            site={() => ({ id: "pixiv", name: "Pixiv" })}
            error={() => ""}
            canManage={() => true}
            desktopFiles={!props.compact()}
            onRefresh={() => {}}
            onBack={() => {}}
            onOpenFolder={() => {}}
            onOpen={() => {}}
            onDetail={() => {}}
            onAction={() => {}}
            localImage={() => null}
            bookmarked={() => false}
            onBookmark={() => {}}
            exportNovels={() => <View />}
            editor={() => <View />}
            storage={() => <View />}
          />
        </View>
      </Scroll>
    </View>
  );
}

export function DownloadsCenterR244DParity() {
  const isDark = signal(true);
  const compact = signal(false);
  return (
    <ThemeProvider appearance={isDark() ? "dark" : "light"}>
      <VenireExpressiveThemeProvider appearanceOverride={isDark() ? "dark" : "light"}>
        <Inner
          isDark={isDark}
          compact={compact}
          onToggleTheme={() => isDark.update((v) => !v)}
          onToggleWidth={() => compact.update((v) => !v)}
        />
      </VenireExpressiveThemeProvider>
    </ThemeProvider>
  );
}

mount(DownloadsCenterR244DParity);

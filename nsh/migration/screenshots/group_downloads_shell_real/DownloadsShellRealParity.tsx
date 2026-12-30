import { mount, Scroll, signal, Text, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { PtiloDownloadsViewAdapter } from "../../../packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter";
import {
  getDownloadScheme,
  type PtiloDownloadHistoryItem,
  type PtiloDownloadTaskSummary,
} from "../../../packages/venire-ui/src/components/downloads/ptilo_download_models";

const NOW = 1798624000000;

const INITIAL_TASKS: PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-101",
    title: "青岚山谷 · 清晨光影合集",
    workId: 120488210,
    status: "downloading",
    outputPath: "/Users/glow/Pictures/Ptilo/Pixiv/2026/120488210_p0.png",
    progress: 0.62,
    totalBytes: 24 * 1024 * 1024,
    downloadedBytes: 14.88 * 1024 * 1024,
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    nativeId: "120488210",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: ["landscape", "morning"],
    updatedAt: NOW - 15_000,
  },
  {
    taskId: "dl-102",
    title: "海风灯塔 · 插画原图",
    workId: 9912440,
    status: "queued",
    outputPath: "/Users/glow/Pictures/Ptilo/Danbooru/9912440.jpg",
    progress: 0,
    totalBytes: 8.2 * 1024 * 1024,
    downloadedBytes: 0,
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    nativeId: "9912440",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: ["lighthouse", "ocean"],
    updatedAt: NOW - 45_000,
  },
  {
    taskId: "dl-103",
    title: "雨夜电车 · 概念设定集",
    workId: 774120,
    status: "paused",
    outputPath: "/Users/glow/Pictures/Ptilo/Yandere/774120.webp",
    progress: 0.38,
    totalBytes: 16.5 * 1024 * 1024,
    downloadedBytes: 6.27 * 1024 * 1024,
    sourceId: "yandere",
    sourceDisplayName: "Yande.re",
    nativeId: "774120",
    mediaUrl: "",
    downloadedBy: "manual",
    tags: ["rain", "train"],
    updatedAt: NOW - 180_000,
  },
  {
    taskId: "dl-104",
    title: "星云航线 · 封面重绘",
    workId: 5192044,
    status: "failed",
    outputPath: "/Users/glow/Pictures/Ptilo/Gelbooru/5192044.png",
    progress: 0.14,
    totalBytes: 19.4 * 1024 * 1024,
    downloadedBytes: 2.71 * 1024 * 1024,
    sourceId: "gelbooru",
    sourceDisplayName: "Gelbooru",
    nativeId: "5192044",
    mediaUrl: "",
    errorMessage: "HTTP 429 Too Many Requests · 建议稍后重试",
    downloadedBy: "manual",
    tags: ["nebula", "scifi"],
    updatedAt: NOW - 300_000,
  },
  {
    taskId: "dl-105",
    title: "冬日短篇 · 第 12 话",
    workId: 300412,
    status: "completed",
    outputPath: "/Users/glow/Comics/Rossi/300412/ch12.cbz",
    progress: 1,
    totalBytes: 42.6 * 1024 * 1024,
    downloadedBytes: 42.6 * 1024 * 1024,
    sourceId: "rossi",
    sourceDisplayName: "Rossi",
    nativeId: "300412-12",
    mediaUrl: "",
    downloadedBy: "auto",
    tags: ["comic", "winter"],
    updatedAt: NOW - 600_000,
    isFromRossi: true,
  },
];

const INITIAL_HISTORY: PtiloDownloadHistoryItem[] = [
  {
    taskId: "hist-201",
    title: "晨雾松林 · 壁纸套装",
    canonicalKey: "pixiv:118203441",
    nativeId: "118203441",
    sourceId: "pixiv",
    sourceDisplayName: "Pixiv",
    destFilePath: "/Users/glow/Pictures/Ptilo/Pixiv/2026/118203441_p0.png",
    mediaUrl: "",
    status: "completed",
    totalBytes: 12.4 * 1024 * 1024,
    downloadedBytes: 12.4 * 1024 * 1024,
    lastDownloadedAt: NOW - 3_600_000,
    downloadCount: 1,
    fileExists: true,
    canRedownload: true,
  },
  {
    taskId: "hist-202",
    title: "白塔素描 · 线稿归档",
    canonicalKey: "danbooru:8831201",
    nativeId: "8831201",
    sourceId: "danbooru",
    sourceDisplayName: "Danbooru",
    destFilePath: "/Users/glow/Pictures/Ptilo/Danbooru/8831201.jpg",
    mediaUrl: "",
    status: "completed",
    totalBytes: 4.1 * 1024 * 1024,
    downloadedBytes: 4.1 * 1024 * 1024,
    lastDownloadedAt: NOW - 86_400_000,
    downloadCount: 2,
    fileExists: false,
    canRedownload: true,
  },
];

export function DownloadsShellRealParity() {
  const isDark = signal(true);
  const tasks = signal<PtiloDownloadTaskSummary[]>(INITIAL_TASKS);
  const history = signal<PtiloDownloadHistoryItem[]>(INITIAL_HISTORY);
  const pathTemplate = signal("{source}/{year}/{author}/{id}_{page}.{ext}");
  const previousPathTemplate = signal<string | null>("{source}/{id}_{page}.{ext}");

  const scheme = () => getDownloadScheme(isDark());

  const retryTask = (taskId: string) => {
    tasks.update((list) =>
      list.map((t) =>
        t.taskId === taskId
          ? { ...t, status: "downloading", errorMessage: null, updatedAt: Date.now() }
          : t,
      ),
    );
  };

  const retryAllFailed = () => {
    tasks.update((list) =>
      list.map((t) =>
        t.status === "failed" || t.status === "cancelled"
          ? { ...t, status: "downloading", errorMessage: null, updatedAt: Date.now() }
          : t,
      ),
    );
  };

  const togglePause = (taskId: string) => {
    tasks.update((list) =>
      list.map((t) => {
        if (t.taskId !== taskId) return t;
        return {
          ...t,
          status: t.status === "paused" ? "downloading" : "paused",
          updatedAt: Date.now(),
        };
      }),
    );
  };

  const applyTemplate = (tpl: string) => {
    previousPathTemplate.set(pathTemplate());
    pathTemplate.set(tpl);
  };

  const rollbackTemplate = () => {
    const prev = previousPathTemplate();
    if (!prev) return;
    previousPathTemplate.set(pathTemplate());
    pathTemplate.set(prev);
  };

  return (
    <ThemeProvider
      appearance={isDark() ? "dark" : "light"}
      style={{ width: 1280, height: 800, position: "relative", backgroundColor: scheme().surface }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
        </View>
      </View>

      <Scroll style={{ width: 1280, height: 800, backgroundColor: scheme().surface }}>
        <View style={{ padding: 24, maxWidth: 1040, width: "100%", alignSelf: "center" }}>
          <PtiloDownloadsViewAdapter
            tasks={tasks}
            history={history}
            activeSiteName="Pixiv"
            hasRossiSite={true}
            pathTemplate={pathTemplate}
            previousPathTemplate={previousPathTemplate}
            speedBytesPerSec={() => 4.2 * 1024 * 1024}
            storageBytes={() => 122.7 * 1024 * 1024}
            isDark={isDark}
            compact={() => false}
            onApplyPathTemplate={applyTemplate}
            onRollbackPathTemplate={rollbackTemplate}
            onRetryAllFailed={retryAllFailed}
            onClearCompleted={(ids) =>
              tasks.update((list) => list.filter((t) => !ids.includes(t.taskId)))
            }
            onClearHistory={(ids) =>
              history.update((list) => list.filter((h) => !ids.includes(h.taskId)))
            }
            onTogglePause={togglePause}
            onCancel={(id) =>
              tasks.update((list) => list.map((t) => (t.taskId === id ? { ...t, status: "cancelled" } : t)))
            }
            onRetry={retryTask}
            onDeleteRecord={(id) => tasks.update((list) => list.filter((t) => t.taskId !== id))}
            onDeleteWithFilesConfirmed={(target) =>
              tasks.update((list) => list.filter((t) => t.taskId !== target.taskId))
            }
            onHistoryDelete={(id) => history.update((list) => list.filter((h) => h.taskId !== id))}
            testID="ptilo-downloads-shell-real"
          />
        </View>
      </Scroll>
    </ThemeProvider>
  );
}

mount(DownloadsShellRealParity);

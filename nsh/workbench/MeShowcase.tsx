/**
 * NSH 1:1 visual showcase for `PtiloMeAccountHeader` + `PtiloDownloadActiveStrip` (Group H).
 * Covers Desktop & Mobile responsive modes, Energy Dark / Light themes,
 * Authenticated Pixiv vs External site, and Downloading / Failed / Completed strips.
 */

import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  PtiloDownloadActiveStrip,
  PtiloMeAccountHeader,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../packages/venire-ui/src/components/me";

const PIXIV_PROFILE: PtiloMeAccountProfile = {
  displayName: "白面鸮工房",
  handle: "ptilopsis_lab",
  userId: "48102934",
  authenticated: true,
  avatarInitial: "白",
};

const EXTERNAL_PROFILE: PtiloMeAccountProfile = {
  displayName: "BooruFlow",
  authenticated: false,
  isExternal: true,
  externalSubtitle: "Safebooru · 多源",
  credentialSummary: "匿名浏览",
  accentHex: "#00B853",
};

const TASK_DOWNLOADING: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "晨雾中的白面鸮与玻璃花房 (3P)",
    status: "downloading",
    progress: 0.64,
    downloadedBytes: 6.4 * (1 << 20),
    totalBytes: 10.0 * (1 << 20),
    updatedAt: 300,
  },
];

const TASK_FAILED: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-2",
    title: "雨夜霓虹站台 · 第 4 页",
    status: "failed",
    progress: 0.3,
    downloadedBytes: 1.2 * (1 << 20),
    totalBytes: 4.0 * (1 << 20),
    updatedAt: 200,
    errorMessage: "CDN 连接超时，轻触重试",
  },
];

const TASK_DONE: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-3",
    title: "海岸物语 第4话 漫画特辑 (12P)",
    status: "completed",
    progress: 1,
    downloadedBytes: 18.2 * (1 << 20),
    totalBytes: 18.2 * (1 << 20),
    updatedAt: 100,
  },
];

interface ShowcaseState {
  readonly isDark: boolean;
  readonly isPhone: boolean;
}

const STATES: readonly ShowcaseState[] = [
  { isDark: true, isPhone: false },
  { isDark: false, isPhone: false },
  { isDark: true, isPhone: true },
  { isDark: false, isPhone: true },
];

function MeShowcase() {
  const idx = signal(0);
  const cur = () => STATES[idx() % STATES.length];
  const bg = () => (cur().isDark ? "#000000" : "#FFFFFF");
  const titleFg = () => (cur().isDark ? "#F2F3F5" : "#181A1F");

  return (
    <View
      class="flex-1 flex-col p-[16px] gap-[12px] relative"
      style={{ backgroundColor: bg() }}
    >
      <Text
        class="text-[16px] leading-[22px] font-extrabold"
        style={{ color: titleFg() }}
      >
        {cur().isPhone ? "我的 · 移动端" : "我的 · 桌面端"}
      </Text>

      <PtiloMeAccountHeader
        profile={PIXIV_PROFILE}
        isPhone={() => cur().isPhone}
        isDark={() => cur().isDark}
        onOpenAuth={() => {}}
        onOpenProfile={() => {}}
        onOpenSettings={() => {}}
      />

      <PtiloMeAccountHeader
        profile={EXTERNAL_PROFILE}
        isPhone={() => cur().isPhone}
        isDark={() => cur().isDark}
        onOpenAuth={() => {}}
        onOpenProfile={() => {}}
      />

      <PtiloDownloadActiveStrip
        tasks={TASK_DOWNLOADING}
        isDark={() => cur().isDark}
        onOpen={() => {}}
        onRetry={() => {}}
      />

      <PtiloDownloadActiveStrip
        tasks={TASK_FAILED}
        isDark={() => cur().isDark}
        onOpen={() => {}}
        onRetry={() => {}}
      />

      <PtiloDownloadActiveStrip
        tasks={TASK_DONE}
        isDark={() => cur().isDark}
        onOpen={() => {}}
        onRetry={() => {}}
      />

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button onPress={() => idx.update((n) => n + 1)}>NEXT_STATE</Button>
      </View>
    </View>
  );
}

mount(MeShowcase);

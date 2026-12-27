/**
 * Isolated 1:1 parity showcase matching `_tmp_real_me_strip_baseline_test.dart`
 * (`420×290` logical, `840×580` @ 2× Retina, Energy Dark & Energy Light).
 */

import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import {
  PtiloDownloadActiveStrip,
  type PtiloDownloadTaskSummary,
} from "../packages/venire-ui/src/components/me";
import { getMeScheme } from "../packages/venire-ui/src/components/me/me_tokens";

const TASK_DOWNLOADING: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "晨雾中的白面鸮与玻璃花房 (3P)",
    status: "downloading",
    progress: 0.64,
    downloadedBytes: Math.round(6.4 * (1 << 20)),
    totalBytes: 10 * (1 << 20),
    updatedAt: 300,
  },
];

const TASK_FAILED: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-2",
    title: "雨夜霓虹站台 · 第 4 页",
    status: "failed",
    progress: 0.3,
    downloadedBytes: Math.round(1.2 * (1 << 20)),
    totalBytes: 4 * (1 << 20),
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
    downloadedBytes: Math.round(18.2 * (1 << 20)),
    totalBytes: Math.round(18.2 * (1 << 20)),
    updatedAt: 100,
  },
];

function MeStripParityShowcase() {
  const isDark = signal(true);
  const bg = () => getMeScheme(isDark()).surface;

  return (
    <View
      class="flex-1 flex-col p-[16px] gap-[12px] relative"
      style={{ backgroundColor: bg() }}
    >
      <PtiloDownloadActiveStrip
        tasks={TASK_DOWNLOADING}
        isDark={() => isDark()}
        onOpen={() => {}}
        onRetry={() => {}}
      />
      <PtiloDownloadActiveStrip
        tasks={TASK_FAILED}
        isDark={() => isDark()}
        onOpen={() => {}}
        onRetry={() => {}}
      />
      <PtiloDownloadActiveStrip
        tasks={TASK_DONE}
        isDark={() => isDark()}
        onOpen={() => {}}
        onRetry={() => {}}
      />

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.001 }}>
        <Button onPress={() => isDark.update((v) => !v)}>TOGGLE_THEME</Button>
      </View>
    </View>
  );
}

mount(MeStripParityShowcase);

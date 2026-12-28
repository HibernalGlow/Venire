/**
 * Isolated 1:1 parity showcase matching `_tmp_real_me_strip_baseline_test.dart`
 * (`420×290` logical, `840×580` @ 2× Retina, Expressive / Energy Dark & Light).
 *
 * R32 (`V28-BIG-NSH9-ME-A11Y-R32`):
 * - Covers downloading, failed, completed, empty, loading, and error states.
 * - Complete `accessibilityLabel` annotations and `nsh-m3@0.3.3` reuse.
 */

import { mount, signal, Text, View } from "nsh";
import { Badge, Button, Card, LinearProgressIndicator } from "nsh-m3";
import {
  PtiloDownloadActiveStrip,
  type PtiloDownloadTaskSummary,
} from "../packages/venire-ui/src/components/me";
import {
  getMeScheme,
  type MeThemePalette,
} from "../packages/venire-ui/src/components/me/me_tokens";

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
  const palette = signal<MeThemePalette>("ptilo_sage");
  const isEmpty = signal(false);
  const isLoading = signal(false);
  const hasError = signal(false);
  const s = () => getMeScheme(isDark(), palette());

  return (
    <View
      testID="me-strip-parity-root"
      accessibilityLabel={`下载条对比视图 ${palette()} ${isDark() ? "深色" : "浅色"}`}
      class="flex-1 flex-col p-[16px] gap-[12px] relative"
      style={{ backgroundColor: s().surface }}
    >
      {isLoading() ? (
        <Card
          testID="me-strip-loading"
          variant="outlined"
          shape="medium"
          accessibilityLabel="正在加载下载队列"
          style={{
            padding: 12,
            rowGap: 6,
            backgroundColor: s().surfaceContainerLow,
          }}
        >
          <Text
            class="text-[12px] leading-[16px] font-semibold"
            style={{ color: s().onSurface }}
          >
            正在加载下载队列...
          </Text>
          <LinearProgressIndicator
            thickness={3}
            accessibilityLabel="下载队列加载进度条"
          />
        </Card>
      ) : null}

      {hasError() ? (
        <Card
          testID="me-strip-error"
          variant="outlined"
          shape="medium"
          accessibilityLabel="下载队列加载失败，点击重试"
          style={{
            padding: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
            backgroundColor: s().surfaceContainerLow,
          }}
        >
          <View class="flex-row items-center gap-[6px] flex-1">
            <Badge
              inline
              label="异常"
              containerColor="error"
              contentColor="onError"
              accessibilityLabel="下载队列异常徽标"
            />
            <Text
              class="text-[12px] leading-[16px] font-medium truncate"
              style={{ color: s().error }}
            >
              下载队列状态获取失败
            </Text>
          </View>
          <Button
            testID="me-strip-error-retry-btn"
            variant="filled"
            size="extraSmall"
            label="重试"
            accessibilityLabel="重试加载下载队列"
            onPress={() => hasError.set(false)}
          />
        </Card>
      ) : null}

      {!isLoading() && !hasError() ? (
        <>
          <PtiloDownloadActiveStrip
            testIDPrefix="strip_downloading"
            tasks={isEmpty() ? [] : TASK_DOWNLOADING}
            isDark={() => isDark()}
            palette={() => palette()}
            showEmptyState
            emptyLabel="当前无进行中下载任务"
            onOpen={() => {}}
            onRetry={() => {}}
          />
          <PtiloDownloadActiveStrip
            testIDPrefix="strip_failed"
            tasks={isEmpty() ? [] : TASK_FAILED}
            isDark={() => isDark()}
            palette={() => palette()}
            showEmptyState={false}
            onOpen={() => {}}
            onRetry={() => {}}
          />
          <PtiloDownloadActiveStrip
            testIDPrefix="strip_done"
            tasks={isEmpty() ? [] : TASK_DONE}
            isDark={() => isDark()}
            palette={() => palette()}
            showEmptyState={false}
            onOpen={() => {}}
            onRetry={() => {}}
          />
        </>
      ) : null}

      <View class="absolute right-0 bottom-0 flex-row gap-[4px]" style={{ opacity: 0.001 }}>
        <Button
          accessibilityLabel="切换暗色与亮色主题"
          onPress={() => isDark.update((v) => !v)}
          label="TOGGLE_THEME"
        />
        <Button
          accessibilityLabel="切换 Expressive 与 Energy 色板"
          onPress={() =>
            palette.update((p) => (p === "energy" ? "ptilo_sage" : "energy"))
          }
          label="TOGGLE_PALETTE"
        />
        <Button
          accessibilityLabel="切换下载队列空状态"
          onPress={() => isEmpty.update((v) => !v)}
          label="TOGGLE_EMPTY"
        />
        <Button
          accessibilityLabel="切换下载队列加载状态"
          onPress={() => isLoading.update((v) => !v)}
          label="TOGGLE_LOADING"
        />
        <Button
          accessibilityLabel="切换下载队列错误状态"
          onPress={() => hasError.update((v) => !v)}
          label="TOGGLE_ERROR"
        />
      </View>
    </View>
  );
}

mount(MeStripParityShowcase);

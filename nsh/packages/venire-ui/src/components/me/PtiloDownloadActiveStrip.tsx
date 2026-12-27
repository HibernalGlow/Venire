/**
 * Atomic 1:1 port of `PtiloDownloadActiveStrip`
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_download_active_strip.dart`, commit `f1cabe30b`).
 *
 * Focus selection priority:
 * 1. active (`downloading` | `queued` | `running` | `paused`)
 * 2. `failed`
 * 3. `completed`
 * Within each bucket, picks the latest `updatedAt`.
 */

import { Canvas, Text, View } from "nsh";
import { getMeScheme, meHexAlpha } from "./me_tokens";

export type PtiloDownloadTaskStatus =
  | "downloading"
  | "queued"
  | "running"
  | "paused"
  | "failed"
  | "completed";

export interface PtiloDownloadTaskSummary {
  readonly taskId: string;
  readonly title: string;
  readonly status: PtiloDownloadTaskStatus;
  readonly progress: number;
  readonly downloadedBytes: number;
  readonly totalBytes: number;
  readonly updatedAt: number;
  readonly errorMessage?: string;
}

export interface PtiloDownloadActiveStripProps {
  readonly tasks: readonly PtiloDownloadTaskSummary[];
  readonly isDark: () => boolean;
  readonly onOpen?: (task: PtiloDownloadTaskSummary) => void;
  readonly onRetry?: (task: PtiloDownloadTaskSummary) => void;
}

function isActiveStatus(s: PtiloDownloadTaskStatus): boolean {
  return s === "downloading" || s === "queued" || s === "running" || s === "paused";
}

export function pickFocusDownloadTask(
  tasks: readonly PtiloDownloadTaskSummary[],
): PtiloDownloadTaskSummary | null {
  const predicates: Array<(t: PtiloDownloadTaskSummary) => boolean> = [
    (t) => isActiveStatus(t.status),
    (t) => t.status === "failed",
    (t) => t.status === "completed",
  ];
  for (const pred of predicates) {
    const hits = tasks.filter(pred).sort((a, b) => b.updatedAt - a.updatedAt);
    if (hits.length > 0) return hits[0];
  }
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "--";
  if (bytes >= 1 << 20) return `${(bytes / (1 << 20)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function PtiloDownloadActiveStrip(props: PtiloDownloadActiveStripProps) {
  const task = () => pickFocusDownloadTask(props.tasks);
  if (!task()) return null;

  const scheme = () => getMeScheme(props.isDark());
  const failed = () => task()!.status === "failed";
  const done = () => task()!.status === "completed";
  const accent = () => (failed() ? scheme().error : scheme().primary);

  const bytesLabel = () => {
    const t = task()!;
    return t.totalBytes > 0
      ? `${formatBytes(t.downloadedBytes)} / ${formatBytes(t.totalBytes)}`
      : `${Math.round(t.progress * 100)}%`;
  };

  const subtitle = () => {
    const t = task()!;
    if (t.status === "failed") {
      return t.errorMessage && t.errorMessage.trim().length > 0
        ? t.errorMessage.trim()
        : "下载失败";
    }
    if (t.status === "completed") return "已完成";
    return `${t.status === "paused" ? "已暂停" : "下载中"} · ${bytesLabel()}`;
  };

  const clampedProgress = () => {
    const v = task()!.progress;
    return Math.max(0.06, Math.min(1, v));
  };

  return (
    <View
      role="button"
      onPress={() => {
        const t = task()!;
        if (done() && props.onOpen) props.onOpen(t);
      }}
      class="flex-row items-center gap-[12px] px-[14px] py-[10px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
      }}
    >
      {/* Status icon drawn via Canvas for crisp vector strokes */}
      <View
        class="w-[36px] h-[36px] rounded-full items-center justify-center"
        style={{
          backgroundColor: meHexAlpha(accent(), props.isDark() ? 0.2 : 0.12),
        }}
      >
        <Canvas
          class="w-[20px] h-[20px]"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            const col = accent();
            cx.strokeStyle = col;
            cx.fillStyle = col;
            cx.lineWidth = 2;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            if (failed()) {
              cx.beginPath();
              cx.arc(c, c, 7.5, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 3.5);
              cx.lineTo(c, c + 1);
              cx.stroke();
              cx.beginPath();
              cx.arc(c, c + 4, 1, 0, Math.PI * 2);
              cx.fill();
            } else if (done()) {
              cx.beginPath();
              cx.moveTo(c - 5, c + 0.5);
              cx.lineTo(c - 1.5, c + 4);
              cx.lineTo(c + 5.5, c - 3.5);
              cx.stroke();
            } else {
              cx.beginPath();
              cx.moveTo(c, c - 5.5);
              cx.lineTo(c, c + 2.5);
              cx.moveTo(c - 3.5, c - 0.5);
              cx.lineTo(c, c + 3);
              cx.lineTo(c + 3.5, c - 0.5);
              cx.moveTo(c - 5.5, c + 6);
              cx.lineTo(c + 5.5, c + 6);
              cx.stroke();
            }
          }}
        />
      </View>

      {/* Title, Subtitle, Linear Progress */}
      <View class="flex-1 flex-col gap-[3px]">
        <Text
          class="text-[13px] leading-[17px] font-bold truncate"
          style={{ color: scheme().onSurface }}
        >
          {task()!.title || task()!.taskId}
        </Text>
        <Text
          class="text-[11px] leading-[14px] truncate"
          style={{ color: failed() ? scheme().error : scheme().onSurfaceVariant }}
        >
          {subtitle()}
        </Text>
        {!failed() && !done() ? (
          <View
            class="h-[5px] rounded-full overflow-hidden mt-[2px]"
            style={{ backgroundColor: scheme().surfaceContainerHighest }}
          >
            <View
              class="h-full rounded-full"
              style={{
                width: `${Math.round(clampedProgress() * 100)}%`,
                backgroundColor: scheme().primary,
              }}
            />
          </View>
        ) : null}
      </View>

      {/* Trailing Tonal Action Button */}
      {failed() && props.onRetry ? (
        <View
          role="button"
          onPress={() => props.onRetry?.(task()!)}
          class="px-[12px] py-[7px] rounded-full"
          style={{ backgroundColor: scheme().errorContainer }}
        >
          <Text
            class="text-[12px] leading-[14px] font-bold"
            style={{ color: scheme().onErrorContainer }}
          >
            重试
          </Text>
        </View>
      ) : done() && props.onOpen ? (
        <View
          role="button"
          onPress={() => props.onOpen?.(task()!)}
          class="px-[12px] py-[7px] rounded-full"
          style={{ backgroundColor: scheme().secondaryContainer }}
        >
          <Text
            class="text-[12px] leading-[14px] font-bold"
            style={{ color: scheme().onSecondaryContainer }}
          >
            打开
          </Text>
        </View>
      ) : null}
    </View>
  );
}

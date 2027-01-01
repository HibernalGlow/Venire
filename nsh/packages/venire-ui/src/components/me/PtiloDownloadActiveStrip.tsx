/**
 * Atomic 1:1 port of `PtiloDownloadActiveStrip`
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_download_active_strip.dart`, commit `f1cabe30b`).
 *
 * Matches Flutter widget tree:
 * `ListTile(dense: true, contentPadding: EdgeInsets.zero)` — no outer bordered card,
 * bare leading status icon, `labelLarge` title, `labelSmall` subtitle,
 * `SizedBox(height: 4)` + `nsh-m3` `LinearProgressIndicator`, trailing `IconButton.filledTonal`.
 *
 * Focus selection priority:
 * 1. active (`downloading` | `queued` | `running` | `paused`)
 * 2. `failed`
 * 3. `completed`
 * Within each bucket, picks the latest `updatedAt`.
 */

import { Canvas, Text, View } from "nsh";
import { LinearProgressIndicator } from "nsh-m3";
import { getMeScheme, type MeThemePalette } from "./me_tokens";

export type PtiloDownloadTaskStatus =
  | "downloading"
  | "queued"
  | "running"
  | "paused"
  | "failed"
  | "completed";

export interface PtiloDownloadTaskSummary {
  readonly taskId: string;
  readonly targetPath?: string;
  readonly title: string;
  readonly status: PtiloDownloadTaskStatus;
  readonly progress: number;
  readonly downloadedBytes: number;
  readonly totalBytes: number;
  readonly updatedAt: number;
  readonly errorMessage?: string;
}

export interface PtiloDownloadActiveStripProps {
  readonly testIDPrefix?: string;
  readonly tasks: readonly PtiloDownloadTaskSummary[];
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
  readonly showEmptyState?: boolean;
  readonly emptyLabel?: string;
  readonly compact?: boolean;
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
  const prefix = () => props.testIDPrefix ?? "ptilo_download_strip";
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const task = () => pickFocusDownloadTask(props.tasks);
  const scheme = () => getMeScheme(props.isDark(), pal());
  const failed = () => task()?.status === "failed";
  const done = () => task()?.status === "completed";
  const accent = () => (failed() ? scheme().error : scheme().primary);

  const bytesLabel = () => {
    const t = task();
    if (!t) return "";
    return t.totalBytes > 0
      ? `${formatBytes(t.downloadedBytes)} / ${formatBytes(t.totalBytes)}`
      : `${Math.round(t.progress * 100)}%`;
  };

  const subtitle = () => {
    const t = task();
    if (!t) return "";
    if (t.status === "failed") {
      return t.errorMessage && t.errorMessage.trim().length > 0
        ? t.errorMessage.trim()
        : "下载失败";
    }
    if (t.status === "completed") return "已完成";
    const statusLabel =
      t.status === "paused" ? "已暂停" : t.status === "queued" ? "排队中" : "下载中";
    return `${statusLabel} · ${bytesLabel()}`;
  };

  const clampedProgress = () => {
    const v = task()?.progress ?? 0;
    return Math.max(0.0, Math.min(1, v));
  };

  return (
    <>
      {task() ? (
        <View
          testID={`${prefix()}_row`}
          role="button"
          accessibilityLabel={`下载任务 ${task()!.title || task()!.taskId}，${subtitle()}`}
          accessibilityState={{ disabled: !(done() && props.onOpen) }}
          onPress={() => {
            const t = task();
            if (t && done() && props.onOpen) props.onOpen(t);
          }}
          class={props.compact ? "flex-row items-center gap-[10px] py-[2px] px-0 min-w-0" : "flex-row items-center gap-[16px] py-[8px] px-0 min-w-0"}
          style={{
            minHeight: props.compact ? 34 : 52,
          }}
        >
          {/* Leading glyph icon (bare, no circle container — matches ListTile.leading) */}
          <View class="w-[24px] h-[24px] items-center justify-center shrink-0" style={{ flexShrink: 0 }}>
            <Canvas
              class="w-[24px] h-[24px]"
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
                  cx.arc(c, c, 9, 0, Math.PI * 2);
                  cx.stroke();
                  cx.beginPath();
                  cx.moveTo(c, c - 4.5);
                  cx.lineTo(c, c + 1);
                  cx.stroke();
                  cx.beginPath();
                  cx.arc(c, c + 4.5, 1.1, 0, Math.PI * 2);
                  cx.fill();
                } else if (done()) {
                  cx.beginPath();
                  cx.moveTo(c - 6, c - 1);
                  cx.lineTo(c - 1.5, c + 3.5);
                  cx.lineTo(c + 6.5, c - 5);
                  cx.moveTo(c - 6.5, c + 7.5);
                  cx.lineTo(c + 6.5, c + 7.5);
                  cx.stroke();
                } else {
                  cx.beginPath();
                  cx.arc(c, c, 9, 0, Math.PI * 2);
                  cx.stroke();
                  cx.beginPath();
                  cx.moveTo(c, c - 4.5);
                  cx.lineTo(c, c + 3);
                  cx.moveTo(c - 3.5, c);
                  cx.lineTo(c, c + 3.5);
                  cx.lineTo(c + 3.5, c);
                  cx.stroke();
                }
              }}
            />
          </View>

          {/* Title (labelLarge), Subtitle (labelSmall), nsh-m3 LinearProgressIndicator */}
          <View class="flex-1 flex-col gap-[2px] min-w-0" style={{ flexShrink: 1 }}>
            <Text
              class={props.compact ? "text-[12px] leading-[16px] font-medium truncate min-w-0" : "text-[14px] leading-[20px] font-medium truncate min-w-0"}
              style={{ color: scheme().onSurface, flexShrink: 1 }}
            >
              {task()!.title || task()!.taskId}
            </Text>
            <Text
              class={props.compact ? "text-[10px] leading-[13px] truncate min-w-0" : "text-[11px] leading-[16px] truncate min-w-0"}
              style={{ color: failed() ? scheme().error : scheme().onSurfaceVariant, flexShrink: 1 }}
            >
              {subtitle()}
            </Text>
            {!failed() && !done() ? (
              <View class={props.compact ? "mt-[2px]" : "mt-[4px]"}>
                <LinearProgressIndicator
                  value={clampedProgress()}
                  thickness={4}
                  accessibilityLabel={`下载进度 ${Math.round(clampedProgress() * 100)}%`}
                />
              </View>
            ) : null}
          </View>

          {/* Trailing IconButton.filledTonal (40×40 circular tonal button) */}
          {failed() && props.onRetry ? (
            <View
              testID={`${prefix()}_retry`}
              role="button"
              accessibilityLabel={`重试下载 ${task()!.title || task()!.taskId}`}
              accessibilityState={{ disabled: false }}
              onPress={() => {
                const t = task();
                if (t) props.onRetry?.(t);
              }}
              class="w-[40px] h-[40px] rounded-full items-center justify-center shrink-0"
              style={{ backgroundColor: scheme().secondaryContainer, flexShrink: 0 }}
            >
              <Canvas
                class="w-[20px] h-[20px]"
                draw={(cx, sz) => {
                  const c = sz.width / 2;
                  cx.strokeStyle = scheme().onSecondaryContainer;
                  cx.lineWidth = 1.8;
                  cx.lineCap = "round";
                  cx.lineJoin = "round";
                  cx.beginPath();
                  cx.arc(c, c, 6.5, -Math.PI * 0.25, Math.PI * 1.45);
                  cx.stroke();
                  cx.beginPath();
                  cx.moveTo(c + 3.8, c - 6.8);
                  cx.lineTo(c + 5.2, c - 3.6);
                  cx.lineTo(c + 1.8, c - 3.2);
                  cx.stroke();
                }}
              />
            </View>
          ) : done() && props.onOpen ? (
            <View
              testID={`${prefix()}_open`}
              role="button"
              accessibilityLabel={`打开 ${task()!.title || task()!.taskId}`}
              accessibilityState={{ disabled: false }}
              onPress={() => {
                const t = task();
                if (t) props.onOpen?.(t);
              }}
              class="w-[40px] h-[40px] rounded-full items-center justify-center shrink-0"
              style={{ backgroundColor: scheme().secondaryContainer, flexShrink: 0 }}
            >
              <Canvas
                class="w-[20px] h-[20px]"
                draw={(cx, sz) => {
                  const c = sz.width / 2;
                  cx.strokeStyle = scheme().onSecondaryContainer;
                  cx.lineWidth = 1.8;
                  cx.lineCap = "round";
                  cx.lineJoin = "round";
                  cx.beginPath();
                  cx.moveTo(c - 1.5, c - 6);
                  cx.lineTo(c - 5.5, c - 6);
                  cx.lineTo(c - 5.5, c + 5.5);
                  cx.lineTo(c + 5.5, c + 5.5);
                  cx.lineTo(c + 5.5, c + 1.5);
                  cx.stroke();
                  cx.beginPath();
                  cx.moveTo(c + 1, c - 6);
                  cx.lineTo(c + 6, c - 6);
                  cx.lineTo(c + 6, c - 1);
                  cx.moveTo(c + 6, c - 6);
                  cx.lineTo(c - 1, c + 1);
                  cx.stroke();
                }}
              />
            </View>
          ) : null}
        </View>
      ) : props.showEmptyState ? (
        <View
          testID={`${prefix()}_empty`}
          accessibilityLabel={props.emptyLabel ?? "当前无活跃下载任务"}
          class="flex-row items-center py-[8px] min-w-0"
          style={{ minHeight: 40 }}
        >
          <Text
            class="text-[12px] leading-[16px] min-w-0"
            style={{ color: scheme().onSurfaceVariant, flexShrink: 1 }}
          >
            {props.emptyLabel ?? "当前无活跃下载任务"}
          </Text>
        </View>
      ) : null}
    </>
  );
}

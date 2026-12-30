// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_download_feedback.dart

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export type DownloadTaskStatus =
  | "idle"
  | "queued"
  | "running"
  | "downloading"
  | "completed"
  | "failed"
  | "cancelled";

export interface PtiloDownloadTaskInfo {
  readonly taskId: string;
  readonly status: DownloadTaskStatus;
  readonly progress?: number;
  readonly outputPath?: string;
  readonly errorMessage?: string;
}

export function isPtiloDownloadTaskActive(
  task?: PtiloDownloadTaskInfo | null,
): boolean {
  return Boolean(
    task &&
      (task.status === "downloading" ||
        task.status === "queued" ||
        task.status === "running"),
  );
}

export interface PtiloDetailDownloadButtonIconProps {
  readonly task?: PtiloDownloadTaskInfo | null;
  readonly size?: number;
}

export function PtiloDetailDownloadButtonIcon(
  props: PtiloDetailDownloadButtonIconProps,
) {
  const theme = useVenireExpressiveTheme();
  const size = () => props.size ?? 18;
  const active = () => isPtiloDownloadTaskActive(props.task);
  const completed = () => props.task?.status === "completed";
  const failed = () =>
    props.task?.status === "failed" || props.task?.status === "cancelled";

  return (
    <Show
      when={active}
      fallback={
        <Show
          when={completed}
          fallback={
            <Show
              when={failed}
              fallback={
                <DetailGlyph
                  name="download"
                  size={size()}
                  color={() => theme().scheme.onSurface}
                />
              }
            >
              <DetailGlyph
                name="refresh"
                size={size()}
                color={() => theme().scheme.error}
              />
            </Show>
          }
        >
          <DetailGlyph
            name="check"
            size={size()}
            color={() => theme().scheme.primary}
          />
        </Show>
      }
    >
      <DetailGlyph
        name="clock"
        size={size()}
        color={() => theme().scheme.primary}
      />
    </Show>
  );
}

export interface PtiloDetailDownloadProgressCardProps {
  readonly task: PtiloDownloadTaskInfo;
  readonly onOpenFile?: (outputPath: string) => void;
  readonly onRetry?: (taskId: string) => void;
}

export function PtiloDetailDownloadProgressCard(
  props: PtiloDetailDownloadProgressCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const active = () => isPtiloDownloadTaskActive(props.task);
  const completed = () => props.task.status === "completed";
  const failed = () =>
    props.task.status === "failed" || props.task.status === "cancelled";
  const progress = () => Math.max(0, Math.min(1, props.task.progress ?? 0));
  const pct = () => Math.round(progress() * 100);
  const bgColor = () =>
    failed()
      ? theme().scheme.errorContainer
      : completed()
        ? theme().scheme.secondaryContainer
        : theme().scheme.primaryContainer;
  const fgColor = () =>
    failed()
      ? theme().scheme.onErrorContainer
      : completed()
        ? theme().scheme.onSecondaryContainer
        : theme().scheme.onPrimaryContainer;
  const statusLabel = () => {
    if (props.task.status === "queued") {
      return "排队等待下载原图…";
    }
    if (active()) {
      return progress() > 0.12 && progress() < 1
        ? `正在下载原图 · ${pct()}%`
        : "正在下载原图…";
    }
    if (completed()) {
      return "原图已下载完成";
    }
    const err = (props.task.errorMessage ?? "").trim();
    if (props.task.status === "cancelled") {
      return err.length > 0 ? `下载已取消 · ${err}` : "下载已取消";
    }
    if (props.task.status === "idle") {
      return "等待开始下载原图";
    }
    return err.length > 0 ? `下载失败 · ${err}` : "下载失败";
  };

  return (
    <View
      accessibilityLabel={statusLabel()}
      accessibilityState={() => ({
        busy: active(),
        disabled: props.task.status === "idle",
      })}
      style={() => ({
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 14,
        backgroundColor: bgColor(),
        gap: 6,
        minWidth: 0,
      })}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minWidth: 0,
        }}
      >
        <PtiloDetailDownloadButtonIcon task={props.task} size={16} />
        <Text
          style={() => ({
            flex: 1,
            minWidth: 0,
            flexShrink: 1,
            maxLines: 1,
            textOverflow: "ellipsis",
            fontSize: 12,
            fontWeight: "700",
            color: fgColor(),
          })}
        >
          {statusLabel()}
        </Text>

        <Show
          when={() =>
            Boolean(completed() && props.task.outputPath && props.onOpenFile)
          }
        >
          <View
            role="button"
            accessibilityLabel="定位已下载的原图文件"
            accessibilityState={{ disabled: false }}
            onClick={() => props.onOpenFile?.(props.task.outputPath ?? "")}
            style={{
              cursor: "pointer",
              paddingHorizontal: 8,
              paddingVertical: 4,
              flexShrink: 0,
            }}
          >
            <Text
              style={() => ({
                maxLines: 1,
                textOverflow: "ellipsis",
                fontSize: 12,
                fontWeight: "700",
                color: fgColor(),
              })}
            >
              定位文件
            </Text>
          </View>
        </Show>

        <Show when={() => Boolean(failed() && props.onRetry)}>
          <View
            role="button"
            accessibilityLabel="重试下载原图"
            accessibilityState={{ disabled: false }}
            onClick={() => props.onRetry?.(props.task.taskId)}
            style={{
              cursor: "pointer",
              paddingHorizontal: 8,
              paddingVertical: 4,
              flexShrink: 0,
            }}
          >
            <Text
              style={() => ({
                maxLines: 1,
                textOverflow: "ellipsis",
                fontSize: 12,
                fontWeight: "700",
                color: fgColor(),
              })}
            >
              重试
            </Text>
          </View>
        </Show>
      </View>

      <Show when={active}>
        <View
          accessibilityLabel={`原图下载进度 ${pct()}%`}
          style={() => ({
            height: 4,
            borderRadius: 999,
            overflow: "hidden",
            backgroundColor: theme().scheme.surfaceContainerHighest,
          })}
        >
          <View
            style={() => ({
              width: `${Math.max(4, pct())}%`,
              height: 4,
              borderRadius: 999,
              backgroundColor: theme().scheme.primary,
            })}
          />
        </View>
      </Show>
    </View>
  );
}

export interface PtiloDetailDownloadProgressBannerProps {
  readonly task?: PtiloDownloadTaskInfo | null;
  readonly onOpenFile?: (outputPath: string) => void;
  readonly onRetry?: (taskId: string) => void;
}

export function PtiloDetailDownloadProgressBanner(
  props: PtiloDetailDownloadProgressBannerProps,
) {
  return (
    <Show when={() => Boolean(props.task)}>
      <View style={{ paddingTop: 10 }}>
        <PtiloDetailDownloadProgressCard
          task={props.task!}
          onOpenFile={props.onOpenFile}
          onRetry={props.onRetry}
        />
      </View>
    </Show>
  );
}

export function Tree_PtiloDetailDownloadButtonIcon_build(
  props: PtiloDetailDownloadButtonIconProps,
) {
  return <PtiloDetailDownloadButtonIcon {...props} />;
}

export function Tree_PtiloDetailDownloadProgressBanner_build(
  props: PtiloDetailDownloadProgressBannerProps,
) {
  return <PtiloDetailDownloadProgressBanner {...props} />;
}

export function Tree__ProgressCard_build(
  props: PtiloDetailDownloadProgressCardProps,
) {
  return <PtiloDetailDownloadProgressCard {...props} />;
}

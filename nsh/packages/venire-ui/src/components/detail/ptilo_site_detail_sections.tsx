// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail_sections.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface SiteAttachmentItem {
  readonly name: string;
  readonly kind: string;
  readonly url: string;
  readonly sizeBytes?: number;
  readonly previewOnly?: boolean;
}

export interface SiteAttachmentListProps {
  readonly files?: readonly SiteAttachmentItem[];
  readonly initialExpanded?: boolean;
  readonly onDownload?: (file: SiteAttachmentItem) => void;
}

function isAvailable(file: SiteAttachmentItem): boolean {
  return !file.previewOnly && file.url.length > 0;
}

function formatAttachmentKind(kind: string): string {
  switch (kind.trim().toLowerCase()) {
    case "image":
    case "img":
      return "图片";
    case "video":
      return "视频";
    case "audio":
      return "音频";
    case "archive":
    case "zip":
      return "压缩包";
    case "pdf":
      return "文档";
    case "text":
    case "txt":
      return "文本";
    case "ugoira":
      return "动图";
    default:
      return /[\u4e00-\u9fff]/.test(kind) ? kind : "文件";
  }
}

function formatAttachmentBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "未知大小";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function SiteAttachmentList(props: SiteAttachmentListProps) {
  const theme = useVenireExpressiveTheme();
  const expanded = signal(props.initialExpanded ?? false);
  const doneUrls = signal<Record<string, boolean>>({});
  const failedUrls = signal<Record<string, boolean>>({});
  const activeUrl = signal<string | null>(null);
  const files = props.files ?? [];
  const availableCount = files.filter(isAvailable).length;

  const doneCount = () =>
    files.filter((f) => isAvailable(f) && Boolean(doneUrls()[f.url])).length;

  const triggerDownload = (list: readonly SiteAttachmentItem[]) => {
    if (activeUrl() !== null) return;
    for (const file of list) {
      if (!isAvailable(file) || doneUrls()[file.url]) continue;
      activeUrl.set(file.url);
      try {
        props.onDownload?.(file);
        doneUrls.set({ ...doneUrls(), [file.url]: true });
        const nextFailed = { ...failedUrls() };
        delete nextFailed[file.url];
        failedUrls.set(nextFailed);
      } catch {
        failedUrls.set({ ...failedUrls(), [file.url]: true });
      }
    }
    activeUrl.set(null);
  };

  return (
    <Card
      variant="filled"
      radius={18}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 8, minWidth: 0 }}>
        <Pressable
          role="button"
          accessibilityLabel={`附件列表，已完成 ${doneCount()}/${availableCount}`}
          accessibilityState={{ expanded: expanded() }}
          onPress={() => expanded.set(!expanded())}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            minWidth: 0,
          }}
        >
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              color: theme().scheme.onSurface,
              flexShrink: 1,
            })}
          >
            {availableCount > 0 ? `附件 · ${doneCount()}/${availableCount}` : "附件 · 暂无可下载项"}
          </Text>
          <DetailGlyph
            name={expanded() ? "chevronUp" : "chevronDown"}
            size={16}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </Pressable>

        <Show when={() => expanded()}>
          <View style={{ flexDirection: "column", gap: 8, minWidth: 0 }}>
            <Show
              when={() => files.length > 0}
              fallback={
                <Text
                  style={() => ({
                    fontSize: 12,
                    color: theme().scheme.onSurfaceVariant,
                    flexShrink: 1,
                  })}
                >
                  暂无附件
                </Text>
              }
            >
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Button
                  variant="tonal"
                  disabled={activeUrl() !== null || doneCount() >= availableCount}
                  onPress={() => triggerDownload(files.filter((f) => isAvailable(f) && !doneUrls()[f.url]))}
                >
                  {activeUrl() !== null ? "下载中…" : "下载全部"}
                </Button>
                <Button
                  variant="text"
                  disabled={activeUrl() !== null}
                  onPress={() =>
                    triggerDownload(
                      files.filter((f) => isAvailable(f) && !doneUrls()[f.url] && f.kind.toLowerCase() === "image"),
                    )
                  }
                >
                  仅图片
                </Button>
              </View>

              <Each of={files} key={(f, idx) => `${f.url || f.name}_${idx}`}>
                {(f) => {
                  const avail = isAvailable(f);
                  const kindLabel = formatAttachmentKind(f.kind);
                  const displayName = f.name || kindLabel;
                  const isFailed = () => Boolean(failedUrls()[f.url]);
                  const isBusy = () => activeUrl() === f.url;
                  const subtitle = () => {
                    if (isBusy()) return `${kindLabel} · 下载中…`;
                    if (isFailed()) return `${kindLabel} · 下载失败，点击重试`;
                    if (!avail) return `${kindLabel} · 仅预览`;
                    return (f.sizeBytes ?? 0) > 0
                      ? `${kindLabel} · ${formatAttachmentBytes(f.sizeBytes!)}`
                      : kindLabel;
                  };
                  return (
                    <View
                      style={() => ({
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        minWidth: 0,
                        paddingVertical: 6,
                        paddingHorizontal: 8,
                        borderRadius: 12,
                        backgroundColor: isFailed()
                          ? theme().scheme.errorContainer
                          : theme().scheme.surfaceContainerHigh,
                      })}
                    >
                      <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
                        <Text
                          style={() => ({
                            fontSize: 12,
                            fontWeight: "600",
                            color: isFailed()
                              ? theme().scheme.onErrorContainer
                              : theme().scheme.onSurface,
                            flexShrink: 1,
                          })}
                        >
                          {displayName}
                        </Text>
                        <Text
                          style={() => ({
                            fontSize: 11,
                            color: isFailed()
                              ? theme().scheme.onErrorContainer
                              : theme().scheme.onSurfaceVariant,
                            flexShrink: 1,
                          })}
                        >
                          {subtitle()}
                        </Text>
                      </View>
                      <Show
                        when={() => Boolean(doneUrls()[f.url])}
                        fallback={
                          <Pressable
                            role="button"
                            disabled={activeUrl() !== null || !avail}
                            accessibilityLabel={
                              !avail
                                ? `${displayName} 仅预览，不可下载`
                                : isFailed()
                                  ? `重试下载 ${displayName}`
                                  : `下载 ${displayName}`
                            }
                            accessibilityState={{
                              disabled: activeUrl() !== null || !avail,
                              busy: isBusy(),
                            }}
                            onPress={() => triggerDownload([f])}
                            style={() => ({
                              width: 30,
                              height: 30,
                              flexShrink: 0,
                              borderRadius: 999,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: isFailed()
                                ? theme().scheme.errorContainer
                                : "transparent",
                            })}
                          >
                            <DetailGlyph
                              name={isFailed() ? "refresh" : "download"}
                              size={16}
                              color={() =>
                                isFailed()
                                  ? theme().scheme.error
                                  : avail
                                    ? theme().scheme.primary
                                    : theme().scheme.onSurfaceVariant
                              }
                            />
                          </Pressable>
                        }
                      >
                        <View accessibilityLabel={`${displayName} 已下载`} style={{ flexShrink: 0 }}>
                          <DetailGlyph name="check" size={16} color={() => theme().scheme.primary} />
                        </View>
                      </Show>
                    </View>
                  );
                }}
              </Each>
            </Show>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree__AttachmentState_build(props: SiteAttachmentListProps) {
  return <SiteAttachmentList {...props} />;
}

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
      <View style={{ padding: 12, flexDirection: "column", gap: 8 }}>
        <Pressable
          onPress={() => expanded.set(!expanded())}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            {`附件 · ${doneCount()}/${availableCount}`}
          </Text>
          <DetailGlyph
            name={expanded() ? "chevronUp" : "chevronDown"}
            size={16}
            color={() => theme().scheme.onSurfaceVariant}
          />
        </Pressable>

        <Show when={() => expanded()}>
          <View style={{ flexDirection: "column", gap: 8 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button
                variant="tonal"
                disabled={activeUrl() !== null || doneCount() >= availableCount}
                onPress={() => triggerDownload(files.filter((f) => isAvailable(f) && !doneUrls()[f.url]))}
              >
                下载全部
              </Button>
              <Button
                variant="text"
                disabled={activeUrl() !== null}
                onPress={() =>
                  triggerDownload(
                    files.filter((f) => isAvailable(f) && !doneUrls()[f.url] && f.kind === "image"),
                  )
                }
              >
                仅图片
              </Button>
            </View>

            <Each of={files} key={(f, idx) => `${f.url || f.name}_${idx}`}>
              {(f) => {
                const avail = isAvailable(f);
                const subtitle = !avail
                  ? "仅预览"
                  : (f.sizeBytes ?? 0) > 0
                    ? `${f.kind} · ${f.sizeBytes} B`
                    : f.kind;
                return (
                  <View
                    style={() => ({
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      paddingVertical: 6,
                      paddingHorizontal: 8,
                      borderRadius: 12,
                      backgroundColor: theme().scheme.surfaceContainerHigh,
                    })}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={() => ({ fontSize: 12, fontWeight: "600", color: theme().scheme.onSurface })}>
                        {f.name || f.kind}
                      </Text>
                      <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                        {subtitle}
                      </Text>
                    </View>
                    <Show
                      when={() => Boolean(doneUrls()[f.url])}
                      fallback={
                        <Pressable
                          disabled={activeUrl() !== null || !avail}
                          onPress={() => triggerDownload([f])}
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 999,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <DetailGlyph
                            name={failedUrls()[f.url] ? "refresh" : "download"}
                            size={16}
                            color={() =>
                              avail
                                ? theme().scheme.primary
                                : theme().scheme.onSurfaceVariant
                            }
                          />
                        </Pressable>
                      }
                    >
                      <DetailGlyph name="check" size={16} color={() => theme().scheme.primary} />
                    </Show>
                  </View>
                );
              }}
            </Each>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree__AttachmentState_build(props: SiteAttachmentListProps) {
  return <SiteAttachmentList {...props} />;
}

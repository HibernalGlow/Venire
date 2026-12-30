// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_manga_series_workspace_host.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface MangaSeriesWorkItem {
  readonly id: string;
  readonly title: string;
  readonly pageCount: number;
  readonly bookmarkCount: number;
  readonly previewUrl?: string;
}

export interface PtiloMangaSeriesWorkspaceProps {
  readonly seriesTitle?: string;
  readonly seriesId?: string;
  readonly authorName?: string;
  readonly contentCount?: number;
  readonly works?: readonly MangaSeriesWorkItem[];
  readonly currentArtworkId?: string;
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly batchDownloading?: boolean;
  readonly onOpenArtist?: () => void;
  readonly onOpenWork?: (work: MangaSeriesWorkItem, preferReader: boolean) => void;
  readonly onHandoffRossi?: (works: readonly MangaSeriesWorkItem[]) => void;
  readonly onBatchDownload?: (works: readonly MangaSeriesWorkItem[]) => void;
  readonly onRefresh?: () => void;
}

export function PtiloMangaSeriesWorkspaceHost(props: PtiloMangaSeriesWorkspaceProps) {
  const theme = useVenireExpressiveTheme();
  const reversed = signal(false);
  const works = props.works ?? [];
  const ordered = () => (reversed() ? [...works].reverse() : [...works]);
  const totalPages = works.reduce((acc, w) => acc + w.pageCount, 0);
  const displayCount = Math.max(props.contentCount ?? 0, works.length);
  const firstWork = works[0];
  const latestWork = works.length >= 2 ? works[works.length - 1] : undefined;

  return (
    <View style={{ padding: 16, flexDirection: "column", gap: 10, minWidth: 0 }}>
      <Card
        variant="filled"
        radius={22}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minWidth: 0 }}>
            <View
              style={() => ({
                width: 42,
                height: 42,
                flexShrink: 0,
                borderRadius: 14,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme().scheme.secondaryContainer,
              })}
            >
              <DetailGlyph
                name="openBook"
                size={20}
                color={() => theme().scheme.onSecondaryContainer}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              <Text
                style={() => ({
                  fontSize: 16,
                  fontWeight: "800",
                  flexShrink: 1,
                  color: theme().scheme.onSurface,
                })}
              >
                {props.seriesTitle?.trim() || "漫画系列工作空间"}
              </Text>
              <Show when={() => Boolean(props.authorName?.trim())}>
                <Pressable
                  accessibilityLabel={`查看画师：${props.authorName ?? ""}`}
                  accessibilityState={{ selected: false }}
                  onPress={() => props.onOpenArtist?.()}
                  style={() => ({
                    alignSelf: "flex-start",
                    maxWidth: "100%",
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: theme().scheme.surfaceContainerHigh,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "700",
                      flexShrink: 1,
                      color: theme().scheme.primary,
                    })}
                  >
                    {props.authorName ?? ""}
                  </Text>
                  <DetailGlyph name="chevronRight" size={14} color={() => theme().scheme.onSurfaceVariant} />
                </Pressable>
              </Show>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Chip variant="assist" label={`共 ${displayCount} 话`} />
                <Show when={() => totalPages > 0}>
                  <Chip variant="assist" label={`共 ${totalPages} 页`} />
                </Show>
                <Show when={() => Boolean(props.seriesId)}>
                  <Chip variant="assist" label={`系列 #${props.seriesId}`} />
                </Show>
              </View>
            </View>
          </View>

          <Show when={() => Boolean(firstWork)}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button
                variant="filled"
                onPress={() => firstWork && props.onOpenWork?.(firstWork, true)}
              >
                从第 1 话开看
              </Button>
              <Show when={() => Boolean(latestWork)}>
                <Button
                  variant="tonal"
                  onPress={() => latestWork && props.onOpenWork?.(latestWork, true)}
                >
                  最新话
                </Button>
              </Show>
              <Button
                variant="tonal"
                onPress={() => reversed.set(!reversed())}
              >
                {reversed() ? "倒序" : "正序"}
              </Button>
            </View>
          </Show>
        </View>
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Show when={() => Boolean(props.onHandoffRossi) && works.length > 0}>
          <Button variant="tonal" onPress={() => props.onHandoffRossi?.(ordered())}>
            整套移交 Rossi 连读
          </Button>
        </Show>
        <Show when={() => works.length > 0}>
          <Button
            variant="tonal"
            disabled={Boolean(props.batchDownloading)}
            onPress={() => props.onBatchDownload?.(ordered())}
          >
            {props.batchDownloading ? "正在加入队列…" : "批量下载系列"}
          </Button>
        </Show>
        <Show when={() => Boolean(props.seriesId)}>
          <Button
            variant="outlined"
            disabled={Boolean(props.loading)}
            onPress={() => props.onRefresh?.()}
          >
            刷新目录
          </Button>
        </Show>
      </View>

      <Show when={() => Boolean(props.error) && !props.loading}>
        <Card
          variant="filled"
          radius={12}
          containerColor={theme().scheme.errorContainer}
        >
          <View
            style={{
              padding: 10,
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 12,
                color: theme().scheme.onErrorContainer,
              })}
            >
              {`系列目录加载失败：${props.error || "请稍后重试"}`}
            </Text>
            <Button variant="text" onPress={() => props.onRefresh?.()}>
              重试
            </Button>
          </View>
        </Card>
      </Show>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          paddingHorizontal: 4,
        }}
      >
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().scheme.onSurface,
          })}
        >
          {`系列目录 (${works.length})`}
        </Text>
        <Text
          style={() => ({
            fontSize: 11,
            flexShrink: 1,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {props.loading ? "正在加载完整目录…" : "点条目查看详情 · 点阅读进入 Rossi"}
        </Text>
      </View>

      <Show
        when={() => works.length > 0}
        fallback={
          <View
            style={() => ({
              padding: 20,
              borderRadius: 14,
              backgroundColor: theme().scheme.surfaceContainerLow,
              alignItems: "center",
            })}
          >
            <Text
              style={() => ({
                fontSize: 13,
                flexShrink: 1,
                textAlign: "center",
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {props.loading
                ? "正在加载完整系列漫画…"
                : "暂无系列作品记录，打开同系列任一作品后将自动收录至此。"}
            </Text>
          </View>
        }
      >
        <View style={{ flexDirection: "column", gap: 4, minWidth: 0 }}>
          <Each of={ordered()} key={(work, idx) => `${work.id}_${idx}`}>
            {(work, idx) => {
              const isCurrent = work.id === props.currentArtworkId;
              const order = reversed() ? works.length - idx : idx + 1;
              const label = order < 10 ? `0${order}` : String(order);
              return (
                <Pressable
                  accessibilityLabel={`查看作品详情：${work.title}${isCurrent ? "（当前）" : ""}`}
                  accessibilityState={{ selected: isCurrent }}
                  onPress={() => props.onOpenWork?.(work, false)}
                  style={() => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 14,
                    minWidth: 0,
                    backgroundColor: isCurrent
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <View
                    style={() => ({
                      width: 30,
                      height: 30,
                      flexShrink: 0,
                      borderRadius: 10,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isCurrent
                        ? theme().scheme.primary
                        : theme().scheme.secondaryContainer,
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 11,
                        fontWeight: "800",
                        color: isCurrent
                          ? theme().scheme.onPrimary
                          : theme().scheme.onSecondaryContainer,
                      })}
                    >
                      {label}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text
                      style={() => ({
                        fontSize: 13,
                        flexShrink: 1,
                        fontWeight: isCurrent ? "800" : "600",
                        color: theme().scheme.onSurface,
                      })}
                    >
                      {work.title}
                    </Text>
                    <Text
                      style={() => ({
                        fontSize: 11,
                        flexShrink: 1,
                        color: theme().scheme.onSurfaceVariant,
                      })}
                    >
                      {`${work.pageCount} 页 · 收藏 ${work.bookmarkCount}`}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel={isCurrent ? `当前作品：${work.title}` : `在 Rossi 中阅读：${work.title}`}
                    accessibilityState={{ selected: isCurrent }}
                    onPress={() => props.onOpenWork?.(work, true)}
                    style={() => ({
                      flexShrink: 0,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: isCurrent
                        ? theme().scheme.primary
                        : theme().scheme.secondaryContainer,
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 11,
                        fontWeight: "700",
                        color: isCurrent
                          ? theme().scheme.onPrimary
                          : theme().scheme.onSecondaryContainer,
                      })}
                    >
                      {isCurrent ? "当前" : "阅读"}
                    </Text>
                  </Pressable>
                </Pressable>
              );
            }}
          </Each>
        </View>
      </Show>
    </View>
  );
}

export function Tree_showPtiloMangaSeriesWorkspaceSheet(
  props: PtiloMangaSeriesWorkspaceProps,
) {
  return <PtiloMangaSeriesWorkspaceHost {...props} />;
}

export function Tree__PtiloMangaSeriesWorkspaceHostState_build(
  props: PtiloMangaSeriesWorkspaceProps,
) {
  return <PtiloMangaSeriesWorkspaceHost {...props} />;
}

// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace.dart

import { Each, Pressable, ScrollView, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import {
  PtiloArtistSelectionBar,
  type PtiloArtistSelectionBarProps,
} from "./ptilo_artist_selection_bar";

export type ArtistWorkspaceTabId =
  | "all"
  | "illustrations"
  | "manga"
  | "novels"
  | "bookmarks"
  | "info"
  | "tags"
  | "links"
  | "announcements";

const TAB_LABELS: Record<ArtistWorkspaceTabId, string> = {
  all: "全部",
  illustrations: "插画",
  manga: "漫画",
  novels: "小说",
  bookmarks: "收藏",
  info: "资料",
  tags: "标签",
  links: "链接",
  announcements: "公告",
};

export interface PtiloArtistWorkspaceStatusProps {
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
}

export function PtiloArtistWorkspaceStatus(
  props: PtiloArtistWorkspaceStatusProps,
) {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ padding: 24, alignItems: "center", gap: 10 }}>
      <Show
        when={() => Boolean(props.loading)}
        fallback={
          <View style={{ alignItems: "center", gap: 8 }}>
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {props.failed ? "加载画师内容失败" : "暂无作品"}
            </Text>
            <Show when={() => Boolean(props.failed && props.onRetry)}>
              <Pressable
                accessibilityLabel="重试加载画师内容"
                onPress={() => props.onRetry?.()}
                style={() => ({
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: theme().scheme.secondaryContainer,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().scheme.onSecondaryContainer,
                  })}
                >
                  重试
                </Text>
              </Pressable>
            </Show>
          </View>
        }
      >
        <Text
          style={() => ({
            fontSize: 13,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          正在加载画师内容…
        </Text>
      </Show>
    </View>
  );
}

export interface PtiloArtistWorkspaceDockProps {
  readonly loading?: boolean;
  readonly hosted?: boolean;
  readonly showFloatingAction?: boolean;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onToggleFloating?: () => void;
  readonly onClose?: () => void;
}

export function PtiloArtistWorkspaceDock(props: PtiloArtistWorkspaceDockProps) {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: theme().scheme.outlineVariant,
        backgroundColor: theme().scheme.surfaceContainerHigh,
      })}
    >
      <Pressable
        accessibilityLabel="返回"
        onPress={() => props.onBack?.()}
        style={() => ({
          width: 34,
          height: 34,
          borderRadius: 999,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.secondaryContainer,
        })}
      >
        <DetailGlyph
          name="back"
          size={17}
          color={() => theme().scheme.onSecondaryContainer}
        />
      </Pressable>

      <Show when={() => !props.hosted}>
        <Pressable
          accessibilityLabel="刷新画师工作台"
          accessibilityState={() => ({ disabled: Boolean(props.loading) })}
          disabled={() => Boolean(props.loading)}
          onPress={() => props.onRefresh?.()}
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 999,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHighest,
            opacity: props.loading ? 0.5 : 1,
          })}
        >
          <DetailGlyph
            name="refresh"
            size={17}
            color={() => theme().scheme.onSurface}
          />
        </Pressable>
      </Show>

      <Show
        when={() =>
          Boolean(props.showFloatingAction && props.onToggleFloating)
        }
      >
        <Pressable
          accessibilityLabel="切换浮动窗口"
          onPress={() => props.onToggleFloating?.()}
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 999,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.surfaceContainerHighest,
          })}
        >
          <DetailGlyph
            name="maximize"
            size={16}
            color={() => theme().scheme.onSurface}
          />
        </Pressable>
      </Show>

      <Pressable
        accessibilityLabel="关闭画师工作台"
        onPress={() => props.onClose?.()}
        style={() => ({
          width: 34,
          height: 34,
          borderRadius: 999,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.errorContainer,
        })}
      >
        <DetailGlyph
          name="close"
          size={17}
          color={() => theme().scheme.onErrorContainer}
        />
      </Pressable>
    </View>
  );
}

export interface PtiloArtistWorkspaceProps {
  readonly artistName?: string;
  readonly artistId?: string;
  readonly activeTab?: ArtistWorkspaceTabId;
  readonly tabs?: readonly ArtistWorkspaceTabId[];
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly selecting?: boolean;
  readonly selectedCount?: number;
  readonly totalCount?: number;
  readonly hosted?: boolean;
  readonly hostedContent?: unknown;
  readonly children?: unknown;
  readonly onSelectTab?: (tab: ArtistWorkspaceTabId) => void;
  readonly onRetry?: () => void;
  readonly onRefresh?: () => void;
  readonly onBack?: () => void;
  readonly onClose?: () => void;
  readonly onToggleFloating?: () => void;
  readonly onSelectAll?: () => void;
  readonly onBatchBookmark?: () => void;
  readonly onBatchKeep?: () => void;
  readonly onBatchDownload?: () => void;
  readonly onExitSelection?: () => void;
}

export function PtiloArtistWorkspace(props: PtiloArtistWorkspaceProps) {
  const theme = useVenireExpressiveTheme();
  const availableTabs = () =>
    props.tabs ??
    (["all", "illustrations", "manga", "novels", "bookmarks", "info"] as const);
  const currentTab = () => props.activeTab ?? availableTabs()[0];

  return (
    <Show
      when={() => Boolean(props.hosted && props.hostedContent)}
      fallback={
        <View style={{ flex: 1, minWidth: 0, position: "relative" }}>
          <ScrollView direction="vertical">
            <View style={{ padding: 12, gap: 10, paddingBottom: 88 }}>
              <Show when={() => Boolean(props.artistName)}>
                <View style={{ gap: 2, minWidth: 0 }}>
                  <Text
                    numberOfLines={1}
                    style={() => ({
                      fontSize: 18,
                      fontWeight: "800",
                      flexShrink: 1,
                      color: theme().scheme.onSurface,
                    })}
                  >
                    {props.artistName ?? ""}
                  </Text>
                  <Show when={() => Boolean(props.artistId)}>
                    <Text
                      numberOfLines={1}
                      style={() => ({
                        fontSize: 12,
                        flexShrink: 1,
                        color: theme().scheme.onSurfaceVariant,
                      })}
                    >
                      {`ID ${props.artistId ?? ""}`}
                    </Text>
                  </Show>
                </View>
              </Show>

              <ScrollView direction="horizontal">
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Each of={availableTabs} key={(t) => t}>
                    {(tab) => {
                      const active = () => currentTab() === tab;
                      const tabLabel = () => TAB_LABELS[tab] ?? "分页";
                      return (
                        <Pressable
                          accessibilityLabel={() => tabLabel()}
                          accessibilityState={() => ({ selected: active() })}
                          onPress={() => props.onSelectTab?.(tab)}
                          style={() => ({
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 999,
                            flexShrink: 0,
                            backgroundColor: active()
                              ? theme().scheme.primaryContainer
                              : theme().scheme.surfaceContainerHigh,
                          })}
                        >
                          <Text
                            numberOfLines={1}
                            style={() => ({
                              fontSize: 12,
                              fontWeight: active() ? "800" : "600",
                              color: active()
                                ? theme().scheme.onPrimaryContainer
                                : theme().scheme.onSurfaceVariant,
                            })}
                          >
                            {tabLabel()}
                          </Text>
                        </Pressable>
                      );
                    }}
                  </Each>
                </View>
              </ScrollView>

              <Show when={() => Boolean(props.selecting)}>
                <PtiloArtistSelectionBar
                  selectedCount={props.selectedCount}
                  totalCount={props.totalCount}
                  onSelectAll={props.onSelectAll}
                  onBatchBookmark={props.onBatchBookmark}
                  onBatchKeep={props.onBatchKeep}
                  onBatchDownload={props.onBatchDownload}
                  onExitSelection={props.onExitSelection}
                />
              </Show>

              <Show
                when={() => !props.loading && !props.failed && Boolean(props.children)}
                fallback={
                  <PtiloArtistWorkspaceStatus
                    loading={props.loading}
                    failed={props.failed}
                    onRetry={props.onRetry ?? props.onRefresh}
                  />
                }
              >
                <View>{props.children as any}</View>
              </Show>
            </View>
          </ScrollView>

          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 18,
              alignItems: "center",
            }}
          >
            <PtiloArtistWorkspaceDock
              loading={props.loading}
              hosted={false}
              showFloatingAction={Boolean(props.onToggleFloating)}
              onBack={props.onBack}
              onRefresh={props.onRefresh}
              onToggleFloating={props.onToggleFloating}
              onClose={props.onClose}
            />
          </View>
        </View>
      }
    >
      <View style={{ flex: 1, minWidth: 0, position: "relative" }}>
        <View style={{ flex: 1 }}>{props.hostedContent as any}</View>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 18,
            alignItems: "center",
          }}
        >
          <PtiloArtistWorkspaceDock
            loading={false}
            hosted={true}
            showFloatingAction={Boolean(props.onToggleFloating)}
            onBack={props.onBack}
            onToggleFloating={props.onToggleFloating}
            onClose={props.onClose}
          />
        </View>
      </View>
    </Show>
  );
}

export function Tree__PtiloArtistWorkspaceState__hostCreatorPage(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} hosted={true} />;
}

export function Tree__PtiloArtistWorkspaceState__buildXUserPage(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} hosted={true} />;
}

export function Tree__PtiloArtistWorkspaceState_build(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__status(
  props: PtiloArtistWorkspaceStatusProps,
) {
  return <PtiloArtistWorkspaceStatus {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__dock(
  props: PtiloArtistWorkspaceDockProps,
) {
  return <PtiloArtistWorkspaceDock {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__selectionBar(
  props: PtiloArtistSelectionBarProps,
) {
  return <PtiloArtistSelectionBar {...props} />;
}

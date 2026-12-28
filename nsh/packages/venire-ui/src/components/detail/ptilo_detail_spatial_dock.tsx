// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_spatial_dock.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloDetailThumbnailDockBarProps {
  readonly title?: string;
  readonly authorName?: string;
  readonly pageCount?: number;
  readonly activePage?: number;
  readonly onSelectPage?: (index: number) => void;
  readonly onRestoreToFull?: () => void;
}

export function PtiloDetailThumbnailDockBar(props: PtiloDetailThumbnailDockBarProps) {
  const theme = useVenireExpressiveTheme();
  const pageCount = Math.max(1, props.pageCount ?? 1);
  const activePage = props.activePage ?? 0;

  if (pageCount > 1) {
    const pages = Array.from({ length: Math.min(pageCount, 12) }, (_, i) => i);
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
          <Each of={pages} key={(page) => `dock_page_${page}`}>
            {(page) => {
              const selected = page === activePage;
              return (
                <Pressable
                  onPress={() => props.onSelectPage?.(page)}
                  style={() => ({
                    width: 32,
                    height: 36,
                    borderRadius: 10,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 11,
                      fontWeight: selected ? "800" : "500",
                      color: selected
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {String(page + 1)}
                  </Text>
                </Pressable>
              );
            }}
          </Each>
        </View>
        <Button variant="tonal" onPress={() => props.onRestoreToFull?.()}>
          展图
        </Button>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => props.onRestoreToFull?.()}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: theme().scheme.surfaceContainer,
      })}
    >
      <View
        style={() => ({
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: theme().scheme.surfaceContainerHigh,
        })}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
          {props.title?.trim() || "未命名作品"}
        </Text>
        <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
          {`${props.authorName?.trim() || "画师主页"} · 点击恢复原图`}
        </Text>
      </View>
      <Chip variant="assist" label="恢复" />
    </Pressable>
  );
}

export interface PtiloDetailUnifiedToolbarProps {
  readonly sidebarPinned?: boolean;
  readonly danmakuEnabled?: boolean;
  readonly onTogglePinned?: () => void;
  readonly onPinToBubble?: () => void;
  readonly onCycleLayout?: () => void;
  readonly onToggleDanmaku?: () => void;
  readonly onClose?: () => void;
  readonly onCustomize?: () => void;
}

export function PtiloDetailUnifiedToolbar(props: PtiloDetailUnifiedToolbarProps) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
      <Show when={() => Boolean(props.onTogglePinned)}>
        <Chip
          variant="filter"
          selected={Boolean(props.sidebarPinned)}
          label={props.sidebarPinned ? "已固定" : "悬浮"}
          onPress={() => props.onTogglePinned?.()}
        />
      </Show>
      <Show when={() => Boolean(props.onPinToBubble)}>
        <Chip variant="assist" label="气泡" onPress={() => props.onPinToBubble?.()} />
      </Show>
      <Show when={() => Boolean(props.onCycleLayout)}>
        <Chip variant="assist" label="布局" onPress={() => props.onCycleLayout?.()} />
      </Show>
      <Show when={() => Boolean(props.onToggleDanmaku)}>
        <Chip
          variant="filter"
          selected={Boolean(props.danmakuEnabled)}
          label="弹幕"
          onPress={() => props.onToggleDanmaku?.()}
        />
      </Show>
      <Show when={() => Boolean(props.onCustomize)}>
        <Chip variant="assist" label="自定义" onPress={() => props.onCustomize?.()} />
      </Show>
      <Show when={() => Boolean(props.onClose)}>
        <Chip variant="assist" label="关闭" onPress={() => props.onClose?.()} />
      </Show>
    </View>
  );
}

export interface PtiloDetailQuickStripRowProps extends PtiloDetailUnifiedToolbarProps {
  readonly showDragHandle?: boolean;
  readonly isSideDrawerOpen?: boolean;
  readonly isExpanded?: boolean;
  readonly onOpenArtist?: () => void;
  readonly onOpenReader?: () => void;
  readonly onToggleExpand?: () => void;
}

export function PtiloDetailQuickStripRow(props: PtiloDetailQuickStripRowProps) {
  const theme = useVenireExpressiveTheme();
  const isExpanded = Boolean(props.isExpanded);
  const isSideOpen = Boolean(props.isSideDrawerOpen);

  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Show when={() => props.showDragHandle !== false}>
        <Pressable
          onPress={() => props.onToggleExpand?.()}
          style={{ alignItems: "center", paddingVertical: 4 }}
        >
          <View
            style={() => ({
              width: isExpanded ? 44 : 36,
              height: 4,
              borderRadius: 999,
              backgroundColor: isExpanded
                ? theme().scheme.primary
                : theme().scheme.outlineVariant,
            })}
          />
        </Pressable>
      </Show>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Pressable
          onPress={() => props.onOpenArtist?.()}
          style={() => ({
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: isSideOpen ? 12 : 18,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: isSideOpen
              ? theme().scheme.primaryContainer
              : theme().scheme.secondaryContainer,
          })}
        >
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: isSideOpen
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSecondaryContainer,
            })}
          >
            {isSideOpen ? "收起侧栏" : "作者·推荐"}
          </Text>
          <DetailGlyph
            name={isSideOpen ? "back" : "chevronRight"}
            size={14}
            color={() =>
              isSideOpen
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSecondaryContainer
            }
          />
        </Pressable>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Button variant="tonal" onPress={() => props.onOpenReader?.()}>
            阅读
          </Button>
          <Show when={() => Boolean(props.onToggleExpand)}>
            <Button variant="text" onPress={() => props.onToggleExpand?.()}>
              {isExpanded ? "收起" : "更多"}
            </Button>
          </Show>
        </View>
      </View>
    </View>
  );
}

export function Tree_PtiloDetailThumbnailDockBar_build(
  props: PtiloDetailThumbnailDockBarProps,
) {
  return <PtiloDetailThumbnailDockBar {...props} />;
}

export function Tree_PtiloDetailUnifiedToolbar_build(
  props: PtiloDetailUnifiedToolbarProps,
) {
  return <PtiloDetailUnifiedToolbar {...props} />;
}

export function Tree_PtiloDetailQuickStripRow_build(
  props: PtiloDetailQuickStripRowProps,
) {
  return <PtiloDetailQuickStripRow {...props} />;
}

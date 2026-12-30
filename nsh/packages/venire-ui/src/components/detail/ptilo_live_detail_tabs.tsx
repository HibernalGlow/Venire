// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_live_detail_tabs.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface LiveDetailTabItem {
  readonly id: string;
  readonly label: string;
}

export interface LiveDetailTabStripProps {
  readonly tabs?: readonly LiveDetailTabItem[];
  readonly activeTabId?: string;
  readonly onSelectTab?: (id: string) => void;
  readonly onCloseTab?: (id: string) => void;
  readonly onCloseAllTabs?: () => void;
}

export interface LiveDetailTabsWrapProps extends LiveDetailTabStripProps {
  readonly mode?: "inline" | "hover" | "off";
  readonly children?: unknown;
}

export function LiveDetailTabStrip(props: LiveDetailTabStripProps) {
  const theme = useVenireExpressiveTheme();
  const tabs = props.tabs ?? [];
  if (tabs.length <= 1) return null;

  return (
    <View
      style={() => ({
        minHeight: 48,
        paddingHorizontal: 8,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: theme().scheme.surfaceContainerLow,
        minWidth: 0,
      })}
    >
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Each of={tabs} key={(tab, idx) => `${tab.id}_${idx}`}>
          {(tab) => {
            const active = tab.id === props.activeTabId;
            return (
              <Pressable
                accessibilityLabel={`切换到标签页：${tab.label}`}
                accessibilityState={{ selected: active }}
                onPress={() => props.onSelectTab?.(tab.id)}
                style={() => ({
                  maxWidth: "100%",
                  minWidth: 0,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  backgroundColor: active
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    flexShrink: 1,
                    fontWeight: active ? "700" : "500",
                    color: active
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurfaceVariant,
                  })}
                >
                  {tab.label}
                </Text>
                <Show when={() => Boolean(props.onCloseTab)}>
                  <Pressable
                    accessibilityLabel={`关闭标签页：${tab.label}`}
                    accessibilityState={{ selected: false }}
                    onPress={() => props.onCloseTab?.(tab.id)}
                    style={{ flexShrink: 0, padding: 2 }}
                  >
                    <DetailGlyph
                      name="close"
                      size={12}
                      color={() =>
                        active
                          ? theme().scheme.onPrimaryContainer
                          : theme().scheme.onSurfaceVariant
                      }
                    />
                  </Pressable>
                </Show>
              </Pressable>
            );
          }}
        </Each>
      </View>

      <Show when={() => Boolean(props.onCloseAllTabs)}>
        <Pressable
          accessibilityLabel={`关闭全部 ${tabs.length} 个标签页`}
          accessibilityState={{ disabled: tabs.length === 0 }}
          onPress={() => props.onCloseAllTabs?.()}
          style={() => ({
            flexShrink: 0,
            paddingHorizontal: 8,
            paddingVertical: 6,
            borderRadius: 999,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: theme().scheme.surfaceContainerHigh,
          })}
        >
          <DetailGlyph name="close" size={14} color={() => theme().scheme.onSurfaceVariant} />
          <Text
            style={() => ({
              fontSize: 11,
              fontWeight: "700",
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {String(tabs.length)}
          </Text>
        </Pressable>
      </Show>
    </View>
  );
}

export function LiveDetailTabsWrapper(props: LiveDetailTabsWrapProps) {
  const mode = props.mode ?? "inline";
  return (
    <View style={{ flex: 1, flexDirection: "column", minWidth: 0 }}>
      <Show when={() => mode === "inline" || mode === "hover"}>
        <LiveDetailTabStrip {...props} />
      </Show>
      <View style={{ flex: 1, minWidth: 0 }}>{props.children}</View>
    </View>
  );
}

export function Tree__LiveDetailTabs__buildTabStrip(props: LiveDetailTabStripProps) {
  return <LiveDetailTabStrip {...props} />;
}

export function Tree__LiveDetailTabs__wrapDetailWithMultiTabs(props: LiveDetailTabsWrapProps) {
  return <LiveDetailTabsWrapper {...props} />;
}

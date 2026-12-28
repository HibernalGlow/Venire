// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_embedded_frame.dart
import { Scroll, Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloEmbeddedTabItem {
  readonly id: string;
  readonly label: string;
  readonly iconLabel?: string;
}

export const DEFAULT_PTILO_EMBEDDED_TABS: readonly PtiloEmbeddedTabItem[] = [
  { id: "recommend", label: "推荐" },
  { id: "discover", label: "发现" },
  { id: "following", label: "关注" },
  { id: "library", label: "收藏" },
  { id: "me", label: "我的" },
];

export interface PtiloEmbeddedTabChipProps {
  readonly tab?: PtiloEmbeddedTabItem;
  readonly selected?: boolean;
  readonly onTap?: () => void;
}

export function Tree__PtiloEmbeddedTabChip_build(props: PtiloEmbeddedTabChipProps = {}) {
  const tab = props.tab ?? DEFAULT_PTILO_EMBEDDED_TABS[0];
  const selected = Boolean(props.selected);
  return (
    <Button
      testID={`embedded-tab-chip-${tab.id}`}
      variant={selected ? "tonal" : "text"}
      size="extraSmall"
      shape="round"
      accessibilityLabel={tab.label}
      label={tab.label}
      onPress={props.onTap}
    />
  );
}

export interface PtiloEmbeddedFrameProps {
  readonly tabs?: readonly PtiloEmbeddedTabItem[];
  readonly activeTabId?: string;
  readonly onTabSelect?: (tabId: string) => void;
  readonly children?: JSX.Element;
}

export function Tree_PtiloEmbeddedFrame_build(props: PtiloEmbeddedFrameProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const tabs = () => props.tabs ?? DEFAULT_PTILO_EMBEDDED_TABS;
  const activeId = () => props.activeTabId ?? tabs()[0]?.id ?? "recommend";

  return (
    <View
      testID="ptilo-embedded-frame"
      style={{ flex: 1, backgroundColor: themeState().colors.surface }}
    >
      <View
        style={{
          height: 48,
          backgroundColor: themeState().colors.surface,
          justifyContent: "center",
        }}
      >
        <Scroll horizontal={true}>
          <View
            class="flex-row items-center"
            style={{ paddingHorizontal: 12, paddingVertical: 6, gap: 6 }}
          >
            {tabs().map((tab) => (
              <Tree__PtiloEmbeddedTabChip_build
                tab={tab}
                selected={tab.id === activeId()}
                onTap={() => props.onTabSelect?.(tab.id)}
              />
            ))}
          </View>
        </Scroll>
      </View>
      <Divider />
      <View style={{ flex: 1, minHeight: 0 }}>
        {props.children ?? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
            <Text style={{ fontSize: 13, color: themeState().colors.onSurfaceVariant }}>
              {`当前标签：${tabs().find((t) => t.id === activeId())?.label ?? activeId()}`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

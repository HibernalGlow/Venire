// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart (R44).
// Preserves legacy `Tree__PtiloFloatingBottomDock_build` export while exposing typed `PtiloFloatingBottomDock`.

import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import {
  AUTO_AWESOME,
  DOWNLOAD,
  EXPLORE,
  FAVORITE,
  LAYERS,
  PERSON,
  SEARCH,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type PtiloDockTabId =
  | "recommend"
  | "discover"
  | "following"
  | "search"
  | "library"
  | "downloads"
  | "me";

export type PtiloDockStyle = "expressiveFloating" | "expressiveDocked";

export interface PtiloDockDestination {
  readonly id: PtiloDockTabId;
  readonly label: string;
  readonly icon: string;
}

const DEFAULT_DESTINATIONS: Readonly<Record<PtiloDockTabId, PtiloDockDestination>> = {
  recommend: { id: "recommend", label: "推荐", icon: EXPLORE },
  discover: { id: "discover", label: "发现", icon: AUTO_AWESOME },
  following: { id: "following", label: "关注", icon: LAYERS },
  search: { id: "search", label: "搜索", icon: SEARCH },
  library: { id: "library", label: "收藏", icon: FAVORITE },
  downloads: { id: "downloads", label: "下载", icon: DOWNLOAD },
  me: { id: "me", label: "我的", icon: PERSON },
};

export interface PtiloFloatingBottomDockProps {
  readonly activeTab?: PtiloDockTabId;
  readonly tabs?: readonly PtiloDockTabId[];
  readonly style?: PtiloDockStyle;
  readonly visible?: boolean;
  readonly showLabels?: boolean;
  readonly onTabSelect?: (tab: PtiloDockTabId) => void;
  readonly onOpenWorkspaceSwitcher?: () => void;
  readonly testID?: string;
}

export function PtiloFloatingBottomDock(props: PtiloFloatingBottomDockProps) {
  const theme = useVenireExpressiveTheme();
  const visible = () => props.visible !== false;
  const isDocked = () => props.style === "expressiveDocked";
  const tabList = () => {
    const ids = props.tabs?.length
      ? props.tabs.slice(0, 5)
      : (["recommend", "discover", "following", "me"] as const);
    return ids.map((id) => DEFAULT_DESTINATIONS[id]);
  };

  if (!visible()) return null;

  return (
    <View
      testID={props.testID ?? "ptilo-floating-bottom-dock"}
      accessibilityLabel="底部主导航栏"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: isDocked() ? 12 : 10,
        paddingVertical: isDocked() ? 8 : 6,
        borderRadius: isDocked() ? 24 : 999,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    >
      {tabList().map((dest) => {
        const selected = (props.activeTab ?? "recommend") === dest.id;
        return (
          <View
            testID={`ptilo-dock-tab-${dest.id}`}
            role="button"
            accessibilityLabel={dest.label}
            onPress={() => props.onTabSelect?.(dest.id)}
            style={{
              flex: isDocked() ? 1 : undefined,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              paddingHorizontal: selected ? 14 : 10,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: selected
                ? theme().colors.secondaryContainer
                : "transparent",
            }}
          >
            <Icon
              source={dest.icon}
              size={20}
              color={selected ? "onSecondaryContainer" : "onSurfaceVariant"}
            />
            {props.showLabels !== false && selected ? (
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "700",
                  color: theme().colors.onSecondaryContainer,
                }}
              >
                {dest.label}
              </Text>
            ) : null}
          </View>
        );
      })}
      {props.onOpenWorkspaceSwitcher ? (
        <View
          testID="ptilo-dock-workspace-orb"
          role="button"
          accessibilityLabel="切换站点工作区"
          onPress={props.onOpenWorkspaceSwitcher}
          style={{
            width: 36,
            height: 36,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
            alignItems: "center",
            justifyContent: "center",
            marginLeft: 2,
          }}
        >
          <Icon source={LAYERS} size={18} color="onPrimaryContainer" />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloFloatingBottomDock_build(
  props: PtiloFloatingBottomDockProps = {},
) {
  return <PtiloFloatingBottomDock {...props} />;
}

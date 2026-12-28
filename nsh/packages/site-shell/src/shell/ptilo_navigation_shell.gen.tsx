// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_navigation_shell.dart (R44).
// Preserves all 7 legacy `Tree_*` exports while exposing typed `PtiloNavigationShell`.

import { Text, View } from "nsh";
import { Divider, Icon } from "nsh-m3";
import {
  AUTO_AWESOME,
  DOWNLOAD,
  EXPLORE,
  FAVORITE,
  LAYERS,
  PERSON,
  SEARCH,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import type { JSX } from "nsh/jsx-runtime";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloFloatingBottomDock,
  type PtiloDockTabId,
} from "./ptilo_floating_bottom_dock.gen";
import { PtiloSiteLogoMark } from "./ptilo_site_logo.gen";

export type PtiloNavItemId =
  | PtiloDockTabId
  | "settings";

export interface PtiloNavItemSpec {
  readonly id: PtiloNavItemId;
  readonly label: string;
  readonly icon: string;
}

const DEFAULT_SIDEBAR_ITEMS: readonly PtiloNavItemSpec[] = [
  { id: "recommend", label: "推荐", icon: EXPLORE },
  { id: "discover", label: "发现", icon: AUTO_AWESOME },
  { id: "following", label: "关注", icon: LAYERS },
  { id: "search", label: "搜索", icon: SEARCH },
  { id: "library", label: "收藏库", icon: FAVORITE },
  { id: "downloads", label: "下载", icon: DOWNLOAD },
  { id: "me", label: "我的", icon: PERSON },
  { id: "settings", label: "设置", icon: SETTINGS },
];

export interface PtiloSidebarBrandProps {
  readonly siteKey?: string;
  readonly title?: string;
  readonly subtitle?: string;
  readonly compact?: boolean;
  readonly onPress?: () => void;
}

export function PtiloSidebarBrand(props: PtiloSidebarBrandProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID="ptilo-sidebar-brand"
      role={props.onPress ? "button" : undefined}
      accessibilityLabel={props.title ?? "Ptilo"}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
      }}
    >
      <PtiloSiteLogoMark siteKey={props.siteKey ?? "pixiv"} size={28} />
      {!props.compact ? (
        <View style={{ minWidth: 0, flexShrink: 1 }}>
          <Text
            style={{
              fontSize: 15,
              lineHeight: 20,
              fontWeight: "800",
              color: theme().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {props.title ?? "Ptilo"}
          </Text>
          {props.subtitle ? (
            <Text
              style={{
                fontSize: 11,
                lineHeight: 14,
                color: theme().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloNavigationShellProps {
  readonly activeTab?: PtiloNavItemId;
  readonly items?: readonly PtiloNavItemSpec[];
  readonly wideLayout?: boolean;
  readonly compactSidebar?: boolean;
  readonly siteKey?: string;
  readonly brandTitle?: string;
  readonly showMobileDock?: boolean;
  readonly onSelectTab?: (tab: PtiloNavItemId) => void;
  readonly onOpenWorkspaceSwitcher?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function PtiloSharedSidebar(props: PtiloNavigationShellProps) {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? DEFAULT_SIDEBAR_ITEMS;
  const compact = () => props.compactSidebar === true;

  return (
    <View
      testID="ptilo-shared-sidebar"
      style={{
        width: compact() ? 68 : 220,
        paddingVertical: 10,
        paddingHorizontal: 8,
        gap: 6,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderRightWidth: 1,
        borderRightColor: theme().colors.outlineVariant,
      }}
    >
      <PtiloSidebarBrand
        siteKey={props.siteKey}
        title={props.brandTitle}
        compact={compact()}
        onPress={props.onOpenWorkspaceSwitcher}
      />
      <Divider orientation="horizontal" color="outlineVariant" />
      <View style={{ flex: 1, gap: 4 }}>
        {items().map((item) => {
          const active = (props.activeTab ?? "recommend") === item.id;
          return (
            <View
              testID={`ptilo-sidebar-item-${item.id}`}
              role="button"
              accessibilityLabel={item.label}
              onPress={() => props.onSelectTab?.(item.id)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: compact() ? "center" : "flex-start",
                gap: 10,
                paddingHorizontal: compact() ? 8 : 12,
                paddingVertical: 9,
                borderRadius: 999,
                backgroundColor: active
                  ? theme().colors.secondaryContainer
                  : "transparent",
              }}
            >
              <Icon
                source={item.icon}
                size={20}
                color={active ? "onSecondaryContainer" : "onSurfaceVariant"}
              />
              {!compact() ? (
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: active ? "700" : "500",
                    color: active
                      ? theme().colors.onSecondaryContainer
                      : theme().colors.onSurfaceVariant,
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.label}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function PtiloPhoneBottomDockScaffold(props: PtiloNavigationShellProps) {
  const theme = useVenireExpressiveTheme();
  const dockTab = (): PtiloDockTabId =>
    props.activeTab && props.activeTab !== "settings" ? props.activeTab : "recommend";

  return (
    <View
      testID="ptilo-phone-bottom-dock-scaffold"
      style={{
        flex: 1,
        flexDirection: "column",
        backgroundColor: theme().colors.surface,
        position: "relative",
      }}
    >
      <View style={{ flex: 1, minHeight: 0 }}>{props.children ?? null}</View>
      {props.showMobileDock !== false ? (
        <View
          style={{
            paddingHorizontal: 12,
            paddingBottom: 12,
            paddingTop: 6,
            alignItems: "center",
          }}
        >
          <PtiloFloatingBottomDock
            activeTab={dockTab()}
            onTabSelect={(tab) => props.onSelectTab?.(tab)}
            onOpenWorkspaceSwitcher={props.onOpenWorkspaceSwitcher}
          />
        </View>
      ) : null}
    </View>
  );
}

export function PtiloNavigationShell(props: PtiloNavigationShellProps) {
  const theme = useVenireExpressiveTheme();
  if (props.wideLayout) {
    return (
      <View
        testID={props.testID ?? "ptilo-navigation-shell-desktop"}
        style={{
          flex: 1,
          flexDirection: "row",
          backgroundColor: theme().colors.surface,
        }}
      >
        <PtiloSharedSidebar {...props} />
        <View style={{ flex: 1, minWidth: 0 }}>{props.children ?? null}</View>
      </View>
    );
  }
  return <PtiloPhoneBottomDockScaffold {...props} />;
}

export function Tree_PtiloNavigationShell_build_buildNavigation(props: PtiloNavigationShellProps = {}) {
  return <PtiloNavigationShell {...props} />;
}

export function Tree_PtiloNavigationShell_build(props: PtiloNavigationShellProps = {}) {
  return <PtiloNavigationShell {...props} />;
}

export function Tree_PtiloNavigationShell__buildNavigation(props: PtiloNavigationShellProps = {}) {
  return <PtiloNavigationShell {...props} />;
}

export function Tree_PtiloNavigationShell__buildSharedSidebar(props: PtiloNavigationShellProps = {}) {
  return <PtiloSharedSidebar {...props} />;
}

export function Tree__PtiloSidebarBrand_build(props: PtiloSidebarBrandProps = {}) {
  return <PtiloSidebarBrand {...props} />;
}

export function Tree__PtiloSidebarMaterialListenerState_build(props: PtiloNavigationShellProps = {}) {
  return <PtiloNavigationShell {...props} />;
}

export function Tree__PhoneBottomDockScaffoldState_build(props: PtiloNavigationShellProps = {}) {
  return <PtiloPhoneBottomDockScaffold {...props} />;
}

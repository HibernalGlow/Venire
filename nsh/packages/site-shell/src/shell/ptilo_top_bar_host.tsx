// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart (R44).
// Preserves legacy `Tree_*` exports while exposing typed `PtiloTopBarPageHost`
// fully wired to `PtiloTopBarZoneConfig` (tabDisplayMode, mergeHeaderRows, showSearchBox,
// topBarActions, pageActions, onOpenCustomize).

import { Text, View } from "nsh";
import { Divider } from "nsh-m3";
import type { JSX } from "nsh/jsx-runtime";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { PtiloPageBadge } from "./ptilo_page_badge";
import {
  PtiloAdaptiveSegmentedTabs,
  PtiloCustomizableActionGroup,
  PtiloInlineSearchPill,
  type PtiloTopBarActionSpec,
  type PtiloTopBarTabOption,
} from "./ptilo_top_bar";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  type PtiloTopBarZoneConfig,
} from "./ptilo_top_bar_config";

export interface PtiloTopBarPageHostProps {
  readonly pageId?: string;
  readonly title?: string;
  readonly config?: PtiloTopBarZoneConfig;
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedTab?: string;
  readonly onSelectTab?: (value: string) => void;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly pageActions?: readonly PtiloTopBarActionSpec[];
  readonly headerTrailing?: JSX.Element;
  readonly searchHint?: string;
  readonly onOpenSearch?: () => void;
  readonly onOpenCustomize?: () => void;
  readonly showDivider?: boolean;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function PtiloTopBarPageHost(props: PtiloTopBarPageHostProps) {
  const theme = useVenireExpressiveTheme();
  const pageId = () => props.pageId ?? "recommend";
  const cfg = () => props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG;
  const merged = () => cfg().mergeHeaderRows !== false;

  return (
    <View
      testID={props.testID ?? `ptilo-top-bar-host-${pageId()}`}
      style={{
        flex: 1,
        flexDirection: "column",
        backgroundColor: theme().colors.surface,
      }}
    >
      <View
        onLongPress={props.onOpenCustomize}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 8,
          flexDirection: "column",
          gap: 8,
          backgroundColor: theme().colors.surfaceContainerLow,
        }}
      >
        <View
          style={{
            minHeight: 38,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            <PtiloPageBadge pageId={pageId()} size={26} />
            <Text
              style={{
                fontSize: 17,
                lineHeight: 22,
                fontWeight: "800",
                color: theme().colors.onSurface,
                textOverflow: "ellipsis",
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {props.title ?? "页面"}
            </Text>
            {merged() && props.tabs?.length ? (
              <PtiloAdaptiveSegmentedTabs
                tabs={props.tabs}
                selectedValue={props.selectedTab}
                onSelect={props.onSelectTab}
                mode={cfg().tabDisplayMode}
              />
            ) : null}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              flexShrink: 0,
            }}
          >
            {cfg().showSearchBox ? (
              <PtiloInlineSearchPill
                placeholder={props.searchHint}
                onPress={props.onOpenSearch}
              />
            ) : null}
            {props.headerTrailing ?? null}
            <PtiloCustomizableActionGroup
              actions={props.actions}
              rules={props.config?.topBarActions}
              onOpenCustomize={props.onOpenCustomize}
            />
          </View>
        </View>

        {!merged() && (props.tabs?.length || props.pageActions?.length) ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            {props.tabs?.length ? (
              <PtiloAdaptiveSegmentedTabs
                tabs={props.tabs}
                selectedValue={props.selectedTab}
                onSelect={props.onSelectTab}
                mode={cfg().tabDisplayMode}
              />
            ) : <View />}
            {props.pageActions?.length ? (
              <PtiloCustomizableActionGroup
                actions={props.pageActions}
                rules={props.config?.pageActions}
                onOpenCustomize={props.onOpenCustomize}
              />
            ) : null}
          </View>
        ) : null}
      </View>
      {props.showDivider !== false ? (
        <Divider orientation="horizontal" color="outlineVariant" />
      ) : null}
      <View style={{ flex: 1, minHeight: 0 }}>{props.children ?? null}</View>
    </View>
  );
}

export function Tree_PtiloTopBarPageHost_build(props: PtiloTopBarPageHostProps = {}) {
  return <PtiloTopBarPageHost {...props} />;
}

export function Tree_PtiloTopBarPageHost__buildHost(props: PtiloTopBarPageHostProps = {}) {
  return <PtiloTopBarPageHost {...props} />;
}

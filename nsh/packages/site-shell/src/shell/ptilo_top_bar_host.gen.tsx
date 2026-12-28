// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart (R44).
// Preserves legacy `Tree_*` exports while exposing typed `PtiloTopBarPageHost`.

import { Text, View } from "nsh";
import { Divider } from "nsh-m3";
import type { JSX } from "nsh/jsx-runtime";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { PtiloPageBadge } from "./ptilo_page_badge.gen";
import {
  PtiloAdaptiveSegmentedTabs,
  PtiloCustomizableActionGroup,
  type PtiloTopBarActionSpec,
  type PtiloTopBarTabOption,
} from "./ptilo_top_bar.gen";

export interface PtiloTopBarPageHostProps {
  readonly pageId?: string;
  readonly title?: string;
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedTab?: string;
  readonly onSelectTab?: (value: string) => void;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly headerTrailing?: JSX.Element;
  readonly showDivider?: boolean;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function PtiloTopBarPageHost(props: PtiloTopBarPageHostProps) {
  const theme = useVenireExpressiveTheme();
  const pageId = () => props.pageId ?? "recommend";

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
        style={{
          minHeight: 54,
          paddingHorizontal: 14,
          paddingVertical: 8,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          backgroundColor: theme().colors.surfaceContainerLow,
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
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            flexShrink: 0,
          }}
        >
          {props.tabs?.length ? (
            <PtiloAdaptiveSegmentedTabs
              tabs={props.tabs}
              selectedValue={props.selectedTab}
              onSelect={props.onSelectTab}
            />
          ) : null}
          {props.headerTrailing ?? null}
          <PtiloCustomizableActionGroup actions={props.actions} />
        </View>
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

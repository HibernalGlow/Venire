// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart (R44).
// Preserves all legacy `Tree_*` exports while exposing typed Ptilo top bar primitives.

import { signal, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem, Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  SEARCH,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { PtiloPageBadge } from "./ptilo_page_badge.gen";
import { PTILO_TOP_BAR_ACTION_IDS } from "./ptilo_top_bar_config";

export interface PtiloTopBarActionSpec {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly onPress?: () => void;
  readonly active?: boolean;
  readonly testID?: string;
}

export interface PtiloTopBarTabOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string;
}

export function buildPtiloCustomizeActionSpec(
  onPress?: () => void,
): PtiloTopBarActionSpec {
  return {
    id: PTILO_TOP_BAR_ACTION_IDS.customize,
    label: "自定义顶栏",
    icon: TUNE,
    onPress,
    testID: "ptilo-topbar-action-customize",
  };
}

export function buildPtiloDefaultTopBarSpecs(options: {
  readonly onSearch?: () => void;
  readonly onSettings?: () => void;
  readonly onCustomize?: () => void;
} = {}): readonly PtiloTopBarActionSpec[] {
  return [
    {
      id: PTILO_TOP_BAR_ACTION_IDS.search,
      label: "搜索",
      icon: SEARCH,
      onPress: options.onSearch,
      testID: "ptilo-topbar-action-search",
    },
    buildPtiloCustomizeActionSpec(options.onCustomize),
    {
      id: "settings",
      label: "设置",
      icon: SETTINGS,
      onPress: options.onSettings,
      testID: "ptilo-topbar-action-settings",
    },
  ];
}

export interface PtiloAdaptiveSegmentedTabsProps {
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedValue?: string;
  readonly onSelect?: (value: string) => void;
  readonly testID?: string;
}

export function PtiloAdaptiveSegmentedTabs(props: PtiloAdaptiveSegmentedTabsProps) {
  const tabs = () => props.tabs ?? [];
  if (tabs().length === 0) return null;
  return (
    <View testID={props.testID ?? "ptilo-adaptive-segmented-tabs"} style={{ flexShrink: 1 }}>
      <ButtonGroup variant="connected" size="small">
        {tabs().map((tab) => (
          <ButtonGroupItem
            label={tab.label}
            selected={(props.selectedValue ?? tabs()[0]?.value) === tab.value}
            onPress={() => props.onSelect?.(tab.value)}
          />
        ))}
      </ButtonGroup>
    </View>
  );
}

export interface PtiloCustomizableActionGroupProps {
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly testID?: string;
}

export function PtiloCustomizableActionGroup(props: PtiloCustomizableActionGroupProps) {
  const actions = () => props.actions ?? buildPtiloDefaultTopBarSpecs();
  return (
    <View
      testID={props.testID ?? "ptilo-customizable-action-group"}
      style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}
    >
      {actions().map((spec) => (
        <IconButton
          testID={spec.testID ?? `ptilo-topbar-action-${spec.id}`}
          accessibilityLabel={spec.label}
          variant={spec.active ? "filled" : "text"}
          size="small"
          onPress={spec.onPress}
        >
          <Icon
            source={spec.icon}
            size={18}
            color={spec.active ? "onPrimary" : "onSurfaceVariant"}
          />
        </IconButton>
      ))}
    </View>
  );
}

export interface PtiloInlineSearchPillProps {
  readonly placeholder?: string;
  readonly expanded?: boolean;
  readonly query?: string;
  readonly onToggle?: (expanded: boolean) => void;
  readonly onClear?: () => void;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function PtiloInlineSearchPill(props: PtiloInlineSearchPillProps) {
  const theme = useVenireExpressiveTheme();
  const localExpanded = signal(false);
  const expanded = () => props.expanded ?? localExpanded();

  return (
    <View
      testID={props.testID ?? "ptilo-inline-search-pill"}
      role="button"
      accessibilityLabel={props.placeholder ?? "搜索作品、标签或画师"}
      onPress={() => {
        if (props.onPress) props.onPress();
        else {
          const next = !expanded();
          localExpanded.set(next);
          props.onToggle?.(next);
        }
      }}
      style={{
        height: 34,
        paddingHorizontal: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: expanded() ? theme().colors.primary : theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minWidth: expanded() ? 160 : 34,
      }}
    >
      <Icon source={SEARCH} size={16} color="onSurfaceVariant" />
      <Text
        style={{
          fontSize: 12,
          lineHeight: 16,
          color: props.query ? theme().colors.onSurface : theme().colors.onSurfaceVariant,
          textOverflow: "ellipsis",
          flexShrink: 1,
        }}
      >
        {props.query || props.placeholder || "搜索"}
      </Text>
      {props.query && props.onClear ? (
        <IconButton
          accessibilityLabel="清空搜索"
          variant="text"
          size="small"
          onPress={props.onClear}
        >
          <Icon source={CLOSE} size={14} color="onSurfaceVariant" />
        </IconButton>
      ) : null}
    </View>
  );
}

export interface PtiloMobileBrandTopBarProps {
  readonly pageId?: string;
  readonly title?: string;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly onTitlePress?: () => void;
  readonly testID?: string;
}

export function PtiloMobileBrandTopBar(props: PtiloMobileBrandTopBarProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID ?? "ptilo-mobile-brand-top-bar"}
      style={{
        height: 52,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        backgroundColor: theme().colors.surfaceContainerLow,
      }}
    >
      <View
        role={props.onTitlePress ? "button" : undefined}
        onPress={props.onTitlePress}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, minWidth: 0 }}
      >
        <PtiloPageBadge pageId={props.pageId ?? "recommend"} size={24} />
        <Text
          style={{
            fontSize: 16,
            lineHeight: 22,
            fontWeight: "800",
            color: theme().colors.onSurface,
            textOverflow: "ellipsis",
            flexShrink: 1,
          }}
        >
          {props.title ?? "Ptilo"}
        </Text>
      </View>
      <PtiloCustomizableActionGroup actions={props.actions} />
    </View>
  );
}

export interface PtiloUnifiedControlRowProps {
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedTab?: string;
  readonly onSelectTab?: (value: string) => void;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly testID?: string;
}

export function PtiloUnifiedControlRow(props: PtiloUnifiedControlRowProps) {
  return (
    <View
      testID={props.testID ?? "ptilo-unified-control-row"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
      }}
    >
      <PtiloAdaptiveSegmentedTabs
        tabs={props.tabs}
        selectedValue={props.selectedTab}
        onSelect={props.onSelectTab}
      />
      <PtiloCustomizableActionGroup actions={props.actions} />
    </View>
  );
}

export function Tree_buildPtiloCustomizeActionSpec(props: { readonly onPress?: () => void } = {}) {
  return buildPtiloCustomizeActionSpec(props.onPress);
}

export function Tree_buildPtiloDefaultTopBarSpecs(
  props: {
    readonly onSearch?: () => void;
    readonly onSettings?: () => void;
    readonly onCustomize?: () => void;
  } = {},
) {
  return buildPtiloDefaultTopBarSpecs(props);
}

export function Tree_PtiloAdaptiveSegmentedTabs_build(props: PtiloAdaptiveSegmentedTabsProps = {}) {
  return <PtiloAdaptiveSegmentedTabs {...props} />;
}

export function Tree_PtiloCustomizableActionGroup_build(props: PtiloCustomizableActionGroupProps = {}) {
  return <PtiloCustomizableActionGroup {...props} />;
}

export function Tree__PtiloInlineSearchPillState_build(props: PtiloInlineSearchPillProps = {}) {
  return <PtiloInlineSearchPill {...props} />;
}

export function Tree_PtiloMobileBrandTopBar_build(props: PtiloMobileBrandTopBarProps = {}) {
  return <PtiloMobileBrandTopBar {...props} />;
}

export function Tree_PtiloUnifiedControlRow_build(props: PtiloUnifiedControlRowProps = {}) {
  return <PtiloUnifiedControlRow {...props} />;
}

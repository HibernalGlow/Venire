// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_top_bar.dart (R44).
// Preserves all legacy `Tree_*` exports while exposing typed Ptilo top bar primitives
// with full `PtiloTopBarZoneConfig` + `ButtonGroup variant="connected"` adaptation.

import { signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  IconButton,
  Menu,
  MenuItem,
} from "nsh-m3";
import {
  CLOSE,
  MORE_VERT,
  SEARCH,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../../venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { PtiloPageBadge } from "./ptilo_page_badge";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  normalizeTopBarRules,
  PTILO_TOP_BAR_ACTION_IDS,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
} from "./ptilo_top_bar_config";

export interface PtiloTopBarActionSpec {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly onPress?: () => void;
  readonly active?: boolean;
  readonly defaultPlacement?: PtiloHeaderItemPlacement;
  readonly isSlotPlaceholder?: boolean;
  readonly testID?: string;
}

export interface PtiloTopBarTabOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string;
}

export function buildPtiloCustomizeActionSpec(
  onPress?: () => void,
  defaultPlacement: PtiloHeaderItemPlacement = "overflow",
): PtiloTopBarActionSpec {
  return {
    id: PTILO_TOP_BAR_ACTION_IDS.customize,
    label: "自定义顶部功能区",
    icon: TUNE,
    onPress,
    defaultPlacement,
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
      defaultPlacement: "hidden",
      testID: "ptilo-topbar-action-search",
    },
    buildPtiloCustomizeActionSpec(options.onCustomize, "overflow"),
    {
      id: "settings",
      label: "设置",
      icon: SETTINGS,
      onPress: options.onSettings,
      defaultPlacement: "visible",
      testID: "ptilo-topbar-action-settings",
    },
  ];
}

export interface PtiloAdaptiveSegmentedTabsProps {
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedValue?: string;
  readonly onSelect?: (value: string) => void;
  readonly mode?: PtiloTopBarTabMode;
  readonly size?: "extraSmall" | "small" | "medium" | number;
  readonly spacing?: number;
  readonly testID?: string;
}

export function PtiloAdaptiveSegmentedTabs(props: PtiloAdaptiveSegmentedTabsProps) {
  const tabs = () => props.tabs ?? [];
  if (tabs().length === 0) return null;
  const mode = () => props.mode ?? "expanded";
  const selectedVal = () => props.selectedValue ?? tabs()[0]?.value;

  return (
    <View testID={props.testID ?? "ptilo-adaptive-segmented-tabs"} style={{ flexShrink: 1 }}>
      <VenireSuperellipseConnectedGroup
        perItemContours
        spacing={props.spacing ?? 2}
      >
        {tabs().map((tab, idx) => {
          const isSelected = selectedVal() === tab.value;
          const showLabel =
            mode() === "expanded" ||
            (mode() === "selectedOnly" && isSelected) ||
            !tab.icon;
          const h = (props.size ?? "small") === "extraSmall" ? 32 : 40;
          return (
            <VenireSuperellipseConnectedItem
              index={idx}
              count={tabs().length}
              size={h}
              outerRadius={h * 0.5}
              label={showLabel ? tab.label : ""}
              accessibilityLabel={isSelected ? `${tab.label}，已选中` : tab.label}
              leadingIcon={tab.icon ? <Icon source={tab.icon} size={16} /> : undefined}
              selected={isSelected}
              onPress={() => props.onSelect?.(tab.value)}
            />
          );
        })}
      </VenireSuperellipseConnectedGroup>
    </View>
  );
}

interface ResolvedTopBarEntry {
  readonly spec: PtiloTopBarActionSpec;
  readonly shaped: boolean;
}

interface TopBarShapeRun {
  readonly connected: boolean;
  readonly entries: readonly ResolvedTopBarEntry[];
}

function partitionTopBarActionRuns(entries: readonly ResolvedTopBarEntry[]): TopBarShapeRun[] {
  const runs: TopBarShapeRun[] = [];
  let buf: ResolvedTopBarEntry[] = [];
  const flush = () => {
    if (buf.length === 0) return;
    runs.push({ connected: buf.length >= 2, entries: buf });
    buf = [];
  };
  for (const entry of entries) {
    if (entry.shaped) {
      buf.push(entry);
    } else {
      flush();
      runs.push({ connected: false, entries: [entry] });
    }
  }
  flush();
  return runs;
}

export interface PtiloCustomizableActionGroupProps {
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly rules?: readonly PtiloHeaderItemRule[];
  readonly onOpenCustomize?: () => void;
  readonly showCustomizeInOverflow?: boolean;
  readonly size?: "extraSmall" | "small" | "medium" | number;
  readonly spacing?: number;
  readonly testID?: string;
}

export function PtiloCustomizableActionGroup(props: PtiloCustomizableActionGroupProps) {
  const overflowOpen = signal(false);
  const rawActions = () => props.actions ?? buildPtiloDefaultTopBarSpecs();
  const effectiveSpecs = () => {
    const base = rawActions();
    if (
      props.showCustomizeInOverflow !== false &&
      props.onOpenCustomize &&
      !base.some((s) => s.id === PTILO_TOP_BAR_ACTION_IDS.customize)
    ) {
      return [...base, buildPtiloCustomizeActionSpec(props.onOpenCustomize, "overflow")];
    }
    return base;
  };

  const resolved = () => {
    const specs = effectiveSpecs();
    const byId = new Map(specs.map((s) => [s.id, s]));
    const visible: ResolvedTopBarEntry[] = [];
    const overflow: ResolvedTopBarEntry[] = [];
    const rules = props.rules;

    if (!rules || rules.length === 0) {
      for (const spec of specs) {
        if (spec.isSlotPlaceholder) continue;
        const p = spec.defaultPlacement ?? "visible";
        if (p === "visible") visible.push({ spec, shaped: true });
        else if (p === "overflow") overflow.push({ spec, shaped: false });
      }
      return { visible, overflow };
    }

    const normalized = normalizeTopBarRules(
      rules,
      specs.map((s) => ({
        id: s.id,
        defaultPlacement: s.defaultPlacement ?? "visible",
        isSlotPlaceholder: s.isSlotPlaceholder,
      })),
    );
    for (const rule of normalized) {
      const spec = byId.get(rule.id);
      if (!spec || spec.isSlotPlaceholder) continue;
      if (rule.placement === "hidden") continue;
      if (rule.placement === "overflow") {
        overflow.push({ spec, shaped: Boolean(rule.shaped) });
      } else {
        visible.push({ spec, shaped: Boolean(rule.shaped) });
      }
    }
    return { visible, overflow };
  };

  const btnSize = () => props.size ?? "small";
  const renderAction = (entry: ResolvedTopBarEntry) => {
    const spec = entry.spec;
    return (
      <IconButton
        testID={spec.testID ?? `ptilo-topbar-action-${spec.id}`}
        accessibilityLabel={spec.active ? `${spec.label}，已选中` : spec.label}
        variant={spec.active ? "filled" : "tonal"}
        size={btnSize()}
        shape="round"
        selected={spec.active === true}
        onPress={spec.onPress}
      >
        <Icon
          source={spec.icon}
          size={18}
          color={spec.active ? "onPrimary" : "onSurfaceVariant"}
        />
      </IconButton>
    );
  };
  const renderConnectedAction = (
    entry: ResolvedTopBarEntry,
    index: number,
    count: number,
  ) => {
    const spec = entry.spec;
    const h = btnSize();
    return (
      <VenireSuperellipseConnectedItem
        index={index}
        count={count}
        size={h}
        outerRadius={h * 0.5}
        testID={spec.testID ?? `ptilo-topbar-action-${spec.id}`}
        label=""
        accessibilityLabel={spec.active ? `${spec.label}，已选中` : spec.label}
        leadingIcon={
          <Icon
            source={spec.icon}
            size={18}
            color={spec.active ? "onPrimary" : "onSurfaceVariant"}
          />
        }
        selected={spec.active === true}
        style={{ width: h, paddingHorizontal: 0 }}
        onPress={spec.onPress}
      />
    );
  };

  return (
    <View
      testID={props.testID ?? "ptilo-customizable-action-group"}
      style={{ flexDirection: "row", alignItems: "center", gap: props.spacing ?? 2, flexShrink: 0 }}
    >
      {partitionTopBarActionRuns(resolved().visible).map((run) =>
        run.connected ? (
          <VenireSuperellipseConnectedGroup perItemContours spacing={props.spacing ?? 2}>
            {run.entries.map((entry, idx) =>
              renderConnectedAction(entry, idx, run.entries.length),
            )}
          </VenireSuperellipseConnectedGroup>
        ) : (
          renderAction(run.entries[0])
        ),
      )}
      {resolved().overflow.length > 0 ? (
        <Menu
          open={overflowOpen()}
          presentation="popover"
          placement="bottom"
          align="end"
          onOpenChange={(e) => overflowOpen.set(e.open)}
          trigger={
            <IconButton
              testID="ptilo-topbar-overflow-trigger"
              accessibilityLabel={`更多操作 (${resolved().overflow.length})`}
              variant={overflowOpen() ? "filled" : "tonal"}
              size={btnSize()}
              shape="round"
              selected={overflowOpen()}
            >
              <Icon
                source={MORE_VERT}
                size={18}
                color={overflowOpen() ? "onPrimary" : "onSurfaceVariant"}
              />
            </IconButton>
          }
        >
          {resolved().overflow.map((entry) => (
            <MenuItem
              label={entry.spec.label}
              leadingIcon={<Icon source={entry.spec.icon} size={16} color="onSurfaceVariant" />}
              onSelect={() => {
                overflowOpen.set(false);
                entry.spec.onPress?.();
              }}
            />
          ))}
        </Menu>
      ) : null}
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
  readonly config?: PtiloTopBarZoneConfig;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly onTitlePress?: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenCustomize?: () => void;
  readonly showCustomizeInOverflow?: boolean;
  readonly testID?: string;
}

export function PtiloMobileBrandTopBar(props: PtiloMobileBrandTopBarProps) {
  const theme = useVenireExpressiveTheme();
  const cfg = () => props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG;
  return (
    <View
      testID={props.testID ?? "ptilo-mobile-brand-top-bar"}
      onLongPress={props.onOpenCustomize}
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
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 }}>
        {cfg().showSearchBox ? (
          <PtiloInlineSearchPill onPress={props.onOpenSearch} />
        ) : null}
        <PtiloCustomizableActionGroup
          actions={props.actions}
          rules={props.config?.topBarActions}
          onOpenCustomize={props.onOpenCustomize}
          showCustomizeInOverflow={props.showCustomizeInOverflow}
          size="extraSmall"
        />
      </View>
    </View>
  );
}

export interface PtiloUnifiedControlRowProps {
  readonly config?: PtiloTopBarZoneConfig;
  readonly tabs?: readonly PtiloTopBarTabOption[];
  readonly selectedTab?: string;
  readonly onSelectTab?: (value: string) => void;
  readonly actions?: readonly PtiloTopBarActionSpec[];
  readonly onOpenCustomize?: () => void;
  readonly testID?: string;
}

export function PtiloUnifiedControlRow(props: PtiloUnifiedControlRowProps) {
  const cfg = () => props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG;
  const merged = () => cfg().mergeHeaderRows !== false;
  return (
    <View
      testID={props.testID ?? "ptilo-unified-control-row"}
      style={{
        flexDirection: merged() ? "row" : "column",
        alignItems: merged() ? "center" : "stretch",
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
        mode={cfg().tabDisplayMode}
      />
      <PtiloCustomizableActionGroup
        actions={props.actions}
        rules={props.config?.pageActions}
        onOpenCustomize={props.onOpenCustomize}
      />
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

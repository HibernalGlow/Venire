/**
 * Shared live-page adapter connecting workbench page headers to
 * `freyaSharedStore.resolveTopBarConfigForPage(pageId)` (`PtiloTopBarZoneConfig`):
 * - `tabDisplayMode`: `expanded` | `compact` | `selectedOnly`
 * - `mergeHeaderRows`: single-row vs split two-row layout
 * - `showSearchBox`: optional inline search entry pill
 * - `topBarActions` / `pageActions`: per-item `placement` (`visible` | `overflow` | `hidden`),
 *   ordering, and per-item `shaped` (`ButtonGroup variant="connected"` for contiguous runs >= 2
 *   vs standalone round `IconButton`s), plus `Menu` overflow with tr("rossi.customize_bar").
 */

import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { signal, View } from "nsh";
import {
  Chip,
  Icon,
  IconButton,
  Menu,
  MenuItem,
} from "nsh-m3";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { MORE_VERT, SEARCH, TUNE } from "nsh-m3/icons/rounded";
import type { JSX } from "nsh/jsx-runtime";
import {
  normalizeTopBarRules,
  PTILO_TOP_BAR_ACTION_IDS,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
} from "../../packages/site-shell/src/shell/ptilo_top_bar_config";

export function resolveTabLabelForTopBarMode(
  label: string,
  selected: boolean,
  mode: PtiloTopBarTabMode | undefined,
  hasIcon = true,
): string {
  if (!hasIcon) return label;
  if (mode === "compact") return "";
  if (mode === "selectedOnly") return selected ? label : "";
  return label;
}

export interface TopBarConfiguredActionSpec {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly selected?: boolean;
  readonly loading?: boolean;
  readonly badgeCount?: number;
  readonly defaultPlacement?: PtiloHeaderItemPlacement;
  readonly testID?: string;
  readonly renderSlot?: () => JSX.Element;
  readonly renderIcon: (selected: boolean) => JSX.Element;
  readonly onPress?: () => void;
  readonly onLongPress?: () => void;
}

interface ResolvedConfiguredAction {
  readonly spec: TopBarConfiguredActionSpec;
  readonly shaped: boolean;
}

function partitionConfiguredActionRuns(
  entries: readonly ResolvedConfiguredAction[],
  respectShape: boolean,
): { readonly connected: boolean; readonly entries: readonly ResolvedConfiguredAction[] }[] {
  const runs: { readonly connected: boolean; readonly entries: readonly ResolvedConfiguredAction[] }[] = [];
  let buf: ResolvedConfiguredAction[] = [];
  const flush = () => {
    if (buf.length === 0) return;
    runs.push({ connected: buf.length >= 2, entries: buf });
    buf = [];
  };
  for (const entry of entries) {
    if (!entry.spec.renderSlot && (!respectShape || entry.shaped)) {
      buf.push(entry);
    } else {
      flush();
      runs.push({ connected: false, entries: [entry] });
    }
  }
  flush();
  return runs;
}

export function TopBarConfiguredActions(props: {
  readonly zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  readonly respectShape?: boolean;
  readonly ruleSource?: "topBarActions" | "pageActions";
  readonly actions: readonly TopBarConfiguredActionSpec[];
  readonly size: () => number;
  readonly spacing?: number;
  readonly onOpenCustomize?: () => void;
  readonly showCustomizeInOverflow?: boolean;
  readonly testID?: string;
}) {
  const overflowOpen = signal(false);

  const effectiveSpecs = (): readonly TopBarConfiguredActionSpec[] => {
    const base = props.actions;
    if (
      props.showCustomizeInOverflow !== false &&
      props.onOpenCustomize &&
      !base.some((a) => a.id === PTILO_TOP_BAR_ACTION_IDS.customize)
    ) {
      return [
        ...base,
        {
          id: PTILO_TOP_BAR_ACTION_IDS.customize,
          label: tr("rossi.customize_bar"),
          accessibilityLabel: "自定义顶部功能区",
          defaultPlacement: "overflow",
          renderIcon: () => <Icon source={TUNE} size={16} color="onSurfaceVariant" />,
          onPress: props.onOpenCustomize,
        },
      ];
    }
    return base;
  };

  const resolved = () => {
    const specs = effectiveSpecs();
    const byId = new Map(specs.map((s) => [s.id, s]));
    const cfg = props.zoneConfig?.();
    const rules: readonly PtiloHeaderItemRule[] | undefined = cfg
      ? (props.ruleSource === "topBarActions" ? cfg.topBarActions : cfg.pageActions)
      : undefined;

    const visible: ResolvedConfiguredAction[] = [];
    const overflow: ResolvedConfiguredAction[] = [];

    if (!rules || rules.length === 0) {
      for (const spec of specs) {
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
      })),
    );
    for (const rule of normalized) {
      const spec = byId.get(rule.id);
      if (!spec) continue;
      if (rule.placement === "hidden") continue;
      if (rule.placement === "overflow") {
        overflow.push({ spec, shaped: Boolean(rule.shaped) });
      } else {
        visible.push({ spec, shaped: Boolean(rule.shaped) });
      }
    }
    return { visible, overflow };
  };

  const renderStandaloneBtn = (entry: ResolvedConfiguredAction) => {
    const spec = entry.spec;
    if (spec.renderSlot) return spec.renderSlot();
    if (spec.onLongPress) return renderConnectedItem(entry, 0, 1);
    const isSel = Boolean(spec.selected);
    return (
      <IconButton
        testID={spec.testID}
        accessibilityLabel={spec.accessibilityLabel ?? spec.label}
        accessibilityState={{ selected: isSel, busy: Boolean(spec.loading) }}
        variant={isSel ? "filled" : "tonal"}
        size={props.size()}
        shape="round"
        selected={isSel}
        loading={spec.loading}
        onPress={spec.onPress}
      >
        {spec.renderIcon(isSel)}
      </IconButton>
    );
  };

  const renderConnectedItem = (
    entry: ResolvedConfiguredAction,
    index: number,
    count: number,
  ) => {
    const spec = entry.spec;
    const isSel = Boolean(spec.selected);
    const badgeText = spec.badgeCount && spec.badgeCount > 0 ? String(spec.badgeCount) : "";
    const h = props.size();
    return (
      <VenireSuperellipseConnectedItem
        index={index}
        count={count}
        size={h}
        outerRadius={h * 0.5}
        testID={spec.testID}
        label={badgeText}
        accessibilityLabel={spec.accessibilityLabel ?? spec.label}
        leadingIcon={spec.renderIcon(isSel)}
        selected={isSel}
        disabled={Boolean(spec.loading)}
        onLongPress={spec.onLongPress}
        style={badgeText ? { paddingHorizontal: 8 } : { width: h, paddingHorizontal: 0 }}
        onPress={spec.onPress}
      />
    );
  };

  const gap = props.spacing ?? 2;

  return (
    <View
      testID={props.testID}
      class="flex-row items-center shrink-0"
      style={{ gap, flexShrink: 0 }}
    >
      {partitionConfiguredActionRuns(resolved().visible, Boolean(props.respectShape)).map((run) =>
        run.connected ? (
          <VenireSuperellipseConnectedGroup perItemContours spacing={gap}>
            {run.entries.map((entry, idx) =>
              renderConnectedItem(entry, idx, run.entries.length),
            )}
          </VenireSuperellipseConnectedGroup>
        ) : (
          renderStandaloneBtn(run.entries[0])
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
              testID={props.testID ? `${props.testID}-overflow` : "topbar-overflow-btn"}
              accessibilityLabel={`更多操作 (${resolved().overflow.length})`}
              variant={overflowOpen() ? "filled" : "tonal"}
              size={props.size()}
              shape="round"
              selected={overflowOpen()}
            >
              <Icon
                source={MORE_VERT}
                size={17}
                color={overflowOpen() ? "onPrimary" : "onSurfaceVariant"}
              />
            </IconButton>
          }
        >
          {resolved().overflow.map((entry) => (
            <MenuItem
              label={entry.spec.label}
              leadingIcon={entry.spec.renderIcon(Boolean(entry.spec.selected))}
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

export function TopBarInlineSearchSlot(props: {
  readonly zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  readonly hint?: string;
  readonly onOpenSearch?: () => void;
}) {
  return <If when={!!props.zoneConfig?.()?.showSearchBox && !!props.onOpenSearch}>
    <Chip
      variant="assist"
      label={props.hint ?? "搜索"}
      accessibilityLabel={props.hint ?? "搜索"}
      leadingIcon={<Icon source={SEARCH} size={15} color="onSurfaceVariant" />}
      onPress={props.onOpenSearch}
    />
  </If>;
}

/**
 * Shared types, action-resolution helpers, and subcomponents extracted from
 * `PtiloTopBar.tsx` to keep the top-bar shell cohesive and under size limits.
 */

import { View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  Icon,
  IconButton,
  Menu,
  MenuItem,
} from "nsh-m3";
import {
  APPS,
  AUTO_AWESOME,
  TUNE as EDIT,
  FAVORITE,
  LAYERS,
  LEADERBOARD,
  LAYERS as LIST,
  MORE_VERT,
  PLAY_ARROW,
  REFRESH,
  SEARCH,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  resolveChromePalette,
  type ChromeGlyphName,
  type VenireThemeMode,
} from "./chrome_tokens";
import type { VenireSegmentedDisplayMode } from "./VenireSegmentedBar";

export type PtiloTopBarActionPlacement = "visible" | "overflow" | "hidden";
export type PtiloTopBarBubblePlacement =
  | "inTopBar"
  | "inBottomDock"
  | "floatingAboveDock";

export interface PtiloTopBarItemRuleLike {
  readonly id: string;
  readonly placement: PtiloTopBarActionPlacement;
  readonly shaped?: boolean;
}

export interface PtiloTopBarZoneConfigLike {
  readonly showSearchBox: boolean;
  readonly mergeHeaderRows: boolean;
  readonly tabDisplayMode: VenireSegmentedDisplayMode;
  readonly topBarActions: readonly PtiloTopBarItemRuleLike[];
  readonly pageActions: readonly PtiloTopBarItemRuleLike[];
}

export interface PtiloTopBarActionItem {
  readonly id: string;
  readonly label?: string;
  readonly glyph: ChromeGlyphName;
  readonly selected?: () => boolean;
  readonly onPress: () => void;
  readonly defaultPlacement?: PtiloTopBarActionPlacement;
  readonly isSlotPlaceholder?: boolean;
}

export interface ResolvedActionEntry {
  readonly item: PtiloTopBarActionItem;
  readonly shaped: boolean;
}

export interface ActionShapeRun {
  readonly connected: boolean;
  readonly entries: readonly ResolvedActionEntry[];
}

export function resolveConfiguredActions(
  actions: readonly PtiloTopBarActionItem[],
  rules: readonly PtiloTopBarItemRuleLike[] | undefined,
  bubblePlacement: PtiloTopBarBubblePlacement,
): {
  visible: ResolvedActionEntry[];
  overflow: ResolvedActionEntry[];
  bubbleVisible: boolean;
} {
  if (!rules || rules.length === 0) {
    const visible: ResolvedActionEntry[] = [];
    const overflow: ResolvedActionEntry[] = [];
    let bubbleVisible = false;
    for (const act of actions) {
      if (act.id === "bubble" || act.isSlotPlaceholder) {
        if (bubblePlacement === "inTopBar") bubbleVisible = true;
        continue;
      }
      const p = act.defaultPlacement ?? "visible";
      if (p === "visible") visible.push({ item: act, shaped: true });
      else if (p === "overflow") overflow.push({ item: act, shaped: false });
    }
    return { visible, overflow, bubbleVisible };
  }

  const byId = new Map<string, PtiloTopBarActionItem>();
  for (const a of actions) byId.set(a.id, a);
  const seen = new Set<string>();
  const visible: ResolvedActionEntry[] = [];
  const overflow: ResolvedActionEntry[] = [];
  let bubbleVisible = false;

  for (const rule of rules) {
    const act = byId.get(rule.id);
    if (!act || seen.has(rule.id)) continue;
    seen.add(rule.id);
    if (act.id === "bubble" || act.isSlotPlaceholder) {
      if (rule.placement === "visible" && bubblePlacement === "inTopBar") {
        bubbleVisible = true;
      }
      continue;
    }
    if (rule.placement === "hidden") continue;
    if (rule.placement === "overflow") {
      overflow.push({ item: act, shaped: Boolean(rule.shaped) });
    } else {
      visible.push({ item: act, shaped: Boolean(rule.shaped) });
    }
  }

  // Append newly available actions not yet present in saved rules
  for (const act of actions) {
    if (seen.has(act.id)) continue;
    if (act.id === "bubble" || act.isSlotPlaceholder) {
      if (bubblePlacement === "inTopBar") bubbleVisible = true;
      continue;
    }
    const p = act.defaultPlacement ?? "visible";
    if (p === "visible") visible.push({ item: act, shaped: false });
    else if (p === "overflow") overflow.push({ item: act, shaped: false });
  }

  return { visible, overflow, bubbleVisible };
}

/**
 * Thin per-item `shaped` adapter over `nsh-m3`'s group-level `ButtonGroup`.
 * Groups contiguous `shaped === true` entries (len >= 2) into connected
 * `ButtonGroup` segments while keeping `shaped === false` or singleton items
 * as standalone round controls.
 */
export function partitionActionRuns(
  entries: readonly ResolvedActionEntry[],
): ActionShapeRun[] {
  const runs: ActionShapeRun[] = [];
  let buf: ResolvedActionEntry[] = [];

  const flushBuf = () => {
    if (buf.length === 0) return;
    runs.push({ connected: buf.length >= 2, entries: buf });
    buf = [];
  };

  for (const entry of entries) {
    if (entry.shaped) {
      buf.push(entry);
    } else {
      flushBuf();
      runs.push({ connected: false, entries: [entry] });
    }
  }
  flushBuf();
  return runs;
}

const CHROME_GLYPH_ICON_MAP: Readonly<Record<ChromeGlyphName, string>> = {
  apps: APPS,
  sparkle: AUTO_AWESOME,
  leaderboard: LEADERBOARD,
  layers: LAYERS,
  search: SEARCH,
  refresh: REFRESH,
  settings: SETTINGS,
  list: LIST,
  edit: EDIT,
  more: MORE_VERT,
  heart: FAVORITE,
  play: PLAY_ARROW,
};

export function ChromeGlyphSlot(props: {
  readonly glyph: ChromeGlyphName;
  readonly size: number;
  readonly color: () => string;
  readonly filled?: () => boolean;
}) {
  return (
    <Icon
      source={CHROME_GLYPH_ICON_MAP[props.glyph]}
      size={props.size}
      color={props.color()}
    />
  );
}

export function PtiloConnectedActionGroup(props: {
  readonly entries: readonly ResolvedActionEntry[];
  readonly overflowEntries: readonly ResolvedActionEntry[];
  readonly overflowOpen: () => boolean;
  readonly onToggleOverflow?: () => void;
  readonly onOverflowDismiss?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly height?: number;
  readonly showLabels?: boolean;
}) {
  const height = props.height ?? 36;
  const showLabels = props.showLabels ?? true;
  const theme = useVenireExpressiveTheme();
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode(), theme().colors);

  const renderActionControl = (entry: ResolvedActionEntry) => {
    const act = entry.item;
    const isSel = () => (act.selected ? act.selected() : false);
    const hasLabel = showLabels && Boolean(act.label);
    const glyphColor = () =>
      isSel() ? palette().onPrimary : palette().onSurfaceVariant;
    const actionA11yLabel = () => {
      const base = act.label ?? act.id;
      return isSel() ? `${base}，已选中` : base;
    };

    if (hasLabel) {
      return (
        <Button
          label={act.label!}
          accessibilityLabel={actionA11yLabel()}
          variant={isSel() ? "filled" : "tonal"}
          size={height}
          shape="round"
          leadingIcon={
            <ChromeGlyphSlot
              glyph={act.glyph}
              size={16}
              color={glyphColor}
              filled={isSel}
            />
          }
          onPress={act.onPress}
        />
      );
    }

    return (
      <IconButton
        accessibilityLabel={actionA11yLabel()}
        variant={isSel() ? "filled" : "tonal"}
        size={height}
        shape="round"
        selected={isSel()}
        onPress={act.onPress}
      >
        <ChromeGlyphSlot
          glyph={act.glyph}
          size={16}
          color={glyphColor}
          filled={isSel}
        />
      </IconButton>
    );
  };

  const renderConnectedItem = (entry: ResolvedActionEntry) => {
    const act = entry.item;
    const isSel = () => (act.selected ? act.selected() : false);
    const hasLabel = showLabels && Boolean(act.label);
    const glyphColor = () =>
      isSel() ? palette().onPrimary : palette().onSurfaceVariant;
    const actionA11yLabel = () => {
      const base = act.label ?? act.id;
      return isSel() ? `${base}，已选中` : base;
    };
    return (
      <ButtonGroupItem
        label={hasLabel ? act.label! : ""}
        accessibilityLabel={actionA11yLabel()}
        selected={isSel()}
        style={hasLabel ? undefined : { width: height, paddingHorizontal: 0 }}
        leadingIcon={
          <ChromeGlyphSlot
            glyph={act.glyph}
            size={16}
            color={glyphColor}
            filled={isSel}
          />
        }
        onPress={act.onPress}
      />
    );
  };

  return (
    <View class="flex-row items-center" style={{ gap: 2 }}>
      {partitionActionRuns(props.entries).map((run) =>
        run.connected ? (
          <ButtonGroup variant="connected" size={height} spacing={2}>
            {run.entries.map((entry) => renderConnectedItem(entry))}
          </ButtonGroup>
        ) : (
          renderActionControl(run.entries[0])
        ),
      )}

      {props.overflowEntries.length > 0 ? (
        <View
          onKeyDown={(e) => {
            if (e.key === "Escape" && props.overflowOpen()) {
              props.onToggleOverflow?.();
              props.onOverflowDismiss?.();
            }
          }}
        >
          <Menu
            open={props.overflowOpen()}
            presentation="popover"
            placement="bottom"
            align="end"
            onOpenChange={(e) => {
              if (e.open !== props.overflowOpen()) {
                props.onToggleOverflow?.();
                if (!e.open) props.onOverflowDismiss?.();
              }
            }}
            trigger={
              <IconButton
                accessibilityLabel={`更多操作 (${props.overflowEntries.length})，${props.overflowOpen() ? "已展开" : "已收起"}`}
                variant={props.overflowOpen() ? "filled" : "tonal"}
                size={height}
                shape="round"
                selected={props.overflowOpen()}
              >
                <ChromeGlyphSlot
                  glyph="more"
                  size={16}
                  color={() =>
                    props.overflowOpen()
                      ? palette().onPrimary
                      : palette().onSurfaceVariant
                  }
                  filled={props.overflowOpen}
                />
              </IconButton>
            }
          >
            {props.overflowEntries.map((entry) => {
              const isItemSel = () =>
                entry.item.selected ? entry.item.selected() : false;
              return (
                <MenuItem
                  label={entry.item.label ?? entry.item.id}
                  leadingIcon={
                    <ChromeGlyphSlot
                      glyph={entry.item.glyph}
                      size={16}
                      color={() =>
                        isItemSel()
                          ? palette().onSecondaryContainer
                          : palette().onSurfaceVariant
                      }
                      filled={isItemSel}
                    />
                  }
                  onSelect={() => {
                    entry.item.onPress();
                    if (props.overflowOpen()) {
                      props.onToggleOverflow?.();
                      props.onOverflowDismiss?.();
                    }
                  }}
                />
              );
            })}
          </Menu>
        </View>
      ) : null}
    </View>
  );
}

export function PtiloInlineSearchPillView(props: {
  readonly hint: string;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode(), theme().colors);
  const searchA11yLabel = () =>
    props.hint.includes("搜索") ? props.hint : `搜索：${props.hint}`;
  return (
    <Chip
      variant="assist"
      label={props.hint}
      accessibilityLabel={searchA11yLabel()}
      leadingIcon={
        <ChromeGlyphSlot
          glyph="search"
          size={14}
          color={() => palette().onSurfaceVariant}
        />
      }
      onPress={() => props.onPress?.()}
    />
  );
}

export function PtiloBubbleSlotPill(props: {
  readonly text: () => string;
}) {
  return (
    <Badge
      inline={true}
      label={props.text()}
      accessibilityLabel={`工作区气泡 ${props.text()}`}
      containerColor="secondaryContainer"
      contentColor="onSecondaryContainer"
    />
  );
}

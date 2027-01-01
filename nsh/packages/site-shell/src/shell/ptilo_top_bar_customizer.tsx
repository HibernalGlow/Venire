// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart (R44).
// Preserves all 9 legacy `Tree_*` exports while delegating action rule editing to the full
// 5-view `VenireTopWorkspaceActionRuleEditor` (Flutter 1:1 parity) and localized action labels.

import { signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  CLOSE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  PTILO_HEADER_ITEM_PLACEMENT_LABELS,
  PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS,
  PTILO_TOP_BAR_ACTION_IDS,
  PTILO_TOP_BAR_TAB_MODE_LABELS,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
} from "./ptilo_top_bar_config";
import {
  VenireTopWorkspaceActionRuleEditor,
  type VenireRuleEditorActionMeta,
} from "./venire_top_workspace_rule_editor";
import type { VenireActionRuleEditorMode } from "./venire_top_workspace_rule_kernel";

export interface PtiloTopBarCustomizerProps {
  readonly config?: PtiloTopBarZoneConfig;
  readonly bubblePlacement?: PtiloMobileBubblePlacement;
  readonly onChange?: (next: PtiloTopBarZoneConfig) => void;
  readonly onChangeBubblePlacement?: (placement: PtiloMobileBubblePlacement) => void;
  readonly onReset?: () => void;
  readonly onClose?: () => void;
  readonly title?: string;
  readonly testID?: string;
}

const TAB_MODES: readonly PtiloTopBarTabMode[] = ["expanded", "compact", "selectedOnly"];
const PLACEMENTS: readonly PtiloHeaderItemPlacement[] = ["visible", "overflow", "hidden"];
const BUBBLE_PLACEMENTS: readonly PtiloMobileBubblePlacement[] = [
  "inTopBar",
  "inBottomDock",
  "floatingAboveDock",
];

const DEFAULT_RULE_METAS: readonly VenireRuleEditorActionMeta[] = [
  { id: PTILO_TOP_BAR_ACTION_IDS.search, label: "搜索", glyph: "search" },
  { id: PTILO_TOP_BAR_ACTION_IDS.filter, label: "筛选", glyph: "tune" },
  { id: PTILO_TOP_BAR_ACTION_IDS.refresh, label: "刷新", glyph: "refresh" },
  { id: PTILO_TOP_BAR_ACTION_IDS.quickReview, label: "快速回顾", glyph: "sparkle" },
  { id: PTILO_TOP_BAR_ACTION_IDS.viewMode, label: "视图模式", glyph: "gridView" },
  { id: PTILO_TOP_BAR_ACTION_IDS.sort, label: "排序", glyph: "sort" },
  { id: PTILO_TOP_BAR_ACTION_IDS.batchSelect, label: "批量选择", glyph: "checklist" },
  { id: PTILO_TOP_BAR_ACTION_IDS.more, label: "更多", glyph: "moreVert" },
  { id: PTILO_TOP_BAR_ACTION_IDS.customize, label: "顶部自定义", glyph: "sliders" },
];

function labelOfActionId(id: string): string {
  return DEFAULT_RULE_METAS.find((m) => m.id === id)?.label ?? id;
}

function resolveActionMetas(
  rules: readonly PtiloHeaderItemRule[],
): VenireRuleEditorActionMeta[] {
  const byId = new Map(DEFAULT_RULE_METAS.map((m) => [m.id, m]));
  const out: VenireRuleEditorActionMeta[] = [...DEFAULT_RULE_METAS];
  for (const r of rules) {
    if (!byId.has(r.id)) {
      const meta: VenireRuleEditorActionMeta = {
        id: r.id,
        label: r.id,
        glyph: "sliders",
      };
      byId.set(r.id, meta);
      out.push(meta);
    }
  }
  return out;
}

export function PtiloCompactToggleTag(props: {
  readonly label?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}) {
  return (
    <Chip
      testID={props.testID}
      variant="filter"
      label={props.label ?? "选项"}
      selected={props.selected === true}
      onPress={props.onPress}
    />
  );
}

export function PtiloShapeTagChip(props: {
  readonly label?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}) {
  return (
    <PtiloCompactToggleTag
      label={props.label ?? "形态"}
      selected={props.selected}
      onPress={props.onPress}
    />
  );
}

export function PtiloTopBarShapeToggleStrip(props: {
  readonly mode?: PtiloTopBarTabMode;
  readonly onModeChange?: (mode: PtiloTopBarTabMode) => void;
}) {
  const current = () => props.mode ?? "expanded";
  return (
    <ButtonGroup variant="connected" size="small" spacing={2}>
      {TAB_MODES.map((m) => (
        <ButtonGroupItem
          label={PTILO_TOP_BAR_TAB_MODE_LABELS[m]}
          selected={current() === m}
          onPress={() => props.onModeChange?.(m)}
        />
      ))}
    </ButtonGroup>
  );
}

export function PtiloBubbleSlotPreviewPill(props: {
  readonly label?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: theme().colors.secondaryContainer,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: theme().colors.onSecondaryContainer,
        }}
      >
        {props.label ?? "气泡槽位"}
      </Text>
    </View>
  );
}

export function PtiloActionRuleEditor(props: {
  readonly rule?: PtiloHeaderItemRule;
  readonly onMoveUp?: () => void;
  readonly onMoveDown?: () => void;
  readonly onPlacementChange?: (placement: PtiloHeaderItemPlacement) => void;
  readonly onToggleShaped?: (shaped: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const rule = () => props.rule;
  if (!rule()) return null;

  return (
    <Card
      variant="filled"
      style={{
        padding: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "700",
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
          flexShrink: 1,
        }}
      >
        {labelOfActionId(rule()!.id)}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
        {props.onToggleShaped ? (
          <PtiloShapeTagChip
            label="连接"
            selected={Boolean(rule()!.shaped)}
            onPress={() => props.onToggleShaped?.(!rule()!.shaped)}
          />
        ) : null}
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          {PLACEMENTS.map((p) => (
            <ButtonGroupItem
              label={PTILO_HEADER_ITEM_PLACEMENT_LABELS[p]}
              selected={rule()!.placement === p}
              onPress={() => props.onPlacementChange?.(p)}
            />
          ))}
        </ButtonGroup>
        <IconButton accessibilityLabel="上移" variant="text" size="small" onPress={props.onMoveUp}>
          <Icon source={ARROW_UPWARD} size={16} color="onSurfaceVariant" />
        </IconButton>
        <IconButton accessibilityLabel="下移" variant="text" size="small" onPress={props.onMoveDown}>
          <Icon source={ARROW_DOWNWARD} size={16} color="onSurfaceVariant" />
        </IconButton>
      </View>
    </Card>
  );
}

export function PtiloTopBarLivePreviewCard(props: {
  readonly config?: PtiloTopBarZoneConfig;
}) {
  const theme = useVenireExpressiveTheme();
  const cfg = () => props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG;
  const visible = () => cfg().topBarActions.filter((i) => i.placement === "visible");
  const overflowCount = () =>
    cfg().topBarActions.filter((i) => i.placement === "overflow").length;
  return (
    <Card variant="outlined" style={{ padding: 12, gap: 8 }}>
      <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
        {`实时预览 · ${PTILO_TOP_BAR_TAB_MODE_LABELS[cfg().tabDisplayMode]} · 外露 ${visible().length} / 更多 ${overflowCount()}`}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        {cfg().showSearchBox ? <PtiloBubbleSlotPreviewPill label="🔍 搜索框" /> : null}
        {visible().map((item) => (
          <PtiloBubbleSlotPreviewPill label={labelOfActionId(item.id)} />
        ))}
        {overflowCount() > 0 ? (
          <PtiloBubbleSlotPreviewPill label={`更多 (${overflowCount()})`} />
        ) : null}
      </View>
    </Card>
  );
}

export function PtiloTopBarLayoutSection(props: {
  readonly config?: PtiloTopBarZoneConfig;
  readonly bubblePlacement?: PtiloMobileBubblePlacement;
  readonly onChange?: (next: PtiloTopBarZoneConfig) => void;
  readonly onChangeBubblePlacement?: (placement: PtiloMobileBubblePlacement) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const cfg = () => props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG;
  const bubble = () => props.bubblePlacement ?? "floatingAboveDock";
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <PtiloCompactToggleTag
          label="顶栏嵌入搜索框"
          selected={cfg().showSearchBox}
          onPress={() => props.onChange?.({ ...cfg(), showSearchBox: !cfg().showSearchBox })}
        />
        <PtiloCompactToggleTag
          label="合并为单行"
          selected={cfg().mergeHeaderRows}
          onPress={() => props.onChange?.({ ...cfg(), mergeHeaderRows: !cfg().mergeHeaderRows })}
        />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          气泡摆位
        </Text>
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          {BUBBLE_PLACEMENTS.map((bm) => (
            <ButtonGroupItem
              label={PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS[bm]}
              selected={bubble() === bm}
              onPress={() => props.onChangeBubblePlacement?.(bm)}
            />
          ))}
        </ButtonGroup>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          标签展示模式
        </Text>
        <PtiloTopBarShapeToggleStrip
          mode={cfg().tabDisplayMode}
          onModeChange={(tabDisplayMode) => props.onChange?.({ ...cfg(), tabDisplayMode })}
        />
      </View>
    </View>
  );
}

export function PtiloTopBarCustomizerSheet(props: PtiloTopBarCustomizerProps) {
  const theme = useVenireExpressiveTheme();
  const local = signal<PtiloTopBarZoneConfig>(
    props.config ?? DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  );
  const scope = signal<"currentPage" | "global">("currentPage");
  const section = signal<"layout" | "topBar">("layout");
  const editorMode = signal<VenireActionRuleEditorMode>("chips");
  const localBubble = signal<PtiloMobileBubblePlacement>(
    props.bubblePlacement ?? "floatingAboveDock",
  );
  const current = () => props.config ?? local();
  const activeBubble = () => props.bubblePlacement ?? localBubble();
  const commit = (next: PtiloTopBarZoneConfig) => {
    local.set(next);
    props.onChange?.(next);
  };

  return (
    <Card
      testID={props.testID ?? "ptilo-top-bar-customizer-sheet"}
      variant="outlined"
      style={{ padding: 14, gap: 12, backgroundColor: theme().colors.surfaceContainerLow }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: "800", color: theme().colors.onSurface }}>
          {props.title ?? "顶部功能区"}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            <ButtonGroupItem
              label="当前页"
              selected={scope() === "currentPage"}
              onPress={() => scope.set("currentPage")}
            />
            <ButtonGroupItem
              label="全局"
              selected={scope() === "global"}
              onPress={() => scope.set("global")}
            />
          </ButtonGroup>
          <Button
            variant="text"
            size="small"
            label="重置默认"
            onPress={() => {
              commit(DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG);
              props.onReset?.();
            }}
          />
          {props.onClose ? (
            <IconButton accessibilityLabel="关闭顶栏自定义" variant="text" size="small" onPress={props.onClose}>
              <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
            </IconButton>
          ) : null}
        </View>
      </View>

      <PtiloTopBarLivePreviewCard config={current()} />

      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        <ButtonGroupItem
          label="布局"
          selected={section() === "layout"}
          onPress={() => section.set("layout")}
        />
        <ButtonGroupItem
          label="顶栏按钮"
          selected={section() === "topBar"}
          onPress={() => section.set("topBar")}
        />
      </ButtonGroup>

      <Divider orientation="horizontal" color="outlineVariant" />
      {section() === "layout" ? (
        <PtiloTopBarLayoutSection
          config={current()}
          bubblePlacement={activeBubble()}
          onChange={commit}
          onChangeBubblePlacement={(bm) => {
            localBubble.set(bm);
            props.onChangeBubblePlacement?.(bm);
          }}
        />
      ) : (
        <VenireTopWorkspaceActionRuleEditor
          metas={resolveActionMetas(current().topBarActions)}
          rules={() => current().topBarActions}
          onChangeRules={(topBarActions) => commit({ ...current(), topBarActions })}
          mode={editorMode}
          onModeChange={(next) => editorMode.set(next)}
          showPresets={true}
          customizeActionId={PTILO_TOP_BAR_ACTION_IDS.customize}
        />
      )}
    </Card>
  );
}

export function Tree_showPtiloTopBarCustomizer(props: PtiloTopBarCustomizerProps = {}) {
  return <PtiloTopBarCustomizerSheet {...props} />;
}

export function Tree__PtiloTopBarCustomizerSheetState_build(props: PtiloTopBarCustomizerProps = {}) {
  return <PtiloTopBarCustomizerSheet {...props} />;
}

export function Tree__PtiloTopBarCustomizerSheetState__buildLayoutSection(
  props: { readonly config?: PtiloTopBarZoneConfig; readonly onChange?: (next: PtiloTopBarZoneConfig) => void } = {},
) {
  return <PtiloTopBarLayoutSection {...props} />;
}

export function Tree__LivePreviewCard_build(props: { readonly config?: PtiloTopBarZoneConfig } = {}) {
  return <PtiloTopBarLivePreviewCard {...props} />;
}

export function Tree_PtiloActionRuleEditor_build(
  props: {
    readonly rule?: PtiloHeaderItemRule;
    readonly onMoveUp?: () => void;
    readonly onMoveDown?: () => void;
    readonly onPlacementChange?: (placement: PtiloHeaderItemPlacement) => void;
  } = {},
) {
  return <PtiloActionRuleEditor {...props} />;
}

export function Tree_PtiloTopBarShapeToggleStrip_build(
  props: { readonly mode?: PtiloTopBarTabMode; readonly onModeChange?: (mode: PtiloTopBarTabMode) => void } = {},
) {
  return <PtiloTopBarShapeToggleStrip {...props} />;
}

export function Tree__ShapeTagChip_build(
  props: { readonly label?: string; readonly selected?: boolean; readonly onPress?: () => void } = {},
) {
  return <PtiloShapeTagChip {...props} />;
}

export function Tree_PtiloCompactToggleTag_build(
  props: { readonly label?: string; readonly selected?: boolean; readonly onPress?: () => void; readonly testID?: string } = {},
) {
  return <PtiloCompactToggleTag {...props} />;
}

export function Tree__BubbleSlotPreviewPill_build(props: { readonly label?: string } = {}) {
  return <PtiloBubbleSlotPreviewPill {...props} />;
}

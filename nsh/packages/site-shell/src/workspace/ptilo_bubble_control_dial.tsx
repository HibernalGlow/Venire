// vendor/ptilo/flutter/lib/workspace/ptilo_bubble_control_dial.dart
import { Each, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  IconButton,
  Slider,
  Switch,
} from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  VenireGlyph,
  type VenireGlyphName,
} from "../../../venire-ui/src/components/icons/VenireGlyph";

export type PtiloBubbleDialAction =
  | "back_one_level"
  | "collapse_to_feed"
  | "toggle_bubble_bar"
  | "refresh"
  | "toggle_floating"
  | "toggle_layout"
  | "open_filter"
  | "open_quick_review"
  | "close_bubble"
  | "none";

export interface PtiloBubbleDialActionMeta {
  readonly id: PtiloBubbleDialAction;
  readonly label: string;
  readonly glyph: VenireGlyphName;
}

export const PTILO_BUBBLE_DIAL_ACTIONS: readonly PtiloBubbleDialActionMeta[] = [
  { id: "back_one_level", label: "返回上一级", glyph: "arrowBack" },
  { id: "collapse_to_feed", label: "收起为气泡", glyph: "chevronDown" },
  { id: "toggle_bubble_bar", label: "展开气泡列表", glyph: "layers" },
  { id: "refresh", label: "刷新当前页", glyph: "refresh" },
  { id: "toggle_floating", label: "悬浮 / 全屏切换", glyph: "openInFull" },
  { id: "toggle_layout", label: "切换布局", glyph: "gridView" },
  { id: "open_filter", label: "筛选作品", glyph: "tune" },
  { id: "open_quick_review", label: "快速回顾", glyph: "sparkle" },
  { id: "close_bubble", label: "关闭当前气泡", glyph: "close" },
  { id: "none", label: "无操作", glyph: "close" },
];

export type PtiloControlDialPlacement = "auto" | "dial" | "bar";

export interface PtiloBubbleControlConfig {
  readonly placement: PtiloControlDialPlacement;
  readonly tapAction: PtiloBubbleDialAction;
  readonly radialActions: readonly PtiloBubbleDialAction[];
  readonly radius: number;
  readonly buttonSize: number;
  readonly longPressDelayMs: number;
  readonly hapticsEnabled: boolean;
}

export const DEFAULT_PTILO_BUBBLE_CONTROL_CONFIG: PtiloBubbleControlConfig = {
  placement: "auto",
  tapAction: "back_one_level",
  radialActions: [
    "collapse_to_feed",
    "toggle_bubble_bar",
    "refresh",
    "toggle_floating",
    "close_bubble",
  ],
  radius: 96,
  buttonSize: 50,
  longPressDelayMs: 140,
  hapticsEnabled: true,
};

const ACTION_META_MAP: Readonly<Record<PtiloBubbleDialAction, PtiloBubbleDialActionMeta>> =
  Object.fromEntries(PTILO_BUBBLE_DIAL_ACTIONS.map((a) => [a.id, a])) as Record<
    PtiloBubbleDialAction,
    PtiloBubbleDialActionMeta
  >;

const clampNum = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;

export interface PtiloBubbleControlDialProps {
  readonly config?: PtiloBubbleControlConfig;
  readonly isPhone?: boolean;
  readonly bubbleCount?: number;
  readonly onDispatchAction?: (action: PtiloBubbleDialAction) => void;
  readonly isActionEnabled?: (action: PtiloBubbleDialAction) => boolean;
  readonly bottomInset?: number;
}

export function Tree_PtiloBubbleControlDial_build(
  props: PtiloBubbleControlDialProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const expanded = signal(false);
  const cfg = () => props.config ?? DEFAULT_PTILO_BUBBLE_CONTROL_CONFIG;
  const bubbleCount = () => props.bubbleCount ?? 0;
  const useDial = () => {
    const p = cfg().placement;
    return p === "dial" || (p === "auto" && Boolean(props.isPhone));
  };
  const activeActions = () =>
    cfg().radialActions.filter(
      (id) => id !== "none" && (props.isActionEnabled?.(id) ?? true),
    );

  return (
    <View
      testID="ptilo_bubble_control_dial"
      style={{
        flexDirection: "column",
        alignItems: "center",
        rowGap: 8,
        paddingBottom: props.bottomInset ?? 18,
      }}
    >
      {useDial() && expanded() ? (
        <Card variant="filled" radius={20} containerColor="surfaceContainerHigh">
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              padding: 10,
              justifyContent: "center",
            }}
          >
            <Each of={activeActions()} key={(item, idx) => `${item}-${idx}`}>
              {(actionId) => {
                const meta = () => ACTION_META_MAP[actionId()];
                return (
                  <Button
                    testID={`bubble-dial-action-${actionId()}`}
                    variant="tonal"
                    size="extraSmall"
                    shape="round"
                    label={
                      actionId() === "toggle_bubble_bar" && bubbleCount() > 0
                        ? `${meta().label} (${bubbleCount()})`
                        : meta().label
                    }
                    leadingIcon={
                      <VenireGlyph
                        name={meta().glyph}
                        size={14}
                        color={() => c().onSecondaryContainer}
                      />
                    }
                    onPress={() => {
                      expanded.set(false);
                      props.onDispatchAction?.(actionId());
                    }}
                  />
                );
              }}
            </Each>
          </View>
        </Card>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
          backgroundColor: c().surfaceContainerHigh,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
        }}
      >
        <IconButton
          testID="bubble-dial-primary-trigger"
          variant="filled"
          size="small"
          shape="round"
          accessibilityLabel={
            useDial()
              ? expanded()
                ? "收起气泡轮盘"
                : "展开气泡轮盘"
              : ACTION_META_MAP[cfg().tapAction].label
          }
          onPress={() => {
            if (useDial()) {
              expanded.set(!expanded());
            } else {
              props.onDispatchAction?.(cfg().tapAction);
            }
          }}
        >
          <VenireGlyph
            name={
              useDial()
                ? expanded()
                  ? "close"
                  : "layers"
                : ACTION_META_MAP[cfg().tapAction].glyph
            }
            size={18}
            color={() => c().onPrimary}
          />
        </IconButton>

        {!useDial() ? (
          <ButtonGroup variant="connected" size="extraSmall">
            <Each of={activeActions().slice(0, 5)} key={(item, idx) => `${item}-${idx}`}>
              {(actionId) => {
                const meta = () => ACTION_META_MAP[actionId()];
                return (
                  <ButtonGroupItem
                    testID={`bubble-bar-action-${actionId()}`}
                    label={meta().label}
                    icon={
                      <VenireGlyph
                        name={meta().glyph}
                        size={14}
                        color={() => c().onSurface}
                      />
                    }
                    onPress={() => props.onDispatchAction?.(actionId())}
                  />
                );
              }}
            </Each>
          </ButtonGroup>
        ) : null}

        {bubbleCount() > 0 ? (
          <Badge
            inline
            label={`${bubbleCount()}`}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
        ) : null}
      </View>
    </View>
  );
}

export interface PtiloBubbleControlDialCustomizerProps {
  readonly config?: PtiloBubbleControlConfig;
  readonly title?: string;
  readonly subtitle?: string;
  readonly keyPrefix?: string;
  readonly showTuningControls?: boolean;
  readonly onChanged?: (next: PtiloBubbleControlConfig) => void;
  readonly onReset?: () => void;
}

const BUBBLE_DIAL_MIN_SLOTS = 1;
const BUBBLE_DIAL_MAX_SLOTS = 8;

const BUBBLE_PLACEMENT_OPTIONS: readonly {
  readonly id: PtiloControlDialPlacement;
  readonly label: string;
}[] = [
  { id: "auto", label: "自动" },
  { id: "dial", label: "悬浮轮盘" },
  { id: "bar", label: "底栏" },
];

const BUBBLE_SENSITIVITY_PRESETS: readonly {
  readonly id: string;
  readonly label: string;
  readonly ms: number;
}[] = [
  { id: "fast", label: "灵敏", ms: 90 },
  { id: "normal", label: "标准", ms: 140 },
  { id: "safe", label: "防误触", ms: 220 },
];

export function Tree__PtiloBubbleControlDialCustomizerState_build(
  props: PtiloBubbleControlDialCustomizerProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const cfg = () => props.config ?? DEFAULT_PTILO_BUBBLE_CONTROL_CONFIG;
  const prefix = () => props.keyPrefix ?? "bubble_dial";
  const expandedSlot = signal<number | null>(null);
  const hiddenMemory = signal<Record<number, PtiloBubbleDialAction>>({});

  const update = (patch: Partial<PtiloBubbleControlConfig>) =>
    props.onChanged?.({ ...cfg(), ...patch });

  const placementLabel = (p: PtiloControlDialPlacement) =>
    BUBBLE_PLACEMENT_OPTIONS.find((opt) => opt.id === p)?.label ?? p;

  const activeSlots = () => cfg().radialActions.filter((a) => a !== "none");
  const canAddSlot = () => cfg().radialActions.length < BUBBLE_DIAL_MAX_SLOTS;
  const canRemoveSlot = () => cfg().radialActions.length > BUBBLE_DIAL_MIN_SLOTS;

  const setSlotAction = (index: number, action: PtiloBubbleDialAction) => {
    const next = [...cfg().radialActions];
    if (index < 0 || index >= next.length) return;
    next[index] = action;
    update({ radialActions: next });
  };

  const moveSlot = (index: number, delta: -1 | 1) => {
    const next = [...cfg().radialActions];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const open = expandedSlot();
    if (open === index) expandedSlot.set(target);
    else if (open === target) expandedSlot.set(index);
    update({ radialActions: next });
  };

  const toggleSlotVisible = (index: number) => {
    const cur = cfg().radialActions[index];
    if (!cur) return;
    if (cur !== "none") {
      hiddenMemory.update((prev) => ({ ...prev, [index]: cur }));
      setSlotAction(index, "none");
    } else {
      const restored = hiddenMemory()[index] ?? "refresh";
      hiddenMemory.update((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setSlotAction(index, restored);
    }
  };

  const addSlot = () => {
    if (!canAddSlot()) return;
    const used = new Set(cfg().radialActions);
    const candidate =
      PTILO_BUBBLE_DIAL_ACTIONS.find((a) => a.id !== "none" && !used.has(a.id))?.id ??
      "refresh";
    update({ radialActions: [...cfg().radialActions, candidate] });
  };

  const removeSlot = (index: number) => {
    if (!canRemoveSlot()) return;
    const next = cfg().radialActions.filter((_, i) => i !== index);
    if (expandedSlot() === index) expandedSlot.set(null);
    update({ radialActions: next });
  };

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID={`${prefix()}-customizer`}
        style={{ padding: 14, rowGap: 12 }}
      >
        {/* Header + Reset */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: c().onSurface }}>
              {props.title ?? "气泡工作区轮盘与底栏自定义"}
            </Text>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              {props.subtitle ??
                "选择气泡内是否使用悬浮轮盘，并自由增删与调整各气泡功能位置（最多 8 个扇叶）"}
            </Text>
          </View>
          {props.onReset ? (
            <Button
              testID={`${prefix()}-reset-btn`}
              variant="text"
              size="extraSmall"
              label="恢复默认"
              onPress={props.onReset}
            />
          ) : null}
        </View>

        {/* Live Summary Preview */}
        <Card variant="outlined" radius={14} containerColor="surfaceContainerLowest">
          <View testID={`${prefix()}-preview`} style={{ padding: 10, rowGap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
                {`实时预览 · ${placementLabel(cfg().placement)}`}
              </Text>
              <Badge
                inline
                label={`${activeSlots().length}/${cfg().radialActions.length} 扇叶 · ${clampNum(cfg().radius, 64, 148)}dp`}
                containerColor="secondaryContainer"
              />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 4,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: c().primaryContainer,
                }}
              >
                <VenireGlyph
                  name={ACTION_META_MAP[cfg().tapAction]?.glyph ?? "arrowBack"}
                  size={12}
                  color={c().onPrimaryContainer}
                />
                <Text style={{ fontSize: 11, fontWeight: "700", color: c().onPrimaryContainer }}>
                  {`轻点：${ACTION_META_MAP[cfg().tapAction]?.label ?? cfg().tapAction}`}
                </Text>
              </View>
              {activeSlots().map((actionId, idx) => {
                const meta = ACTION_META_MAP[actionId];
                return (
                  <View
                    key={`${actionId}_${idx}`}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: 4,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: c().surfaceContainerHigh,
                    }}
                  >
                    <VenireGlyph
                      name={meta?.glyph ?? "sparkle"}
                      size={11}
                      color={c().onSurfaceVariant}
                    />
                    <Text style={{ fontSize: 11, fontWeight: "600", color: c().onSurface }}>
                      {meta?.label ?? actionId}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </Card>

        {/* Placement Mode + Dial Toggle */}
        <View style={{ rowGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              气泡内使用悬浮轮盘
            </Text>
            <Switch
              testID={`${prefix()}-use-dial-switch`}
              checked={cfg().placement !== "bar"}
              onChange={(e) =>
                update({ placement: e.checked ? "dial" : "bar" })
              }
            />
          </View>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {BUBBLE_PLACEMENT_OPTIONS.map((opt) => (
              <ButtonGroupItem
                label={opt.label}
                selected={cfg().placement === opt.id}
                onPress={() => update({ placement: opt.id })}
              />
            ))}
          </ButtonGroup>
        </View>

        {/* Center Tap Action Binding */}
        <View style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
            中心按钮轻点动作
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {PTILO_BUBBLE_DIAL_ACTIONS.map((action) => {
              const selected = cfg().tapAction === action.id;
              return (
                <View
                  key={`tap_${action.id}`}
                  role="button"
                  onPress={() => update({ tapAction: action.id })}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 4,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: selected ? c().secondaryContainer : c().surfaceContainerHigh,
                  }}
                >
                  <VenireGlyph
                    name={action.glyph}
                    size={12}
                    color={selected ? c().onSecondaryContainer : c().onSurfaceVariant}
                  />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: selected ? "700" : "500",
                      color: selected ? c().onSecondaryContainer : c().onSurface,
                    }}
                  >
                    {action.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Dynamic 1..8 Radial Slots Editor */}
        <View style={{ rowGap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              {`轮盘扇叶槽位 (${cfg().radialActions.length}/${BUBBLE_DIAL_MAX_SLOTS})`}
            </Text>
            <Button
              testID={`${prefix()}-add-slot`}
              variant="tonal"
              size="extraSmall"
              label="+ 添加扇叶"
              disabled={!canAddSlot()}
              onPress={addSlot}
            />
          </View>
          {cfg().radialActions.map((slotAction, idx) => {
            const meta = ACTION_META_MAP[slotAction];
            const isHidden = slotAction === "none";
            const isOpen = expandedSlot() === idx;
            return (
              <Card
                key={`slot_${idx}`}
                variant="outlined"
                radius={12}
                containerColor={isHidden ? "surfaceContainerLowest" : "surfaceContainerLow"}
              >
                <View style={{ paddingHorizontal: 10, paddingVertical: 8, rowGap: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 6 }}>
                    <View
                      role="button"
                      onPress={() => expandedSlot.set(isOpen ? null : idx)}
                      style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", columnGap: 6 }}
                    >
                      <Badge inline label={`#${idx + 1}`} containerColor="secondaryContainer" />
                      <VenireGlyph
                        name={meta?.glyph ?? "close"}
                        size={14}
                        color={isHidden ? c().onSurfaceVariant : c().primary}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: isHidden ? c().onSurfaceVariant : c().onSurface,
                        }}
                      >
                        {meta?.label ?? slotAction}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 2 }}>
                      <Button
                        variant="text"
                        size="extraSmall"
                        label={isOpen ? "收起" : "更改"}
                        onPress={() => expandedSlot.set(isOpen ? null : idx)}
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label={isHidden ? "显示" : "隐藏"}
                        onPress={() => toggleSlotVisible(idx)}
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="↑"
                        disabled={idx === 0}
                        onPress={() => moveSlot(idx, -1)}
                      />
                      <Button
                        variant="text"
                        size="extraSmall"
                        label="↓"
                        disabled={idx === cfg().radialActions.length - 1}
                        onPress={() => moveSlot(idx, 1)}
                      />
                      {canRemoveSlot() ? (
                        <Button
                          variant="text"
                          size="extraSmall"
                          label="×"
                          onPress={() => removeSlot(idx)}
                        />
                      ) : null}
                    </View>
                  </View>
                  {isOpen ? (
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 }}>
                      {PTILO_BUBBLE_DIAL_ACTIONS.map((opt) => {
                        const active = slotAction === opt.id;
                        return (
                          <View
                            key={`slot_${idx}_${opt.id}`}
                            role="button"
                            onPress={() => {
                              setSlotAction(idx, opt.id);
                              expandedSlot.set(null);
                            }}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              columnGap: 4,
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 999,
                              backgroundColor: active ? c().primaryContainer : c().surfaceContainerHigh,
                            }}
                          >
                            <VenireGlyph
                              name={opt.glyph}
                              size={11}
                              color={active ? c().onPrimaryContainer : c().onSurfaceVariant}
                            />
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: active ? "700" : "500",
                                color: active ? c().onPrimaryContainer : c().onSurface,
                              }}
                            >
                              {opt.label}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>

        {/* Full Tuning Controls: Radius, Button Size, Long Press Delay, Haptics */}
        {props.showTuningControls !== false ? (
          <View style={{ rowGap: 10 }}>
            <View style={{ rowGap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>轮盘半径</Text>
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSurface }}>
                  {`${clampNum(cfg().radius, 64, 148)}dp`}
                </Text>
              </View>
              <Slider
                value={clampNum(cfg().radius, 64, 148)}
                min={64}
                max={148}
                step={4}
                size="extraSmall"
                accessibilityLabel={`轮盘半径，当前 ${clampNum(cfg().radius, 64, 148)}dp`}
                onChange={(e) => {
                  const raw = Array.isArray(e.value) ? e.value[0] : e.value;
                  update({ radius: clampNum(raw, 64, 148) });
                }}
              />
            </View>

            <View style={{ rowGap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>按钮尺寸</Text>
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSurface }}>
                  {`${clampNum(cfg().buttonSize, 40, 64)}dp`}
                </Text>
              </View>
              <Slider
                value={clampNum(cfg().buttonSize, 40, 64)}
                min={40}
                max={64}
                step={2}
                size="extraSmall"
                accessibilityLabel={`按钮尺寸，当前 ${clampNum(cfg().buttonSize, 40, 64)}dp`}
                onChange={(e) => {
                  const raw = Array.isArray(e.value) ? e.value[0] : e.value;
                  update({ buttonSize: clampNum(raw, 40, 64) });
                }}
              />
            </View>

            <View style={{ rowGap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>长按展开延迟</Text>
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSurface }}>
                  {`${clampNum(cfg().longPressDelayMs, 60, 320)}ms`}
                </Text>
              </View>
              <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                {BUBBLE_SENSITIVITY_PRESETS.map((preset) => (
                  <ButtonGroupItem
                    label={preset.label}
                    selected={Math.abs(cfg().longPressDelayMs - preset.ms) <= 20}
                    onPress={() => update({ longPressDelayMs: preset.ms })}
                  />
                ))}
              </ButtonGroup>
              <Slider
                value={clampNum(cfg().longPressDelayMs, 60, 320)}
                min={60}
                max={320}
                step={10}
                size="extraSmall"
                accessibilityLabel={`长按展开延迟，当前 ${clampNum(cfg().longPressDelayMs, 60, 320)}ms`}
                onChange={(e) => {
                  const raw = Array.isArray(e.value) ? e.value[0] : e.value;
                  update({ longPressDelayMs: clampNum(raw, 60, 320) });
                }}
              />
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: c().onSurface }}>触觉反馈</Text>
              <Switch
                testID={`${prefix()}-haptics-switch`}
                checked={cfg().hapticsEnabled}
                onChange={(e) => update({ hapticsEnabled: e.checked })}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

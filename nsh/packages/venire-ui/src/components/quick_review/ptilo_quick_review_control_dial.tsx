// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart
import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card, Chip, Divider, Icon } from "nsh-m3";
import {
  ARROW_BACK,
  ARROW_DOWNWARD,
  ARROW_FORWARD,
  ARROW_UPWARD,
  CHECK,
  CLOSE,
  GRID_VIEW,
  KEYBOARD_ARROW_DOWN,
  KEYBOARD_ARROW_UP,
  MORE_HORIZ,
  RADIO_BUTTON_UNCHECKED,
  SETTINGS,
  STAR,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  addDialRadialSlot,
  applyQuickReviewSensitivityPreset,
  computeDialSensitivityLabel,
  computeQuickReviewDialInwardAngles,
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  isQuickReviewDialMode,
  isQuickReviewRightAnchored,
  moveDialRadialSlot,
  moveDialSlotMemory,
  QUICK_REVIEW_BAR_DISPLAY_MODES,
  QUICK_REVIEW_DIAL_ACTIONS,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_MIN_RADIAL_SLOTS,
  QUICK_REVIEW_PLACEMENT_OPTIONS,
  QUICK_REVIEW_SENSITIVITY_PRESETS,
  quickReviewDialActionLabel,
  removeDialRadialSlot,
  resolveQuickReviewDialLayout,
  resolveQuickReviewDialPlacement,
  resolveQuickReviewSensitivityPreset,
  setDialCenterTapAction,
  toggleDialSlotVisibility,
  updateDialRadialSlot,
  updateDialTuning,
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewPresentationMode,
} from "./ptilo_quick_review_models";

export interface PtiloQuickReviewControlDialProps {
  readonly config?: PtiloQuickReviewControlConfig;
  readonly isPhone?: boolean;
  readonly enabled?: boolean;
  readonly hasActiveBatch?: boolean;
  readonly canGoPreviousBatch?: boolean;
  readonly bubbleCount?: number;
  readonly onDispatchAction?: (action: QuickReviewDialActionId) => void;
}

export interface PtiloQuickReviewControlDialCustomizerProps {
  readonly config?: PtiloQuickReviewControlConfig;
  readonly title?: string;
  readonly subtitle?: string;
  readonly showTuningControls?: boolean;
  readonly onChanged?: (next: PtiloQuickReviewControlConfig) => void;
  readonly onReset?: () => void;
}

export interface PtiloQuickReviewOptionsBodyProps {
  readonly config?: PtiloQuickReviewControlConfig;
  readonly presentation?: QuickReviewPresentationMode;
  readonly autoAdvance?: boolean;
  readonly autoEnterReview?: boolean;
  readonly busy?: boolean;
  readonly onPresentationChange?: (mode: QuickReviewPresentationMode) => void;
  readonly onAutoAdvanceChange?: (enabled: boolean) => void;
  readonly onAutoEnterReviewChange?: (enabled: boolean) => void;
  readonly onConfigChange?: (next: PtiloQuickReviewControlConfig) => void;
  readonly onResetConfig?: () => void;
  readonly onSave?: () => void;
  readonly onDismiss?: () => void;
}

function cycleNextAction(current: QuickReviewDialActionId): QuickReviewDialActionId {
  const idx = QUICK_REVIEW_DIAL_ACTIONS.findIndex((a) => a.storageKey === current);
  const nextIdx = (idx + 1) % QUICK_REVIEW_DIAL_ACTIONS.length;
  return QUICK_REVIEW_DIAL_ACTIONS[nextIdx]?.storageKey ?? "none";
}

function slotAngleLabel(index: number, angles: readonly number[]): string {
  const deg = Math.round(angles[index] ?? 0);
  if (angles.length <= 4) {
    if (index === 0) return `扇叶 1 · 水平 (${deg}°)`;
    if (index === 1) return `扇叶 2 · 斜向 (${deg}°)`;
    if (index === 2) return `扇叶 3 · 向上 (${deg}°)`;
    return `扇叶 ${index + 1} · 扩展 (${deg}°)`;
  }
  return `扇叶 ${index + 1} · ${deg}°`;
}

function dialCenterIcon(action: QuickReviewDialActionId): string {
  switch (action) {
    case "complete_batch":
      return CHECK;
    case "next_batch":
      return ARROW_FORWARD;
    case "previous_batch":
      return ARROW_BACK;
    case "end_batch":
      return CLOSE;
    case "open_bubbles":
      return RADIO_BUTTON_UNCHECKED;
    case "toggle_layout":
      return GRID_VIEW;
    case "open_settings":
      return SETTINGS;
    case "emoji_rating":
      return STAR;
    default:
      return CHECK;
  }
}

/**
 * Floating control dial / bottom action bar bound to `PtiloQuickReviewControlConfig`.
 * Supports all 6 `VenireControlDialPlacement` modes, dynamic 1..8 `radialActions`,
 * `none` hidden-slot filtering, `barDisplayMode`, and action availability gating.
 */
export function Tree_PtiloQuickReviewControlDial_build(
  props: PtiloQuickReviewControlDialProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const dialExpanded = signal(false);

  const config = () => props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const isPhone = () => Boolean(props.isPhone);
  const layout = () => resolveQuickReviewDialLayout(config(), isPhone());
  const avail = () => ({
    enabled: props.enabled ?? true,
    hasActiveBatch: props.hasActiveBatch ?? false,
    canGoPreviousBatch: props.canGoPreviousBatch ?? false,
  });

  return (
    <View
      testID="quick_review_control_dial_anchor"
      style={{
        width: "100%",
        flexDirection: "row",
        justifyContent: layout().justifyContent,
        pointerEvents: "box-none",
      }}
    >
      {layout().isDial ? (
        <View
          testID="quick_review_control_dial"
          accessibilityLabel={`快速回顾悬浮轮盘（停靠：${layout().placement}）`}
          style={{
            alignItems: layout().justifyContent === "flex-start" ? "flex-start" : "flex-end",
            rowGap: 8,
            maxWidth: "100%",
          }}
        >
          {dialExpanded() ? (
            <Card
              testID="quick_review_control_dial_petals"
              variant="filled"
              shape="extraLarge"
              containerColor="surfaceContainerHigh"
              accessibilityLabel="悬浮轮盘展开扇叶操作"
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 6,
                rowGap: 6,
                maxWidth: 340,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
              }}
            >
              {layout().slots.map((s) => {
                const isAvailable = isQuickReviewDialActionAvailable(s.action, avail());
                const fullLabel = quickReviewDialActionLabel(s.action);
                const badge =
                  s.action === "open_bubbles" && (props.bubbleCount ?? 0) > 0
                    ? ` (${props.bubbleCount})`
                    : "";
                return (
                  <Button
                    testID={`qr-dial-slot-${s.slot}`}
                    variant={s.slot === "tap" ? "filled" : "tonal"}
                    size="extraSmall"
                    label={`${fullLabel}${badge}`}
                    disabled={!isAvailable}
                    accessibilityLabel={`${fullLabel}${isAvailable ? "" : "（当前不可用）"}`}
                    onPress={() => {
                      dialExpanded.set(false);
                      props.onDispatchAction?.(s.action);
                    }}
                  />
                );
              })}
            </Card>
          ) : null}

          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View
              role="button"
              testID="qr-dial-expand-toggle"
              accessibilityLabel={dialExpanded() ? "收起悬浮轮盘扇叶" : "展开悬浮轮盘扇叶"}
              onPress={() => dialExpanded.update((v) => !v)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                borderCurve: "continuous",
                backgroundColor: scheme().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: scheme().outlineVariant,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                source={dialExpanded() ? CLOSE : MORE_HORIZ}
                size={18}
                color={scheme().onSurfaceVariant}
              />
            </View>

            <View style={{ position: "relative" }}>
              <View
                role="button"
                testID="qr-dial-center-fab"
                accessibilityLabel={quickReviewDialActionLabel(config().tapAction)}
                onPress={() => {
                  if (isQuickReviewDialActionAvailable(config().tapAction, avail())) {
                    props.onDispatchAction?.(config().tapAction);
                  }
                }}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 18,
                  borderCurve: "continuous",
                  backgroundColor: scheme().surfaceContainerHighest,
                  borderWidth: 1,
                  borderColor: scheme().outlineVariant,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: isQuickReviewDialActionAvailable(config().tapAction, avail()) ? 1 : 0.45,
                }}
              >
                <Icon
                  source={dialCenterIcon(config().tapAction)}
                  size={24}
                  color={scheme().onSurface}
                />
              </View>
              {(props.bubbleCount ?? 0) > 0 ? (
                <View style={{ position: "absolute", top: -4, right: -4, pointerEvents: "none" }}>
                  <Badge
                    inline={true}
                    label={String(props.bubbleCount)}
                    accessibilityLabel={`${props.bubbleCount} 个气泡`}
                    containerColor="primary"
                    contentColor="onPrimary"
                  />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      ) : (
        <Card
          testID="quick_review_control_dial"
          variant="filled"
          shape="extraLarge"
          containerColor="surfaceContainerHigh"
          accessibilityLabel={`快速回顾操作条（停靠：${layout().placement}）`}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 6,
            rowGap: 6,
            maxWidth: "100%",
          }}
        >
          {layout().slots.map((s) => {
            const isAvailable = isQuickReviewDialActionAvailable(s.action, avail());
            const fullLabel = quickReviewDialActionLabel(s.action);
            const displayLabel = layout().showIconOnly ? fullLabel.slice(0, 1) : fullLabel;
            const badge =
              s.action === "open_bubbles" && (props.bubbleCount ?? 0) > 0
                ? ` (${props.bubbleCount})`
                : "";
            return (
              <Button
                testID={`qr-dial-slot-${s.slot}`}
                variant={s.slot === "tap" ? "filled" : "tonal"}
                size="extraSmall"
                label={`${displayLabel}${badge}`}
                disabled={!isAvailable}
                accessibilityLabel={`${fullLabel}${isAvailable ? "" : "（当前不可用）"}`}
                onPress={() => props.onDispatchAction?.(s.action)}
              />
            );
          })}
        </Card>
      )}
    </View>
  );
}

/**
 * Full customizer card matching original `VenireControlDialCustomizerCard`:
 * - Toggle radial dial vs bottom bar
 * - All 6 placement presets + bar display mode
 * - Center tap action binding
 * - Dynamic 1..8 radial slots (bind action, reorder up/down, hide/show, add, remove)
 * - Radius / buttonSize / longPressDelayMs / hapticsEnabled tuning
 */
export function Tree__PtiloQuickReviewControlDialCustomizerState_build(
  props: PtiloQuickReviewControlDialCustomizerProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const config = props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const angles = computeQuickReviewDialInwardAngles(config.radialActions.length);
  const canAdd = config.radialActions.length < QUICK_REVIEW_MAX_RADIAL_SLOTS;
  const canRemove = config.radialActions.length > QUICK_REVIEW_MIN_RADIAL_SLOTS;
  const isDialOnPhone = isQuickReviewDialMode(config.placement, true);
  const activeCount = config.radialActions.filter((a) => a !== "none").length;
  const activePreset = resolveQuickReviewSensitivityPreset(config.longPressDelayMs);
  const expandedSlotIndex = signal<number | null>(null);
  const hiddenActionMemory = signal<Record<number, QuickReviewDialActionId>>({});

  const handleToggleSlotVisibility = (idx: number) => {
    const current = config.radialActions[idx];
    if (!current) return;
    if (current !== "none") {
      hiddenActionMemory.update((prev) => ({ ...prev, [idx]: current }));
      props.onChanged?.(toggleDialSlotVisibility(config, idx));
    } else {
      const remembered = hiddenActionMemory()[idx] ?? "open_settings";
      hiddenActionMemory.update((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
      props.onChanged?.(toggleDialSlotVisibility(config, idx, remembered));
    }
  };

  const handleMoveSlot = (idx: number, delta: number) => {
    hiddenActionMemory.update((prev) =>
      moveDialSlotMemory(prev, config.radialActions.length, idx, delta),
    );
    const open = expandedSlotIndex();
    if (open === idx) expandedSlotIndex.set(idx + delta);
    else if (open === idx + delta) expandedSlotIndex.set(idx);
    props.onChanged?.(moveDialRadialSlot(config, idx, delta));
  };

  return (
    <Card
      testID="qr-dial-customizer"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="悬浮轮盘与操控自定义"
      style={{ padding: 16, rowGap: 12 }}
    >
      {/* Header + Reset */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
            {props.title ?? "悬浮轮盘与操控自定义"}
          </Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {props.subtitle ?? "自定义是否启用轮盘、停靠位置、展开手感与最多 8 个扇叶按钮位置"}
          </Text>
        </View>
        {props.onReset ? (
          <Button
            testID="qr-dial-reset"
            variant="text"
            size="extraSmall"
            label="恢复默认"
            accessibilityLabel="恢复轮盘默认设置"
            onPress={props.onReset}
          />
        ) : null}
      </View>

      {/* Live summary preview */}
      <Card
        testID="qr-dial-preview"
        variant="filled"
        shape="medium"
        containerColor="surfaceContainerLowest"
        accessibilityLabel="轮盘实时预览"
        style={{ padding: 12, rowGap: 6 }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
            {`实时预览 · ${resolveQuickReviewDialPlacement(config.placement, true)}`}
          </Text>
          <Badge
            inline
            accessibilityLabel={`可见扇叶 ${activeCount} 个，半径 ${Math.round(config.radius)} dp`}
            label={`${activeCount} 扇叶 · R${Math.round(config.radius)}`}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
        </View>
        <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
          {`单击中心：${quickReviewDialActionLabel(config.tapAction)} · 按住 ${config.longPressDelayMs}ms 展开`}
        </Text>
      </Card>

      {/* Dial toggle + 6 placements */}
      <View style={{ rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
            操控形态与停靠位置
          </Text>
          <Chip
            variant="filter"
            testID="qr-dial-use-dial-switch"
            label="使用悬浮轮盘"
            selected={isDialOnPhone}
            accessibilityLabel="切换是否使用悬浮轮盘"
            onPress={() =>
              props.onChanged?.({
                ...config,
                placement: isDialOnPhone ? "bar_bottom_center" : "auto",
              })
            }
          />
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {QUICK_REVIEW_PLACEMENT_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              testID={`qr-dial-placement-${opt.id}`}
              label={opt.shortLabel}
              selected={config.placement === opt.id}
              accessibilityLabel={opt.label}
              onPress={() => props.onChanged?.({ ...config, placement: opt.id })}
            />
          ))}
        </View>
      </View>

      {/* Bar display mode */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
          操作条按钮显示模式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {QUICK_REVIEW_BAR_DISPLAY_MODES.map((m) => (
            <Chip
              variant="filter"
              testID={`qr-dial-bar-mode-${m.id}`}
              label={m.label}
              selected={config.barDisplayMode === m.id}
              accessibilityLabel={`操作条显示模式：${m.label}`}
              onPress={() => props.onChanged?.({ ...config, barDisplayMode: m.id })}
            />
          ))}
        </View>
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      {/* Center tap binding */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
          单击中心主动作
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {QUICK_REVIEW_DIAL_ACTIONS.map((a) => (
            <Chip
              variant="assist"
              testID={`qr-dial-tap-${a.storageKey}`}
              label={a.label}
              selected={config.tapAction === a.storageKey}
              accessibilityLabel={`将中心单击绑定为 ${a.label}`}
              onPress={() => props.onChanged?.(setDialCenterTapAction(config, a.storageKey))}
            />
          ))}
        </View>
      </View>

      {/* Dynamic radial slots (1..8) */}
      <View style={{ rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
            {`扇叶按钮与顺序（${config.radialActions.length}/${QUICK_REVIEW_MAX_RADIAL_SLOTS}）`}
          </Text>
          <Button
            testID="qr-dial-add-slot"
            variant="tonal"
            size="extraSmall"
            label="添加位置"
            disabled={!canAdd}
            accessibilityLabel="新增一个扇叶按钮位置"
            onPress={() => props.onChanged?.(addDialRadialSlot(config))}
          />
        </View>

        {config.radialActions.map((action, idx) => {
            const hidden = action === "none";
            const pickerOpen = expandedSlotIndex() === idx;
            return (
              <View style={{ rowGap: 4 }}>
                <View
                  testID={`qr-dial-slot-row-${idx}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flexWrap: "wrap",
                    columnGap: 6,
                    rowGap: 4,
                  }}
                >
                  <Text
                    style={{
                      flex: 1,
                      minWidth: 120,
                      fontSize: 12,
                      fontWeight: "600",
                      color: hidden ? scheme().onSurfaceVariant : scheme().onSurface,
                    }}
                  >
                    {slotAngleLabel(idx, angles)}
                  </Text>
                  <Button
                    testID={`qr-dial-slot-bind-${idx}`}
                    variant={hidden ? "outlined" : "tonal"}
                    size="extraSmall"
                    label={quickReviewDialActionLabel(action)}
                    trailingIcon={
                      <Icon
                        source={pickerOpen ? KEYBOARD_ARROW_UP : KEYBOARD_ARROW_DOWN}
                        size={14}
                      />
                    }
                    accessibilityLabel={`选择扇叶 ${idx + 1} 绑定动作`}
                    onPress={() => expandedSlotIndex.set(pickerOpen ? null : idx)}
                  />
                  <Button
                    testID={`qr-dial-slot-cycle-${idx}`}
                    variant="text"
                    size="extraSmall"
                    label="切换"
                    accessibilityLabel={`轮换扇叶 ${idx + 1} 绑定动作`}
                    onPress={() =>
                      props.onChanged?.(updateDialRadialSlot(config, idx, cycleNextAction(action)))
                    }
                  />
                  <Button
                    testID={`qr-dial-slot-vis-${idx}`}
                    variant="text"
                    size="extraSmall"
                    label={hidden ? "显示" : "隐藏"}
                    accessibilityLabel={hidden ? `显示扇叶 ${idx + 1}` : `隐藏扇叶 ${idx + 1}`}
                    onPress={() => handleToggleSlotVisibility(idx)}
                  />
                  <Button
                    testID={`qr-dial-slot-up-${idx}`}
                    variant="text"
                    size="extraSmall"
                    leadingIcon={<Icon source={ARROW_UPWARD} size={14} />}
                    disabled={idx === 0}
                    accessibilityLabel={`上移扇叶 ${idx + 1}`}
                    onPress={() => handleMoveSlot(idx, -1)}
                  />
                  <Button
                    testID={`qr-dial-slot-down-${idx}`}
                    variant="text"
                    size="extraSmall"
                    leadingIcon={<Icon source={ARROW_DOWNWARD} size={14} />}
                    disabled={idx >= config.radialActions.length - 1}
                    accessibilityLabel={`下移扇叶 ${idx + 1}`}
                    onPress={() => handleMoveSlot(idx, 1)}
                  />
                  <Button
                    testID={`qr-dial-slot-remove-${idx}`}
                    variant="text"
                    size="extraSmall"
                    leadingIcon={<Icon source={CLOSE} size={14} />}
                    disabled={!canRemove}
                    accessibilityLabel={`移除扇叶 ${idx + 1}`}
                    onPress={() => {
                      expandedSlotIndex.set(null);
                      props.onChanged?.(removeDialRadialSlot(config, idx));
                    }}
                  />
                </View>
                {pickerOpen ? (
                  <View
                    testID={`qr-dial-slot-picker-${idx}`}
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      columnGap: 6,
                      rowGap: 6,
                      paddingLeft: 8,
                      paddingVertical: 4,
                    }}
                  >
                    {QUICK_REVIEW_DIAL_ACTIONS.map((a) => (
                      <Chip
                        variant="filter"
                        testID={`qr-dial-slot-${idx}-pick-${a.storageKey}`}
                        label={a.label}
                        selected={action === a.storageKey}
                        accessibilityLabel={`将扇叶 ${idx + 1} 绑定为 ${a.label}`}
                        onPress={() => {
                          expandedSlotIndex.set(null);
                          props.onChanged?.(updateDialRadialSlot(config, idx, a.storageKey));
                        }}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            );
        })}
      </View>

      {/* Tuning controls */}
      {props.showTuningControls !== false ? (
        <View style={{ rowGap: 8 }}>
          <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
              轮盘手感、灵敏度与尺寸
            </Text>
            <Badge
              inline
              accessibilityLabel={`触发灵敏度 ${computeDialSensitivityLabel(config.longPressDelayMs)}`}
              label={computeDialSensitivityLabel(config.longPressDelayMs)}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            {QUICK_REVIEW_SENSITIVITY_PRESETS.map((p) => (
              <Chip
                variant="filter"
                testID={`qr-dial-sensitivity-${p.id}`}
                label={p.label}
                selected={activePreset === p.id}
                accessibilityLabel={`设置轮盘灵敏度为 ${p.label}`}
                onPress={() =>
                  props.onChanged?.(applyQuickReviewSensitivityPreset(config, p.id))
                }
              />
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
            <Badge
              inline
              accessibilityLabel={`半径 ${Math.round(config.radius)} dp`}
              label={`半径 ${Math.round(config.radius)}dp`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
            <Button
              testID="qr-dial-radius-dec"
              variant="text"
              size="extraSmall"
              label="-4"
              accessibilityLabel="减小展开半径"
              onPress={() =>
                props.onChanged?.(updateDialTuning(config, { radius: config.radius - 4 }))
              }
            />
            <Button
              testID="qr-dial-radius-inc"
              variant="text"
              size="extraSmall"
              label="+4"
              accessibilityLabel="增大展开半径"
              onPress={() =>
                props.onChanged?.(updateDialTuning(config, { radius: config.radius + 4 }))
              }
            />
            <Badge
              inline
              accessibilityLabel={`按键 ${Math.round(config.buttonSize)} dp`}
              label={`按键 ${Math.round(config.buttonSize)}dp`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
            <Button
              testID="qr-dial-size-dec"
              variant="text"
              size="extraSmall"
              label="-2"
              accessibilityLabel="减小按键尺寸"
              onPress={() =>
                props.onChanged?.(updateDialTuning(config, { buttonSize: config.buttonSize - 2 }))
              }
            />
            <Button
              testID="qr-dial-size-inc"
              variant="text"
              size="extraSmall"
              label="+2"
              accessibilityLabel="增大按键尺寸"
              onPress={() =>
                props.onChanged?.(updateDialTuning(config, { buttonSize: config.buttonSize + 2 }))
              }
            />
            <Badge
              inline
              accessibilityLabel={`长按延迟 ${config.longPressDelayMs} 毫秒`}
              label={`延迟 ${config.longPressDelayMs}ms`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
            <Button
              testID="qr-dial-delay-dec"
              variant="text"
              size="extraSmall"
              label="-20"
              accessibilityLabel="缩短长按延迟"
              onPress={() =>
                props.onChanged?.(
                  updateDialTuning(config, { longPressDelayMs: config.longPressDelayMs - 20 }),
                )
              }
            />
            <Button
              testID="qr-dial-delay-inc"
              variant="text"
              size="extraSmall"
              label="+20"
              accessibilityLabel="延长长按延迟"
              onPress={() =>
                props.onChanged?.(
                  updateDialTuning(config, { longPressDelayMs: config.longPressDelayMs + 20 }),
                )
              }
            />
            <Chip
              variant="filter"
              testID="qr-dial-haptics-toggle"
              label="触觉反馈"
              selected={config.hapticsEnabled}
              accessibilityLabel="切换轮盘触觉反馈"
              onPress={() =>
                props.onChanged?.(
                  updateDialTuning(config, { hapticsEnabled: !config.hapticsEnabled }),
                )
              }
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

/**
 * Unified options body combining presentation mode, auto-advance flags, and dial customizer.
 */
export function Tree__PtiloQuickReviewUnifiedOptionsBody_build(
  props: PtiloQuickReviewOptionsBodyProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const presentation = props.presentation ?? "masonry";
  const modes: readonly { readonly id: QuickReviewPresentationMode; readonly label: string }[] = [
    { id: "masonry", label: "瀑布流" },
    { id: "grid", label: "网格" },
    { id: "social", label: "信息流" },
    { id: "stack", label: "卡片栈" },
  ];

  return (
    <Scroll style={{ width: "100%" }}>
      <View
        testID="qr-options-sheet-body"
        accessibilityLabel="快速回顾选项面板"
        style={{ padding: 16, rowGap: 14 }}
      >
        <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
          视图与批次行为
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {modes.map((m) => (
            <Chip
              variant="filter"
              testID={`qr-presentation-${m.id}`}
              label={m.label}
              selected={presentation === m.id}
              accessibilityLabel={`切换为${m.label}视图`}
              onPress={() => props.onPresentationChange?.(m.id)}
            />
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          <Chip
            variant="filter"
            testID="qr-toggle-auto-advance"
            label="完成后自动下一批"
            selected={Boolean(props.autoAdvance)}
            accessibilityLabel="切换完成后自动进入下一批"
            onPress={() => props.onAutoAdvanceChange?.(!props.autoAdvance)}
          />
          <Chip
            variant="filter"
            testID="qr-toggle-auto-enter"
            label="打开页面自动开批"
            selected={props.autoEnterReview ?? true}
            accessibilityLabel="切换打开页面自动开始回顾"
            onPress={() => props.onAutoEnterReviewChange?.(!(props.autoEnterReview ?? true))}
          />
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        <Tree__PtiloQuickReviewControlDialCustomizerState_build
          config={props.config}
          title="底部轮盘与操控自定义"
          onChanged={props.onConfigChange}
          onReset={props.onResetConfig}
        />

        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          {props.onDismiss ? (
            <Button
              testID="qr-options-cancel"
              variant="text"
              size="small"
              label="取消"
              accessibilityLabel="关闭回顾设置"
              onPress={props.onDismiss}
            />
          ) : null}
          {props.onSave ? (
            <Button
              testID="qr-options-save"
              variant="filled"
              size="small"
              label="保存"
              disabled={Boolean(props.busy)}
              accessibilityLabel="保存回顾设置"
              onPress={props.onSave}
            />
          ) : null}
        </View>
      </View>
    </Scroll>
  );
}

/**
 * Adaptive options sheet container rendering the unified Quick Review options body.
 */
export function Tree_showPtiloQuickReviewOptionsSheet(
  props: PtiloQuickReviewOptionsBodyProps = {},
): JSX.Element {
  return (
    <Card
      testID="qr-options-sheet"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainer"
      accessibilityLabel="快速回顾设置面板"
      style={{ width: "100%", maxWidth: 560, overflow: "hidden" }}
    >
      <Tree__PtiloQuickReviewUnifiedOptionsBody_build {...props} />
    </Card>
  );
}

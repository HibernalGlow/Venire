// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  addDialRadialSlot,
  computeQuickReviewDialInwardAngles,
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  isQuickReviewDialMode,
  isQuickReviewRightAnchored,
  moveDialRadialSlot,
  QUICK_REVIEW_BAR_DISPLAY_MODES,
  QUICK_REVIEW_DIAL_ACTIONS,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_MIN_RADIAL_SLOTS,
  QUICK_REVIEW_PLACEMENT_OPTIONS,
  quickReviewDialActionLabel,
  removeDialRadialSlot,
  resolveQuickReviewDialPlacement,
  setDialCenterTapAction,
  toggleDialSlotVisibility,
  updateDialRadialSlot,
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

/**
 * Floating control dial / bottom action bar bound to `PtiloQuickReviewControlConfig`.
 * Supports all 6 `VenireControlDialPlacement` modes, dynamic 1..8 `radialActions`,
 * `none` hidden-slot filtering, `barDisplayMode`, and action availability gating.
 */
export function Tree_PtiloQuickReviewControlDial_build(
  props: PtiloQuickReviewControlDialProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const config = props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const isPhone = Boolean(props.isPhone);
  const placement = resolveQuickReviewDialPlacement(config.placement, isPhone);
  const isDial = isQuickReviewDialMode(config.placement, isPhone);
  const isRight = isQuickReviewRightAnchored(config.placement, isPhone);
  const avail = {
    enabled: props.enabled ?? true,
    hasActiveBatch: props.hasActiveBatch ?? false,
    canGoPreviousBatch: props.canGoPreviousBatch ?? false,
  };

  const orderedRadial = isDial && isRight
    ? [...config.radialActions].reverse()
    : config.radialActions;
  const visibleRadial = orderedRadial
    .map((action, idx) => ({ slot: `radial-${idx}`, action }))
    .filter((item) => item.action !== "none");

  const slots = [
    ...(config.tapAction !== "none" ? [{ slot: "tap", action: config.tapAction }] : []),
    ...visibleRadial,
  ];

  const justifyContent = isRight
    ? "flex-end"
    : placement === "bar_bottom_center"
      ? "center"
      : "flex-start";

  const showIconOnly = !isDial && config.barDisplayMode === "iconOnly";

  return (
    <View
      testID="quick_review_control_dial_anchor"
      style={{
        width: "100%",
        flexDirection: "row",
        justifyContent,
      }}
    >
      <Card
        testID="quick_review_control_dial"
        variant="filled"
        shape="extraLarge"
        containerColor="surfaceContainerHigh"
        accessibilityLabel={`快速回顾轮盘控制（停靠：${placement}）`}
        style={{
          paddingHorizontal: 12,
          paddingVertical: 8,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Each items={slots} key={(s) => `${s.slot}-${s.action}`}>
          {(s) => {
            const isAvailable = isQuickReviewDialActionAvailable(s.action, avail);
            const fullLabel = quickReviewDialActionLabel(s.action);
            const displayLabel = showIconOnly ? fullLabel.slice(0, 1) : fullLabel;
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
          }}
        </Each>
        <Badge
          inline
          accessibilityLabel={`停靠模式 ${placement}`}
          label={isDial ? `轮盘 · ${visibleRadial.length}扇叶` : placement}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
      </Card>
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
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const config = props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const angles = computeQuickReviewDialInwardAngles(config.radialActions.length);
  const canAdd = config.radialActions.length < QUICK_REVIEW_MAX_RADIAL_SLOTS;
  const canRemove = config.radialActions.length > QUICK_REVIEW_MIN_RADIAL_SLOTS;
  const isDialOnPhone = isQuickReviewDialMode(config.placement, true);
  const activeCount = config.radialActions.filter((a) => a !== "none").length;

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
          <Each items={QUICK_REVIEW_PLACEMENT_OPTIONS} key={(opt) => opt.id}>
            {(opt) => (
              <Chip
                variant="filter"
                testID={`qr-dial-placement-${opt.id}`}
                label={opt.shortLabel}
                selected={config.placement === opt.id}
                accessibilityLabel={opt.label}
                onPress={() => props.onChanged?.({ ...config, placement: opt.id })}
              />
            )}
          </Each>
        </View>
      </View>

      {/* Bar display mode */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
          操作条按钮显示模式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each items={QUICK_REVIEW_BAR_DISPLAY_MODES} key={(m) => m.id}>
            {(m) => (
              <Chip
                variant="filter"
                testID={`qr-dial-bar-mode-${m.id}`}
                label={m.label}
                selected={config.barDisplayMode === m.id}
                accessibilityLabel={`操作条显示模式：${m.label}`}
                onPress={() => props.onChanged?.({ ...config, barDisplayMode: m.id })}
              />
            )}
          </Each>
        </View>
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      {/* Center tap binding */}
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
          单击中心主动作
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each items={QUICK_REVIEW_DIAL_ACTIONS} key={(a) => a.storageKey}>
            {(a) => (
              <Chip
                variant="assist"
                testID={`qr-dial-tap-${a.storageKey}`}
                label={a.label}
                selected={config.tapAction === a.storageKey}
                accessibilityLabel={`将中心单击绑定为 ${a.label}`}
                onPress={() => props.onChanged?.(setDialCenterTapAction(config, a.storageKey))}
              />
            )}
          </Each>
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

        <Each items={config.radialActions} key={(action, idx) => `slot-${idx}-${action}`}>
          {(action, idx) => {
            const hidden = action === "none";
            return (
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
                  accessibilityLabel={`切换扇叶 ${idx + 1} 绑定动作`}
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
                  onPress={() => props.onChanged?.(toggleDialSlotVisibility(config, idx))}
                />
                <Button
                  testID={`qr-dial-slot-up-${idx}`}
                  variant="text"
                  size="extraSmall"
                  label="↑"
                  disabled={idx === 0}
                  accessibilityLabel={`上移扇叶 ${idx + 1}`}
                  onPress={() => props.onChanged?.(moveDialRadialSlot(config, idx, -1))}
                />
                <Button
                  testID={`qr-dial-slot-down-${idx}`}
                  variant="text"
                  size="extraSmall"
                  label="↓"
                  disabled={idx >= config.radialActions.length - 1}
                  accessibilityLabel={`下移扇叶 ${idx + 1}`}
                  onPress={() => props.onChanged?.(moveDialRadialSlot(config, idx, 1))}
                />
                <Button
                  testID={`qr-dial-slot-remove-${idx}`}
                  variant="text"
                  size="extraSmall"
                  label="×"
                  disabled={!canRemove}
                  accessibilityLabel={`移除扇叶 ${idx + 1}`}
                  onPress={() => props.onChanged?.(removeDialRadialSlot(config, idx))}
                />
              </View>
            );
          }}
        </Each>
      </View>

      {/* Tuning controls */}
      {props.showTuningControls !== false ? (
        <View style={{ rowGap: 8 }}>
          <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().onSurface }}>
            轮盘手感与尺寸
          </Text>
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
                props.onChanged?.({ ...config, radius: Math.max(72, config.radius - 4) })
              }
            />
            <Button
              testID="qr-dial-radius-inc"
              variant="text"
              size="extraSmall"
              label="+4"
              accessibilityLabel="增大展开半径"
              onPress={() =>
                props.onChanged?.({ ...config, radius: Math.min(128, config.radius + 4) })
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
                props.onChanged?.({ ...config, buttonSize: Math.max(42, config.buttonSize - 2) })
              }
            />
            <Button
              testID="qr-dial-size-inc"
              variant="text"
              size="extraSmall"
              label="+2"
              accessibilityLabel="增大按键尺寸"
              onPress={() =>
                props.onChanged?.({ ...config, buttonSize: Math.min(64, config.buttonSize + 2) })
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
                props.onChanged?.({
                  ...config,
                  longPressDelayMs: Math.max(60, config.longPressDelayMs - 20),
                })
              }
            />
            <Button
              testID="qr-dial-delay-inc"
              variant="text"
              size="extraSmall"
              label="+20"
              accessibilityLabel="延长长按延迟"
              onPress={() =>
                props.onChanged?.({
                  ...config,
                  longPressDelayMs: Math.min(400, config.longPressDelayMs + 20),
                })
              }
            />
            <Chip
              variant="filter"
              testID="qr-dial-haptics-toggle"
              label="触觉反馈"
              selected={config.hapticsEnabled}
              accessibilityLabel="切换轮盘触觉反馈"
              onPress={() =>
                props.onChanged?.({ ...config, hapticsEnabled: !config.hapticsEnabled })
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
): VNode {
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
          <Each items={modes} key={(m) => m.id}>
            {(m) => (
              <Chip
                variant="filter"
                testID={`qr-presentation-${m.id}`}
                label={m.label}
                selected={presentation === m.id}
                accessibilityLabel={`切换为${m.label}视图`}
                onPress={() => props.onPresentationChange?.(m.id)}
              />
            )}
          </Each>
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
): VNode {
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

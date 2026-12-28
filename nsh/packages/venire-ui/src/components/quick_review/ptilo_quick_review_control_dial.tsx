// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  QUICK_REVIEW_DIAL_ACTIONS,
  quickReviewDialActionLabel,
  resolveQuickReviewDialPlacement,
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewDialPlacement,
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
  readonly presentation?: "masonry" | "grid" | "social" | "stack";
  readonly autoAdvance?: boolean;
  readonly autoEnterReview?: boolean;
  readonly busy?: boolean;
  readonly onPresentationChange?: (mode: "masonry" | "grid" | "social" | "stack") => void;
  readonly onAutoAdvanceChange?: (enabled: boolean) => void;
  readonly onAutoEnterReviewChange?: (enabled: boolean) => void;
  readonly onConfigChange?: (next: PtiloQuickReviewControlConfig) => void;
  readonly onResetConfig?: () => void;
  readonly onSave?: () => void;
  readonly onDismiss?: () => void;
}

const PLACEMENT_OPTIONS: readonly { readonly id: QuickReviewDialPlacement; readonly label: string }[] = [
  { id: "auto", label: "自动" },
  { id: "bottom_bar", label: "底栏" },
  { id: "left_dial", label: "左轮盘" },
  { id: "right_dial", label: "右轮盘" },
];

/**
 * Floating control dial / bottom action bar bound to `PtiloQuickReviewControlConfig`.
 */
export function Tree_PtiloQuickReviewControlDial_build(
  props: PtiloQuickReviewControlDialProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const config = props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const placement = resolveQuickReviewDialPlacement(config.placement, Boolean(props.isPhone));
  const avail = {
    enabled: props.enabled ?? true,
    hasActiveBatch: props.hasActiveBatch ?? false,
    canGoPreviousBatch: props.canGoPreviousBatch ?? false,
  };
  const slots: readonly { readonly slot: string; readonly action: QuickReviewDialActionId }[] = [
    { slot: "tap", action: config.tapAction },
    { slot: "horizontal", action: config.horizontalAction },
    { slot: "diagonal", action: config.diagonalAction },
    { slot: "up", action: config.upAction },
    { slot: "extra", action: config.extraAction },
  ];

  return (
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
      <Each items={slots} key={(s) => s.slot}>
        {(s) => {
          const isAvailable = isQuickReviewDialActionAvailable(s.action, avail);
          const label = quickReviewDialActionLabel(s.action);
          const badge =
            s.action === "open_bubbles" && (props.bubbleCount ?? 0) > 0
              ? ` (${props.bubbleCount})`
              : "";
          return (
            <Button
              testID={`qr-dial-slot-${s.slot}`}
              variant={s.slot === "tap" ? "filled" : "tonal"}
              size="extraSmall"
              label={`${label}${badge}`}
              disabled={!isAvailable}
              accessibilityLabel={`${label}${isAvailable ? "" : "（当前不可用）"}`}
              onPress={() => props.onDispatchAction?.(s.action)}
            />
          );
        }}
      </Each>
      <Text style={{ fontSize: 10.5, color: scheme().onSurfaceVariant }}>
        {placement}
      </Text>
    </Card>
  );
}

/**
 * Customizer card for control dial placement and primary gesture bindings.
 */
export function Tree__PtiloQuickReviewControlDialCustomizerState_build(
  props: PtiloQuickReviewControlDialCustomizerProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const config = props.config ?? DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;

  return (
    <Card
      testID="qr-dial-customizer"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="悬浮轮盘与操控自定义"
      style={{ padding: 16, rowGap: 12 }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
            {props.title ?? "悬浮轮盘与操控自定义"}
          </Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {props.subtitle ?? "调整轮盘停靠位置、展开半径、按键大小与 5 个方向手势绑定"}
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

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each items={PLACEMENT_OPTIONS} key={(opt) => opt.id}>
          {(opt) => (
            <Chip
              variant="filter"
              testID={`qr-dial-placement-${opt.id}`}
              label={opt.label}
              selected={config.placement === opt.id}
              accessibilityLabel={`停靠位置 ${opt.label}`}
              onPress={() => props.onChanged?.({ ...config, placement: opt.id })}
            />
          )}
        </Each>
      </View>

      {props.showTuningControls !== false ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          <Badge
            inline
            accessibilityLabel={`半径 ${config.radius} dp`}
            label={`半径 ${config.radius}dp`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Badge
            inline
            accessibilityLabel={`按键 ${config.buttonSize} dp`}
            label={`按键 ${config.buttonSize}dp`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Badge
            inline
            accessibilityLabel={`长按延迟 ${config.longPressDelayMs} 毫秒`}
            label={`延迟 ${config.longPressDelayMs}ms`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
      ) : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each items={QUICK_REVIEW_DIAL_ACTIONS.slice(0, 5)} key={(a) => a.storageKey}>
          {(a) => (
            <Chip
              variant="assist"
              testID={`qr-dial-tap-${a.storageKey}`}
              label={`点击: ${a.label}`}
              selected={config.tapAction === a.storageKey}
              accessibilityLabel={`将点击手势绑定为 ${a.label}`}
              onPress={() => props.onChanged?.({ ...config, tapAction: a.storageKey })}
            />
          )}
        </Each>
      </View>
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
  const modes: readonly { readonly id: "masonry" | "grid" | "social" | "stack"; readonly label: string }[] = [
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

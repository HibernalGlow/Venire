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

export function Tree__PtiloBubbleControlDialCustomizerState_build(
  props: PtiloBubbleControlDialCustomizerProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const cfg = () => props.config ?? DEFAULT_PTILO_BUBBLE_CONTROL_CONFIG;
  const prefix = () => props.keyPrefix ?? "bubble_dial";
  const update = (patch: Partial<PtiloBubbleControlConfig>) =>
    props.onChanged?.({ ...cfg(), ...patch });

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID={`${prefix()}-customizer`}
        style={{ padding: 14, rowGap: 10 }}
      >
        <View style={{ rowGap: 2 }}>
          <Text
            style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface }}
          >
            {props.title ?? "气泡工作区轮盘与底栏自定义"}
          </Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            {props.subtitle ??
              "选择气泡内是否使用悬浮轮盘，并自由增删与调整各气泡功能位置（最多 8 个扇叶）"}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 12, color: c().onSurface }}>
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

        {props.showTuningControls !== false ? (
          <View style={{ rowGap: 6 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
                轮盘半径
              </Text>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: "700",
                  color: c().onSurface,
                }}
              >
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
        ) : null}

        {props.onReset ? (
          <View style={{ alignSelf: "flex-end" }}>
            <Button
              testID={`${prefix()}-reset-btn`}
              variant="text"
              size="extraSmall"
              label="恢复默认"
              onPress={props.onReset}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

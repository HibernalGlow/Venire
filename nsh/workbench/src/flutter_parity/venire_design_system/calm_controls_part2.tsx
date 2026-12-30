/**
 * Flutter -> NSH 1:1 parity (part 2) for `flutter/packages/venire_design_system/lib/src/calm/`:
 * - `calm_chips.dart`: `CalmSegmentedControl`, `CalmPillTabs`
 * - `calm_controls.dart`: `CalmSwitch`, `CalmTriState`, `CalmTriCheckbox`, `CalmRadioTile`, `CalmSlider`, `CalmDropdown`
 */
import { Text, View, signal, type JSX } from "nsh";
import { Slider, Switch, type SliderValue } from "nsh-m3";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  CALM_DESKTOP_METRICS,
  renderCalmIcon,
  useCalmPalette,
  withCalmAlpha,
  type CalmIconInput,
} from "./calm_controls";

// ---------------------------------------------------------------------------
// calm_chips.dart (CalmSegmentedControl, CalmPillTabs)
// ---------------------------------------------------------------------------

export interface CalmSegmentedOption<T> {
  readonly value: T;
  readonly label: string;
  readonly icon?: CalmIconInput;
}

export interface CalmSegmentedControlProps<T> {
  readonly options: readonly CalmSegmentedOption<T>[];
  readonly value: T;
  readonly onChanged: (value: T) => void;
  readonly testID?: string;
}

/** 轻盈胶囊分段控件（Segmented Control）。 */
export function CalmSegmentedControl<T>(props: CalmSegmentedControlProps<T>): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  return (
    <View
      testID={props.testID}
      style={{
        padding: 3,
        borderRadius: 999,
        backgroundColor: c.surface2,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
      }}
    >
      {props.options.map((opt, idx) => {
        const active = opt.value === props.value;
        return (
          <View
            role="button"
            accessibilityLabel={`切换到：${opt.label}`}
            accessibilityState={{ selected: active }}
            onPress={() => props.onChanged(opt.value)}
            style={{
              minHeight: m.chipHeight,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: active ? c.surface : "transparent",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
          >
            {renderCalmIcon(opt.icon, m.label + 2, active ? c.accent : c.text2)}
            <Text style={{ fontSize: m.label, fontWeight: active ? "600" : "400", color: active ? c.text : c.text2, lineHeight: m.label * 1.2 }}>
              {opt.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export interface CalmPillTabItem<T> {
  readonly value: T;
  readonly label: string;
  readonly count?: number | null;
}

export interface CalmPillTabsProps<T> {
  readonly items: readonly CalmPillTabItem<T>[];
  readonly value: T;
  readonly onChanged: (value: T) => void;
  readonly testID?: string;
}

/** 计数胶囊标签栏（Pill Tabs）。 */
export function CalmPillTabs<T>(props: CalmPillTabsProps<T>): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  return (
    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {props.items.map((item, idx) => {
        const active = item.value === props.value;
        const labelColor = active ? c.accent : c.text2;
        const countColor = withCalmAlpha(active ? c.accent : c.text3, 0.85);
        return (
          <View
            role="button"
            accessibilityLabel={item.count != null ? `${item.label}（${item.count}）` : item.label}
            accessibilityState={{ selected: active }}
            onPress={() => props.onChanged(item.value)}
            style={{
              minHeight: m.pillTabHeight,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: active ? c.accentSoft : "transparent",
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Text style={{ fontSize: m.bodyCompact, fontWeight: active ? "600" : "400", color: labelColor, lineHeight: m.bodyCompact * 1.2 }}>
              {item.label}
            </Text>
            {item.count != null ? (
              <Text style={{ fontSize: m.badge, fontWeight: "500", color: countColor, lineHeight: m.badge * 1.2, fontVariant: ["tabular-nums"] }}>
                {String(item.count)}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_controls.dart
// ---------------------------------------------------------------------------

export interface CalmSwitchProps {
  readonly value: boolean;
  readonly onChanged?: ((value: boolean) => void) | null;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/** 贴合 Calm 密度与色板的开关控件（复用 nsh-m3 `Switch`）。 */
export function CalmSwitch(props: CalmSwitchProps): JSX.Element {
  const m = CALM_DESKTOP_METRICS;
  return (
    <View testID={props.testID} style={{ width: m.switchWidth, height: m.switchHeight, justifyContent: "center", alignItems: "center" }}>
      <Switch
        checked={props.value}
        disabled={props.onChanged == null}
        accessibilityLabel={props.accessibilityLabel ?? "开关"}
        onChange={(e) => props.onChanged?.(e.checked)}
      />
    </View>
  );
}

/** 三态筛选状态：忽略 / 包含 / 排除（漫画标签筛选必备）。 */
export enum CalmTriState {
  none = "none",
  include = "include",
  exclude = "exclude",
}

function nextTriState(cur: CalmTriState): CalmTriState {
  if (cur === CalmTriState.none) return CalmTriState.include;
  if (cur === CalmTriState.include) return CalmTriState.exclude;
  return CalmTriState.none;
}

export interface CalmTriCheckboxProps {
  readonly label: string;
  readonly state: CalmTriState;
  readonly onChanged: (state: CalmTriState) => void;
  readonly includeLabel?: string;
  readonly excludeLabel?: string;
  readonly ignoreLabel?: string;
  readonly testID?: string;
}

/** 三态筛选复选行。 */
export function CalmTriCheckbox(props: CalmTriCheckboxProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const boxSize = 17;
  const isInclude = props.state === CalmTriState.include;
  const isExclude = props.state === CalmTriState.exclude;
  const boxBg = isInclude ? c.accent : isExclude ? c.dangerSoft : c.surface;
  const boxBorder = isInclude ? c.accent : isExclude ? withCalmAlpha(c.danger, 0.5) : c.borderStrong;
  const stateLabel = isInclude ? (props.includeLabel ?? "包含") : isExclude ? (props.excludeLabel ?? "排除") : (props.ignoreLabel ?? "忽略");
  const stateColor = isInclude ? c.accent : isExclude ? c.danger : c.text3;

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={`${props.label}，当前${stateLabel}，点击切换`}
      onPress={() => props.onChanged(nextTriState(props.state))}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: m.controlTileVPadding,
        borderRadius: 10,
        backgroundColor: c.bg,
        gap: 9,
      }}
    >
      <View
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 5,
          backgroundColor: boxBg,
          borderWidth: 1.2,
          borderColor: boxBorder,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isInclude ? <VenireGlyph name="check" size={boxSize * 0.72} color={() => c.accentFg} /> : null}
        {isExclude ? <View style={{ width: boxSize * 0.56, height: 1.8, borderRadius: 1, backgroundColor: c.danger }} /> : null}
      </View>
      <Text style={{ flex: 1, fontSize: m.bodyCompact, color: c.text }}>{props.label}</Text>
      <Text style={{ fontSize: m.micro, color: stateColor, fontWeight: props.state === CalmTriState.none ? "400" : "500" }}>
        {stateLabel}
      </Text>
    </View>
  );
}

export interface CalmRadioTileProps<T> {
  readonly label: string;
  readonly value: T;
  readonly groupValue: T;
  readonly onChanged: (value: T) => void;
  readonly testID?: string;
}

/** 轻盈单选行。 */
export function CalmRadioTile<T>(props: CalmRadioTileProps<T>): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const selected = props.value === props.groupValue;
  const outerSize = 16;

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={`单选项：${props.label}`}
      accessibilityState={{ selected }}
      onPress={() => props.onChanged(props.value)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: m.controlTileVPadding,
        borderRadius: 10,
        backgroundColor: selected ? c.accentSoft : c.bg,
        gap: 9,
      }}
    >
      <View
        style={{
          width: outerSize,
          height: outerSize,
          borderRadius: outerSize / 2,
          borderWidth: selected ? 1.8 : 1.3,
          borderColor: selected ? c.accent : c.borderStrong,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {selected ? (
          <View style={{ width: outerSize * 0.5, height: outerSize * 0.5, borderRadius: outerSize * 0.25, backgroundColor: c.accent }} />
        ) : null}
      </View>
      <Text style={{ flex: 1, fontSize: m.bodyCompact, fontWeight: selected ? "500" : "400", color: selected ? c.accent : c.text }}>
        {props.label}
      </Text>
    </View>
  );
}

export interface CalmSliderProps {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChanged: (value: number) => void;
  readonly divisions?: number | null;
  readonly label?: string;
  readonly valueText?: string;
  readonly testID?: string;
}

/** 轻盈滑块控件（带标签与右侧等宽数值，复用 nsh-m3 `Slider`）。 */
export function CalmSlider(props: CalmSliderProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const clamped = Math.max(props.min, Math.min(props.max, props.value));
  const step = props.divisions && props.divisions > 0 ? (props.max - props.min) / props.divisions : 0;

  return (
    <View testID={props.testID} style={{ gap: 2 }}>
      {props.label != null || props.valueText != null ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {props.label != null ? <Text style={{ fontSize: m.label, color: c.text2 }}>{props.label}</Text> : <View style={{ width: 0 }} />}
          {props.valueText != null ? (
            <Text style={{ fontSize: m.label, fontWeight: "600", color: c.text, fontVariant: ["tabular-nums"] }}>
              {props.valueText}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Slider
        value={clamped}
        min={props.min}
        max={props.max}
        step={step}
        ticks={Boolean(props.divisions && props.divisions > 0)}
        accessibilityLabel={props.label ?? "滑块"}
        onChange={(e: { value: SliderValue }) => {
          const nextVal = Array.isArray(e.value) ? e.value[0] : e.value;
          props.onChanged(Math.max(props.min, Math.min(props.max, nextVal)));
        }}
      />
    </View>
  );
}

export interface CalmDropdownItem<T> {
  readonly value: T;
  readonly label: string;
  readonly meta?: string | null;
}

export interface CalmDropdownProps<T> {
  readonly value: T;
  readonly items: readonly CalmDropdownItem<T>[];
  readonly onChanged: (value: T) => void;
  readonly testID?: string;
}

/** WinUI / Fluent 风格轻盈下拉选择器（选中项左侧 3px 垂直居中主色竖条，无对勾）。 */
export function CalmDropdown<T>(props: CalmDropdownProps<T>): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const open = signal(false);
  const current = props.items.find((item) => item.value === props.value) ?? props.items[0];

  return (
    <View testID={props.testID} style={{ gap: 6 }}>
      <View
        role="button"
        accessibilityLabel={`下拉选择：${current ? current.label : "未选择"}`}
        accessibilityState={{ expanded: open() }}
        onPress={() => open.update((v) => !v)}
        style={{
          minHeight: m.inputHeight,
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: open() ? c.surfaceHover : c.surface2,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, fontSize: m.bodyLarge, fontWeight: "500", color: c.text }}>{current ? current.label : ""}</Text>
        <VenireGlyph name={open() ? "chevronUp" : "chevronDown"} size={16} color={() => c.text3} />
      </View>

      {open() ? (
        <View style={{ padding: 6, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, gap: 2 }}>
          {props.items.map((item, idx) => {
            const selected = item.value === props.value;
            return (
              <View
                role="button"
                accessibilityLabel={`选择选项：${item.label}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  props.onChanged(item.value);
                  open.set(false);
                }}
                style={{
                  minHeight: m.inputHeight,
                  borderRadius: 11,
                  backgroundColor: selected ? c.accentSoft : "transparent",
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  position: "relative",
                }}
              >
                {selected ? (
                  <View style={{ position: "absolute", left: 5, width: 3, height: 16, borderRadius: 999, backgroundColor: c.accent }} />
                ) : null}
                <Text style={{ flex: 1, fontSize: m.bodyCompact, fontWeight: selected ? "600" : "400", color: selected ? c.accent : c.text }}>
                  {item.label}
                </Text>
                {item.meta != null ? <Text style={{ fontSize: m.micro, color: c.text3 }}>{item.meta}</Text> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

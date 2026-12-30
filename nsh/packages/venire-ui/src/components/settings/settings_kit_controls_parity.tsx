/**
 * Flutter -> NSH 1:1 parity implementations for `flutter/packages/venire_settings_kit/lib/src/`:
 * `venire_settings_compact_controls.dart`, `venire_settings_controls.dart`,
 * `venire_setting_widget.dart`, `venire_settings_mode_switcher.dart`, `venire_settings_wide_slot.dart`.
 */

import { ScrollView, Text, View, createSignal } from "nsh";
import { VENIRE_ENERGY_SURFACES, VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";

export type VenireConnectedButtonDisplayMode = "expanded" | "compact" | "iconOnly";
export type VenireWidgetPresentation = "native" | "widget";
export type VenireWidgetChromeMode = "header" | "minimal" | "none";
export type VenireWidgetAccentRole = "primary" | "secondary" | "tertiary" | "neutral";

interface Palette {
  cardBg: string;
  cardBorder?: string;
  surfaceHighest: string;
  outlineVariant: string;
  onSurface: string;
  onSurfaceVariant: string;
  primary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  surface: string;
}

function resolvePalette(isDark = false, isEnergy = false): Palette {
  const m3 = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const energy = isDark ? VENIRE_ENERGY_SURFACES.dark : VENIRE_ENERGY_SURFACES.light;
  return {
    cardBg: isEnergy ? (isDark ? "#0D0E10" : "#FFFFFF") : m3.surfaceContainer,
    cardBorder: isEnergy ? energy.outlineHairline : undefined,
    surfaceHighest: isEnergy ? energy.surfaceHigh : m3.surfaceHighest,
    outlineVariant: isEnergy ? energy.outlineHairline : m3.borderHex,
    onSurface: isEnergy ? energy.neutralInk : m3.onSurface,
    onSurfaceVariant: isDark ? "#C4C8BA" : "#44483E",
    primary: isEnergy ? "#3186FF" : m3.primary,
    primaryContainer: isEnergy ? (isDark ? "#142645" : "#DCEAFF") : m3.primaryContainer,
    onPrimaryContainer: isEnergy ? (isDark ? "#D4E6FF" : "#0F2F63") : m3.onPrimaryContainer,
    surface: isEnergy ? energy.canvas : m3.canvas,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// 1. venire_settings_compact_controls.dart

export interface VenireExpressiveToggleChipProps {
  readonly label?: string;
  readonly selected: boolean;
  readonly onTap?: () => void;
  readonly leading?: unknown;
  readonly glyph?: string;
  readonly icon?: string;
  readonly activeColor?: string;
  readonly accentColor?: string;
  readonly enabled?: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireExpressiveToggleChip(props: VenireExpressiveToggleChipProps) {
  const enabled = props.enabled ?? true;
  const p = resolvePalette(props.isDark, props.isEnergy);
  const accent = props.activeColor ?? props.accentColor ?? p.primary;
  const hasLabel = Boolean(props.label && props.label.length > 0);
  const iconColor = props.selected ? accent : p.onSurfaceVariant;
  const bg = props.selected ? withAlpha(accent, 0.18) : withAlpha(p.surfaceHighest, 0.52);
  const border = props.selected ? withAlpha(accent, 0.72) : withAlpha(p.outlineVariant, 0.42);
  const glyphText = props.glyph ?? props.icon;

  return (
    <View
      role="button"
      accessibilityLabel={props.label ? `切换${props.label}` : "切换选项"}
      accessibilityState={{ checked: props.selected, disabled: !enabled }}
      onPress={enabled && props.onTap ? props.onTap : undefined}
      style={{
        opacity: enabled ? 1 : 0.48,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: props.selected ? 13 : 999,
        backgroundColor: bg,
        borderWidth: props.selected ? 1.3 : 1,
        borderColor: border,
      }}
    >
      {props.leading ? (
        <View style={{ marginRight: hasLabel ? 5 : 0 }}>{props.leading as never}</View>
      ) : glyphText ? (
        <Text style={{ fontSize: 13, color: iconColor, marginRight: hasLabel ? 5 : 0 }}>{glyphText}</Text>
      ) : null}
      {hasLabel ? (
        <Text style={{ fontSize: 12, fontWeight: props.selected ? "700" : "500", color: props.selected ? p.onSurface : p.onSurfaceVariant, flexShrink: 1 }}>
          {props.label}
        </Text>
      ) : null}
      {props.selected ? <Text style={{ fontSize: 12, fontWeight: "700", color: accent, marginLeft: 5 }}>✓</Text> : null}
    </View>
  );
}

export interface VenireExpressiveScrubPillProps {
  readonly label: string;
  readonly valueText: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly divisions: number;
  readonly onChanged: (value: number) => void;
  readonly leading?: unknown;
  readonly accentColor?: string;
  readonly height?: number;
  readonly enabled?: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireExpressiveScrubPill(props: VenireExpressiveScrubPillProps) {
  const [dragging, setDragging] = createSignal(false);
  const [trackWidth, setTrackWidth] = createSignal(220);
  const enabled = props.enabled ?? true;
  const height = props.height ?? 36;
  const p = resolvePalette(props.isDark, props.isEnergy);
  const accent = enabled ? (props.accentColor ?? p.primary) : p.onSurfaceVariant;
  const range = props.max - props.min;
  const fraction = range <= 0 ? 0 : clamp((props.value - props.min) / range, 0, 1);
  const width = trackWidth();
  const fillWidth = clamp(width * fraction, 0, width);
  const showDots = props.divisions > 0 && props.divisions <= 14;

  const updateFromDx = (dx: number) => {
    if (!enabled || width <= 0 || range <= 0) return;
    const raw = clamp(dx / width, 0, 1);
    const snapped = props.divisions > 0 ? Math.round(raw * props.divisions) / props.divisions : raw;
    const next = props.min + snapped * range;
    if (Math.abs(next - props.value) > 1e-6) props.onChanged(next);
  };

  const stepBy = (dir: -1 | 1) => {
    if (!enabled || range <= 0) return;
    const step = props.divisions > 0 ? range / props.divisions : range * 0.1;
    const next = clamp(props.value + dir * step, props.min, props.max);
    if (Math.abs(next - props.value) > 1e-6) props.onChanged(next);
  };

  return (
    <View
      accessibilityLabel={`${props.label}，当前值 ${props.valueText}`}
      style={{
        opacity: enabled ? 1 : 0.48,
        height,
        borderRadius: dragging() ? 14 : 11,
        backgroundColor: withAlpha(p.surfaceHighest, 0.54),
        borderWidth: dragging() ? 1.4 : 1,
        borderColor: dragging() ? withAlpha(accent, 0.85) : withAlpha(p.outlineVariant, 0.4),
        overflow: "hidden",
        justifyContent: "center",
      }}
      onLayout={(e: { nativeEvent?: { layout?: { width?: number } } }) => {
        const w = e?.nativeEvent?.layout?.width;
        if (typeof w === "number" && w > 0) setTrackWidth(w);
      }}
      onPress={(e: { nativeEvent?: { locationX?: number } }) => {
        const x = e?.nativeEvent?.locationX;
        if (typeof x === "number") updateFromDx(x);
      }}
      onPointerDown={() => {
        if (enabled) setDragging(true);
      }}
      onPointerUp={() => setDragging(false)}
    >
      <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: fillWidth, backgroundColor: withAlpha(accent, dragging() ? 0.3 : 0.2) }} />
      <View style={{ position: "absolute", left: clamp(fillWidth - 4, 3, Math.max(3, width - 7)), top: 7, bottom: 7, width: 3, borderRadius: 999, backgroundColor: withAlpha(accent, fraction > 0.001 || dragging() ? 0.9 : 0.38) }} />
      {showDots ? (
        <View style={{ position: "absolute", left: 10, right: 10, bottom: 3, flexDirection: "row", justifyContent: "space-between" }}>
          {Array.from({ length: props.divisions + 1 }, (_, i) => (
            <View
              key={`dot-${i}`}
              style={{
                width: 2.2,
                height: 2.2,
                borderRadius: 999,
                backgroundColor: i / props.divisions <= fraction + 0.001 ? withAlpha(accent, 0.55) : withAlpha(p.onSurfaceVariant, 0.24),
              }}
            />
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, gap: 6 }}>
        {props.leading ? <View>{props.leading as never}</View> : null}
        <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: p.onSurface }}>{props.label}</Text>
        <View role="button" accessibilityLabel={`减少${props.label}`} onPress={() => stepBy(-1)} style={{ paddingHorizontal: 4, paddingVertical: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: p.onSurfaceVariant }}>−</Text>
        </View>
        <View style={{ paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 999, backgroundColor: withAlpha(p.surface, 0.78) }}>
          <Text style={{ fontSize: 11, fontWeight: "800", color: accent }}>{props.valueText}</Text>
        </View>
        <View role="button" accessibilityLabel={`增加${props.label}`} onPress={() => stepBy(1)} style={{ paddingHorizontal: 4, paddingVertical: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: p.onSurfaceVariant }}>+</Text>
        </View>
      </View>
    </View>
  );
}

export interface VenireCompactBentoRowProps {
  readonly left: unknown;
  readonly right: unknown;
  readonly breakpoint?: number;
  readonly spacing?: number;
  readonly width?: number;
}

export function VenireCompactBentoRow(props: VenireCompactBentoRowProps) {
  const breakpoint = props.breakpoint ?? 560;
  const [measuredWidth, setMeasuredWidth] = createSignal(props.width ?? breakpoint);
  const isWide = (props.width ?? measuredWidth()) >= breakpoint;

  return (
    <View
      onLayout={(e: { nativeEvent?: { layout?: { width?: number } } }) => {
        const w = e?.nativeEvent?.layout?.width;
        if (typeof w === "number" && w > 0) setMeasuredWidth(w);
      }}
      style={{ flexDirection: isWide ? "row" : "column", alignItems: isWide ? "flex-start" : "stretch", gap: props.spacing ?? 10 }}
    >
      <View style={isWide ? { flex: 1 } : undefined}>{props.left as never}</View>
      <View style={isWide ? { flex: 1 } : undefined}>{props.right as never}</View>
    </View>
  );
}

// 2. venire_settings_controls.dart

export interface VenireSettingSummaryChipProps {
  readonly text: string;
  readonly emphasized?: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingSummaryChip(props: VenireSettingSummaryChipProps) {
  const p = resolvePalette(props.isDark, props.isEnergy);
  const emphasized = props.emphasized ?? false;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999, backgroundColor: emphasized ? withAlpha(p.primaryContainer, 0.78) : withAlpha(p.surfaceHighest, 0.9) }}>
      <Text style={{ fontSize: 11, fontWeight: "700", color: emphasized ? p.onPrimaryContainer : p.onSurfaceVariant }}>{props.text}</Text>
    </View>
  );
}

export interface VenireSettingSliderCardProps {
  readonly label: string;
  readonly valueText: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChanged: (value: number) => void;
  readonly divisions?: number;
  readonly leadingIcon?: string;
  readonly trailing?: unknown;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingSliderCard(props: VenireSettingSliderCardProps) {
  const p = resolvePalette(props.isDark, props.isEnergy);
  return (
    <View style={{ borderRadius: 20, backgroundColor: p.cardBg, borderWidth: p.cardBorder ? 1 : 0, borderColor: p.cardBorder, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10, gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {props.leadingIcon ? <Text style={{ fontSize: 16, color: p.primary }}>{props.leadingIcon}</Text> : null}
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: p.onSurface }}>{props.label}</Text>
        {props.trailing ? <View>{props.trailing as never}</View> : null}
        <VenireSettingSummaryChip text={props.valueText} emphasized isDark={props.isDark} isEnergy={props.isEnergy} />
      </View>
      <VenireExpressiveScrubPill
        label={props.label}
        valueText={props.valueText}
        value={clamp(props.value, props.min, props.max)}
        min={props.min}
        max={props.max}
        divisions={props.divisions && props.divisions > 0 ? props.divisions : 0}
        onChanged={props.onChanged}
        height={32}
        isDark={props.isDark}
        isEnergy={props.isEnergy}
      />
    </View>
  );
}

export interface VenireSettingSegmentedTabsProps {
  readonly labels: readonly string[];
  readonly selectedIndex: number;
  readonly onSelect: (index: number) => void;
  readonly icons?: readonly (string | undefined)[];
  readonly glyphs?: readonly (string | undefined)[];
  readonly displayMode?: VenireConnectedButtonDisplayMode;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingSegmentedTabs(props: VenireSettingSegmentedTabsProps) {
  const p = resolvePalette(props.isDark, props.isEnergy);
  const iconOnly = props.displayMode === "iconOnly";
  const count = props.labels.length;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
      {props.labels.map((label, i) => {
        const selected = i === props.selectedIndex;
        const icon = props.glyphs?.[i] ?? props.icons?.[i];
        const leftRound = selected || i === 0 ? 999 : 6;
        const rightRound = selected || i === count - 1 ? 999 : 6;
        return (
          <View
            key={`seg-${i}-${label}`}
            role="button"
            accessibilityLabel={`选择${label}`}
            accessibilityState={{ selected }}
            onPress={() => props.onSelect(i)}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 7,
              backgroundColor: selected ? p.primaryContainer : p.surfaceHighest,
              borderTopLeftRadius: leftRound,
              borderBottomLeftRadius: leftRound,
              borderTopRightRadius: rightRound,
              borderBottomRightRadius: rightRound,
            }}
          >
            {icon ? <Text style={{ fontSize: 13, color: selected ? p.onPrimaryContainer : p.onSurfaceVariant }}>{icon}</Text> : null}
            {!iconOnly ? (
              <Text style={{ fontSize: 12, fontWeight: selected ? "700" : "500", color: selected ? p.onPrimaryContainer : p.onSurfaceVariant, flexShrink: 1 }}>
                {label}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export interface VenireSettingOptionCardProps<T> {
  readonly label: string;
  readonly selected: T;
  readonly options: readonly (readonly [T, string])[];
  readonly onSelected: (value: T) => void;
  readonly optionIconBuilder?: (value: T) => unknown;
  readonly displayMode?: VenireConnectedButtonDisplayMode;
  readonly leadingIcon?: string;
  readonly subtitle?: string;
  readonly expand?: boolean;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingOptionCard<T>(props: VenireSettingOptionCardProps<T>) {
  const p = resolvePalette(props.isDark, props.isEnergy);
  const expand = props.expand ?? true;
  const selectedIndex = Math.max(0, props.options.findIndex(([v]) => v === props.selected));

  return (
    <View style={{ borderRadius: 20, backgroundColor: p.cardBg, borderWidth: p.cardBorder ? 1 : 0, borderColor: p.cardBorder, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {props.leadingIcon ? <Text style={{ fontSize: 16, color: p.primary }}>{props.leadingIcon}</Text> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: p.onSurface }}>{props.label}</Text>
          {props.subtitle ? <Text style={{ fontSize: 11, color: p.onSurfaceVariant }}>{props.subtitle}</Text> : null}
        </View>
      </View>
      {expand ? (
        <VenireSettingSegmentedTabs
          labels={props.options.map(([, title]) => title)}
          selectedIndex={selectedIndex}
          displayMode={props.displayMode}
          isDark={props.isDark}
          isEnergy={props.isEnergy}
          onSelect={(i) => {
            const opt = props.options[i];
            if (opt) props.onSelected(opt[0]);
          }}
        />
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {props.options.map(([value, title], i) => (
            <VenireExpressiveToggleChip
              key={`opt-${i}-${title}`}
              label={title}
              selected={value === props.selected}
              leading={props.optionIconBuilder?.(value)}
              isDark={props.isDark}
              isEnergy={props.isEnergy}
              onTap={() => props.onSelected(value)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// 3. venire_setting_widget.dart

export class VenireSettingWidgetStrings {
  readonly onLabel: string;
  readonly offLabel: string;
  readonly openInSettingsTooltip: string;
  readonly nativeModeLabel: string;
  readonly widgetModeLabel: string;

  constructor(init?: Partial<VenireSettingWidgetStrings>) {
    this.onLabel = init?.onLabel ?? "已开启";
    this.offLabel = init?.offLabel ?? "已关闭";
    this.openInSettingsTooltip = init?.openInSettingsTooltip ?? "在设置中打开";
    this.nativeModeLabel = init?.nativeModeLabel ?? "原样";
    this.widgetModeLabel = init?.widgetModeLabel ?? "小组件";
  }
}

export interface VenireSettingWidgetChoiceOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string;
}

export interface VenireSettingWidgetChoiceSpec {
  readonly value: string;
  readonly options: readonly VenireSettingWidgetChoiceOption[];
  readonly onChanged: (value: string) => void;
}

export interface VenireSettingWidgetSliderSpec {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChanged: (value: number) => void;
  readonly divisions?: number;
  readonly formattedValue: () => string;
}

export interface VenireSettingWidgetScope {
  readonly id: string;
  readonly presentation: VenireWidgetPresentation;
  readonly chromeMode: VenireWidgetChromeMode;
  readonly isEditing: boolean;
  readonly isCompact: boolean;
}

export interface VenireSettingWidgetEntry {
  readonly id: string;
  readonly label: string;
  readonly subtitle?: string;
  readonly sectionLabel?: string;
  readonly icon: string;
  readonly visible?: boolean;
  readonly onVisibleChanged?: (next: boolean) => void;
  readonly editorBuilder: () => unknown;
  readonly widgetBuilder?: (scope: VenireSettingWidgetScope) => unknown;
  readonly choiceSpec?: VenireSettingWidgetChoiceSpec;
  readonly sliderSpec?: VenireSettingWidgetSliderSpec;
  readonly onOpenInSettings?: () => void;
}

export interface VenireSettingWidgetProps {
  readonly entry: VenireSettingWidgetEntry;
  readonly scope: VenireSettingWidgetScope;
  readonly editControls: unknown;
  readonly accentRole?: VenireWidgetAccentRole;
  readonly strings?: VenireSettingWidgetStrings;
  readonly onOpenEntry?: () => void;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingWidget(props: VenireSettingWidgetProps) {
  const { entry, scope } = props;
  const strings = props.strings ?? new VenireSettingWidgetStrings();
  const p = resolvePalette(props.isDark, props.isEnergy);
  const openCallback = props.onOpenEntry ?? entry.onOpenInSettings;
  const hasSwitch = typeof entry.visible === "boolean" && Boolean(entry.onVisibleChanged);

  const renderToggle = (value: boolean, onChanged: (next: boolean) => void) => (
    <View
      role="button"
      accessibilityLabel={`切换${entry.label}`}
      accessibilityState={{ checked: value, disabled: scope.isEditing }}
      onPress={scope.isEditing ? undefined : () => onChanged(!value)}
      style={{ width: 42, height: 24, borderRadius: 999, padding: 3, justifyContent: "center", alignItems: value ? "flex-end" : "flex-start", backgroundColor: value ? p.primary : p.surfaceHighest }}
    >
      <View style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: value ? p.surface : p.onSurfaceVariant }} />
    </View>
  );

  const renderNativeBody = () => (
    <ScrollView style={{ paddingHorizontal: 2, paddingVertical: 2 }}>
      <View style={{ gap: 6 }}>
        {scope.chromeMode !== "header" ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 15, color: p.primary }}>{entry.icon}</Text>
            <Text style={{ flex: 1, fontSize: 13, fontWeight: "700", color: p.onSurface }}>{entry.label}</Text>
            {hasSwitch && entry.onVisibleChanged ? renderToggle(entry.visible!, entry.onVisibleChanged) : null}
          </View>
        ) : hasSwitch && entry.onVisibleChanged ? (
          <View style={{ alignItems: "flex-end" }}>{renderToggle(entry.visible!, entry.onVisibleChanged)}</View>
        ) : null}
        {entry.editorBuilder() as never}
      </View>
    </ScrollView>
  );

  const renderWidgetizedBody = () => {
    if (entry.widgetBuilder) return entry.widgetBuilder(scope);
    if (entry.choiceSpec) {
      const choice = entry.choiceSpec;
      return (
        <View style={{ gap: 8 }}>
          {scope.chromeMode !== "header" ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={{ fontSize: 15, color: p.primary }}>{entry.icon}</Text>
              <Text style={{ flex: 1, fontSize: 13, fontWeight: "800", color: p.onSurface }}>{entry.label}</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {choice.options.map((opt) => (
              <VenireExpressiveToggleChip
                key={`wc-${opt.value}`}
                label={opt.label}
                glyph={opt.icon}
                selected={opt.value === choice.value}
                enabled={!scope.isEditing}
                isDark={props.isDark}
                isEnergy={props.isEnergy}
                onTap={() => {
                  if (opt.value !== choice.value) choice.onChanged(opt.value);
                }}
              />
            ))}
          </View>
        </View>
      );
    }
    if (entry.sliderSpec) {
      const s = entry.sliderSpec;
      return (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 15, color: p.primary }}>{entry.icon}</Text>
            <Text style={{ flex: 1, fontSize: 13, fontWeight: "800", color: p.onSurface }}>{entry.label}</Text>
            <VenireSettingSummaryChip text={s.formattedValue()} emphasized isDark={props.isDark} isEnergy={props.isEnergy} />
          </View>
          <VenireExpressiveScrubPill label={entry.label} valueText={s.formattedValue()} value={clamp(s.value, s.min, s.max)} min={s.min} max={s.max} divisions={s.divisions ?? 0} enabled={!scope.isEditing} onChanged={s.onChanged} isDark={props.isDark} isEnergy={props.isEnergy} />
        </View>
      );
    }
    if (hasSwitch && entry.onVisibleChanged) {
      const value = entry.visible!;
      return (
        <View
          role="button"
          accessibilityLabel={`${entry.label}，${value ? strings.onLabel : strings.offLabel}`}
          onPress={scope.isEditing ? undefined : () => entry.onVisibleChanged!(!value)}
          style={{ paddingHorizontal: 6, paddingVertical: 4, borderRadius: 18, flexDirection: scope.isCompact ? "column" : "row", alignItems: scope.isCompact ? "flex-start" : "center", gap: scope.isCompact ? 6 : 12 }}
        >
          <View style={{ width: scope.isCompact ? 34 : 40, height: scope.isCompact ? 34 : 40, borderRadius: scope.isCompact ? 999 : 14, backgroundColor: value ? p.primaryContainer : p.surfaceHighest, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: scope.isCompact ? 16 : 18, color: value ? p.onPrimaryContainer : p.onSurfaceVariant }}>{entry.icon}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: p.onSurface }}>{entry.label}</Text>
            <Text style={{ fontSize: 11, fontWeight: "700", color: value ? p.primary : p.onSurfaceVariant }}>{value ? strings.onLabel : strings.offLabel}</Text>
          </View>
          {!scope.isCompact ? renderToggle(value, entry.onVisibleChanged) : null}
        </View>
      );
    }
    return renderNativeBody();
  };

  return (
    <View style={{ borderRadius: 20, backgroundColor: p.cardBg, borderWidth: 1, borderColor: p.outlineVariant, padding: 12, gap: 8 }}>
      {scope.chromeMode === "header" ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 16, color: p.primary }}>{entry.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: p.onSurface }}>{entry.label}</Text>
            {entry.subtitle ?? entry.sectionLabel ? <Text style={{ fontSize: 11, color: p.onSurfaceVariant }}>{entry.subtitle ?? entry.sectionLabel}</Text> : null}
          </View>
          {openCallback ? (
            <View role="button" accessibilityLabel={strings.openInSettingsTooltip} onPress={openCallback} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: p.surfaceHighest }}>
              <Text style={{ fontSize: 11, color: p.onSurfaceVariant }}>↗</Text>
            </View>
          ) : null}
          {scope.isEditing ? <View>{props.editControls as never}</View> : null}
        </View>
      ) : null}
      {scope.presentation === "native" ? renderNativeBody() : renderWidgetizedBody()}
    </View>
  );
}

// 4. venire_settings_mode_switcher.dart

export interface VenireSettingsMode<T> {
  readonly value: T;
  readonly label: string;
  readonly icon?: string;
  readonly builder: () => unknown;
}

export interface VenireSettingsModeSwitcherProps<T> {
  readonly modes: readonly VenireSettingsMode<T>[];
  readonly selected: T;
  readonly onSelected: (value: T) => void;
  readonly swipeEnabled?: boolean;
  readonly spacing?: number;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

export function VenireSettingsModeSwitcher<T>(props: VenireSettingsModeSwitcherProps<T>) {
  const index = Math.max(0, props.modes.findIndex((m) => m.value === props.selected));
  const activeMode = props.modes[index];
  return (
    <View style={{ gap: props.spacing ?? 12 }}>
      <VenireSettingSegmentedTabs
        labels={props.modes.map((m) => m.label)}
        icons={props.modes.map((m) => m.icon)}
        selectedIndex={index}
        isDark={props.isDark}
        isEnergy={props.isEnergy}
        onSelect={(i) => {
          const target = props.modes[i];
          if (target) props.onSelected(target.value);
        }}
      />
      <View>{activeMode ? (activeMode.builder() as never) : null}</View>
    </View>
  );
}

// 5. venire_settings_wide_slot.dart

export class VenireSettingsColumnWidths {
  readonly reading: number;
  readonly wide: number;

  constructor(reading = 600, wide = 1200) {
    this.reading = reading;
    this.wide = wide;
  }
}

export interface VenireSettingsWideSlotProps {
  readonly children: unknown;
  readonly maxWidth?: number;
}

export function VenireSettingsWideSlot(props: VenireSettingsWideSlotProps) {
  const widths = new VenireSettingsColumnWidths();
  return (
    <View style={{ width: "100%", maxWidth: props.maxWidth ?? widths.wide, alignSelf: "center" }}>
      {props.children as never}
    </View>
  );
}

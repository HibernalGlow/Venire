/**
 * Independent NSH leaf input adapters for settings switches, enum selectors,
 * section jump menus, and labeled sliders:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`
 *   (`PtiloSegmentedSwitchTile`, `PtiloConnectedPillGroup`, `PtiloSettingSectionJumpPill`)
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_l10n.dart`
 *   (`PtiloLabeledSliderRow`)
 */
import { Text, View } from "nsh";
import { Button, Menu, MenuItem, Slider, Switch } from "nsh/base";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  ptiloSegmentedTileRadius,
  type CornerRadii,
} from "./PtiloSettingsLeafSections";
import {
  SETTINGS_FONT_SANS,
  clampNum,
  ptiloSettingsCardBackground,
  withAlpha,
  type SettingsScheme,
} from "./settings_tokens";

/** Port of `PtiloConnectedPillGroup._itemRadius` (`ptilo_settings_sections.dart:512-527`). */
export function ptiloConnectedPillRadius(
  index: number,
  count: number,
  selected: boolean,
): CornerRadii {
  if (selected || count <= 1) {
    return { topLeft: 999, topRight: 999, bottomLeft: 999, bottomRight: 999 };
  }
  if (index === 0) {
    return { topLeft: 20, topRight: 8, bottomLeft: 20, bottomRight: 8 };
  }
  if (index === count - 1) {
    return { topLeft: 8, topRight: 20, bottomLeft: 8, bottomRight: 20 };
  }
  return { topLeft: 8, topRight: 8, bottomLeft: 8, bottomRight: 8 };
}

export interface PtiloSwitchControlProps {
  readonly testID?: string;
  readonly checked: () => boolean;
  readonly disabled?: () => boolean;
  readonly accessibilityLabel?: () => string | null | undefined;
  readonly onChanged?: ((next: boolean) => void) | null;
  readonly scheme: () => SettingsScheme;
}

/**
 * Styled Material 3 Expressive `nsh/base` Switch matching Flutter `VenireSwitch`.
 * Parts (track + thumb + check glyph) are explicitly styled via `SettingsScheme`.
 */
export function PtiloSwitchControl(props: PtiloSwitchControlProps) {
  function isDisabled(): boolean {
    return (props.disabled?.() ?? false) || props.onChanged == null;
  }

  return (
    <Switch
      testID={props.testID}
      checked={props.checked()}
      disabled={isDisabled()}
      accessibilityLabel={props.accessibilityLabel?.() ?? null}
      onChange={(event) => {
        if (isDisabled()) return;
        props.onChanged?.(event.checked);
      }}
      style={{ opacity: isDisabled() ? 0.45 : 1 }}
      trackStyle={{
        width: 48,
        height: 28,
        borderRadius: 999,
        paddingHorizontal: 3,
        justifyContent: "center",
        borderWidth: props.checked() ? 0 : 1.5,
        borderColor: props.checked() ? "#00000000" : props.scheme().outline,
        backgroundColor: props.checked()
          ? props.scheme().primary
          : props.scheme().surfaceContainerHighest,
      }}
      thumbStyle={{
        width: props.checked() ? 22 : 16,
        height: props.checked() ? 22 : 16,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: props.checked() ? 20 : 2,
        backgroundColor: props.checked()
          ? props.scheme().onPrimary
          : props.scheme().outline,
      }}
      thumb={
        <If when={props.checked()}>
          <SettingsGlyph
            name={() => "check"}
            size={13}
            color={() => props.scheme().primary}
          />
        </If>
      }
    />
  );
}

export interface PtiloSegmentedSwitchTileProps {
  readonly testID?: string;
  readonly switchTestID?: string;
  readonly index: number;
  readonly count: number;
  readonly title: () => string;
  readonly subtitle?: () => string | null | undefined;
  readonly icon?: () => SettingsGlyphName | null | undefined;
  readonly value: () => boolean;
  readonly disabled?: () => boolean;
  readonly onChanged?: ((next: boolean) => void) | null;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloSegmentedSwitchTile` (`ptilo_settings_sections.dart:676-735`).
 *
 * Isolates the row-tap `<Button>` (icon + title + subtitle) from the trailing
 * `nsh/base` `<Switch>` inside the segmented surface so tapping EITHER the row
 * OR the switch fires `onChanged` strictly ONCE (never double-fires), and both
 * are blocked when `disabled` is true or `onChanged` is null.
 */
export function PtiloSegmentedSwitchTile(props: PtiloSegmentedSwitchTileProps) {
  const radii = ptiloSegmentedTileRadius(props.index, props.count);

  function isDisabled(): boolean {
    return (props.disabled?.() ?? false) || props.onChanged == null;
  }
  function subtitleText(): string {
    return props.subtitle?.() ?? "";
  }
  function hasSubtitle(): boolean {
    return subtitleText().length > 0;
  }
  function trigger(next: boolean): void {
    if (isDisabled()) return;
    props.onChanged?.(next);
  }

  return (
    <View style={{ paddingBottom: props.index < props.count - 1 ? 2 : 0 }}>
      <View
        testID={props.testID}
        style={{
          backgroundColor: ptiloSettingsCardBackground(props.scheme()),
          borderWidth: props.scheme().isEnergy ? 1 : 0,
          borderColor: props.scheme().isEnergy ? props.scheme().outlineVariant : "#00000000",
          borderTopLeftRadius: radii.topLeft,
          borderTopRightRadius: radii.topRight,
          borderBottomLeftRadius: radii.bottomLeft,
          borderBottomRightRadius: radii.bottomRight,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          opacity: isDisabled() ? 0.5 : 1,
        }}
      >
        <Button
          testID={props.testID ? `${props.testID}_row` : undefined}
          disabled={isDisabled()}
          accessibilityLabel={props.title()}
          accessibilityState={{ checked: props.value() }}
          onPress={() => trigger(!props.value())}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <If when={props.icon?.() != null}>
            <SettingsGlyph
              name={() => props.icon?.() ?? "tune"}
              size={20}
              color={() => props.scheme().onSurfaceVariant}
            />
            <View style={{ width: 14 }} />
          </If>
          <View style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}>
            <Text
              style={{
                fontFamily: SETTINGS_FONT_SANS,
                fontSize: 13.5,
                lineHeight: 19,
                fontWeight: "700",
                color: props.scheme().onSurface,
              }}
            >
              {props.title()}
            </Text>
            <If when={hasSubtitle()}>
              <View style={{ height: 2 }} />
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 12,
                  lineHeight: 16,
                  color: props.scheme().onSurfaceVariant,
                }}
              >
                {subtitleText()}
              </Text>
            </If>
          </View>
        </Button>
        <View style={{ width: 12 }} />
        <PtiloSwitchControl
          testID={props.switchTestID ?? (props.testID ? `${props.testID}_switch` : undefined)}
          checked={props.value}
          disabled={isDisabled}
          accessibilityLabel={props.title}
          onChanged={(next) => trigger(next)}
          scheme={props.scheme}
        />
      </View>
    </View>
  );
}

export interface PtiloConnectedPillOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: SettingsGlyphName | null;
  readonly disabled?: boolean;
}

export interface PtiloConnectedPillGroupProps<T extends string> {
  readonly testID?: string;
  readonly options: () => readonly PtiloConnectedPillOption<T>[];
  readonly selectedValue: () => T;
  readonly onSelected: (value: T) => void;
  readonly expand?: boolean;
  readonly disabled?: () => boolean;
  readonly keyPrefix?: string;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloConnectedPillGroup<T>` + `_PtiloWrapPillItem`
 * (`ptilo_settings_sections.dart:495-673`).
 * Default: `expand = true` (equal-width row); `expand = false` wraps with 6px gaps.
 */
export function PtiloConnectedPillGroup<T extends string>(
  props: PtiloConnectedPillGroupProps<T>,
) {
  const expand = props.expand ?? true;

  function isGroupDisabled(): boolean {
    return props.disabled?.() ?? false;
  }

  return (
    <View
      testID={props.testID}
      style={
        expand
          ? { flexDirection: "row", alignItems: "center", columnGap: 2 }
          : { flexDirection: "row", alignItems: "flex-start", flexWrap: "wrap", columnGap: 6, rowGap: 6 }
      }
    >
      <Each of={props.options()} key={(item) => item.value}>
        {(opt, idx) => {
          const isSelected = () => props.selectedValue() === opt().value;
          const isOptDisabled = () => isGroupDisabled() || Boolean(opt().disabled);
          const radii = () =>
            ptiloConnectedPillRadius(idx(), props.options().length, isSelected());
          const bg = () => {
            const sc = props.scheme();
            if (isSelected()) return sc.secondaryContainer;
            return sc.isEnergy ? sc.surfaceContainer : sc.surfaceContainerHigh;
          };
          const fg = () => {
            const sc = props.scheme();
            return isSelected() ? sc.onSecondaryContainer : sc.onSurfaceVariant;
          };
          const itemTestID = props.keyPrefix
            ? `${props.keyPrefix}_${opt().value}`
            : props.testID
              ? `${props.testID}_${opt().value}`
              : undefined;

          return (
            <Button
              testID={itemTestID}
              role="radio"
              disabled={isOptDisabled()}
              selected={isSelected()}
              accessibilityLabel={opt().label}
              accessibilityState={{ checked: isSelected() }}
              onPress={() => {
                if (isOptDisabled()) return;
                props.onSelected(opt().value);
              }}
              style={{
                flex: expand ? 1 : undefined,
                paddingHorizontal: 12,
                paddingVertical: 9,
                backgroundColor: bg(),
                borderTopLeftRadius: radii().topLeft,
                borderTopRightRadius: radii().topRight,
                borderBottomLeftRadius: radii().bottomLeft,
                borderBottomRightRadius: radii().bottomRight,
                borderWidth: props.scheme().isEnergy && !isSelected() ? 1 : 0,
                borderColor:
                  props.scheme().isEnergy && !isSelected()
                    ? props.scheme().outlineVariant
                    : "#00000000",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                opacity: isOptDisabled() ? 0.45 : 1,
              }}
            >
              <If when={opt().icon != null}>
                <SettingsGlyph
                  name={() => opt().icon ?? "tune"}
                  size={15}
                  color={fg}
                />
                <View style={{ width: 5 }} />
              </If>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: isSelected() ? "800" : "600",
                  color: fg(),
                }}
              >
                {opt().label}
              </Text>
            </Button>
          );
        }}
      </Each>
    </View>
  );
}

export interface PtiloJumpSectionItem {
  readonly id: string;
  readonly title: string;
  readonly icon: SettingsGlyphName;
  readonly disabled?: boolean;
}

export interface PtiloSettingSectionJumpPillProps {
  readonly testID?: string;
  readonly sections: () => readonly PtiloJumpSectionItem[];
  readonly activeIndex: () => number;
  readonly disabled?: () => boolean;
  readonly onSelect: (index: number) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloSettingSectionJumpPill` (`ptilo_settings_sections.dart:183-260`).
 * Empty `sections` renders nothing (`SizedBox.shrink` parity); clamps `activeIndex`.
 */
export function PtiloSettingSectionJumpPill(props: PtiloSettingSectionJumpPillProps) {
  function count(): number {
    return props.sections().length;
  }
  function clampedIdx(): number {
    const len = count();
    if (len === 0) return 0;
    return clampNum(props.activeIndex(), 0, len - 1);
  }
  function current(): PtiloJumpSectionItem | undefined {
    return props.sections()[clampedIdx()];
  }
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }

  return (
    <If when={count() > 0}>
      <Menu
        placement="bottom"
        align="start"
        popupStyle={{
          minWidth: 210,
          borderRadius: 18,
          padding: 6,
          backgroundColor: props.scheme().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: withAlpha(props.scheme().outlineVariant, 0.7),
        }}
        trigger={
          <Button
            testID={props.testID ?? "ptilo_settings_jump_pill"}
            disabled={isDisabled()}
            hasPopup={true}
            accessibilityLabel={current() ? `${clampedIdx() + 1}/${count()} ${current()!.title}` : "跳转分区"}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: props.scheme().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: withAlpha(props.scheme().outlineVariant, 0.65),
              flexDirection: "row",
              alignItems: "center",
              opacity: isDisabled() ? 0.45 : 1,
            }}
          >
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: props.scheme().primaryContainer,
              }}
            >
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "700",
                  color: props.scheme().onPrimaryContainer,
                }}
              >
                {`${clampedIdx() + 1}/${count()}`}
              </Text>
            </View>
            <View style={{ width: 8 }} />
            <SettingsGlyph
              name={() => current()?.icon ?? "tune"}
              size={16}
              color={() => props.scheme().onSurfaceVariant}
            />
            <View style={{ width: 6 }} />
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "700",
                  color: props.scheme().onSurface,
                }}
              >
                {`· ${current()?.title ?? ""}`}
              </Text>
            </View>
            <SettingsGlyph
              name={() => "chevronDown"}
              size={18}
              color={() => props.scheme().onSurfaceVariant}
            />
          </Button>
        }
      >
        <Each of={props.sections()} key={(item) => item.id}>
          {(item, i) => (
            <MenuItem
              testID={`jump_item_${item().id}`}
              role="menuitemradio"
              checked={i() === clampedIdx()}
              disabled={isDisabled() || Boolean(item().disabled)}
              onSelect={() => {
                if (isDisabled() || item().disabled) return;
                props.onSelect(i());
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor:
                  i() === clampedIdx()
                    ? withAlpha(props.scheme().primaryContainer, 0.65)
                    : "#00000000",
              }}
            >
              <SettingsGlyph
                name={() => item().icon}
                size={15}
                color={() =>
                  i() === clampedIdx()
                    ? props.scheme().onPrimaryContainer
                    : props.scheme().onSurfaceVariant
                }
              />
              <View style={{ width: 8 }} />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: i() === clampedIdx() ? "700" : "500",
                    color: props.scheme().onSurface,
                  }}
                >
                  {item().title}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 11,
                  color: props.scheme().onSurfaceVariant,
                }}
              >
                {String(i() + 1)}
              </Text>
            </MenuItem>
          )}
        </Each>
      </Menu>
    </If>
  );
}

export interface PtiloLabeledSliderRowProps {
  readonly testID?: string;
  readonly sliderTestID?: string;
  readonly label: () => string;
  readonly valueText: () => string;
  readonly value: () => number;
  readonly min: number;
  readonly max: number;
  readonly divisions?: number;
  readonly disabled?: () => boolean;
  readonly onChanged: (value: number) => void;
  readonly trailingIcon?: () => SettingsGlyphName | null | undefined;
  readonly minLabel?: () => string | null | undefined;
  readonly midLabel?: () => string | null | undefined;
  readonly maxLabel?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloLabeledSliderRow` (`ptilo_settings_l10n.dart:47-138`).
 */
export function PtiloLabeledSliderRow(props: PtiloLabeledSliderRowProps) {
  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }
  function stepSize(): number {
    const div = props.divisions ?? 0;
    if (div <= 0 || props.max <= props.min) return 0;
    return (props.max - props.min) / div;
  }
  function hasFooterLabels(): boolean {
    return (
      props.minLabel?.() != null ||
      props.midLabel?.() != null ||
      props.maxLabel?.() != null
    );
  }

  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "column",
        alignItems: "stretch",
        opacity: isDisabled() ? 0.45 : 1,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "700",
              color: props.scheme().onSurface,
            }}
          >
            {props.label()}
          </Text>
        </View>
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 13,
            lineHeight: 18,
            fontWeight: "800",
            color: props.scheme().primary,
          }}
        >
          {props.valueText()}
        </Text>
        <If when={props.trailingIcon?.() != null}>
          <View style={{ width: 8 }} />
          <SettingsGlyph
            name={() => props.trailingIcon?.() ?? "tune"}
            size={18}
            color={() => props.scheme().onSurfaceVariant}
          />
        </If>
      </View>
      <View style={{ height: 28, justifyContent: "center" }}>
        <Slider
          testID={props.sliderTestID ?? (props.testID ? `${props.testID}_slider` : undefined)}
          value={clampNum(props.value(), props.min, props.max)}
          min={props.min}
          max={props.max}
          step={stepSize()}
          disabled={isDisabled()}
          accessibilityLabel={props.label()}
          trackStyle={{ height: 28, justifyContent: "center" }}
          indicatorStyle={{
            height: 6,
            borderRadius: 999,
            backgroundColor: props.scheme().surfaceContainerHighest,
          }}
          rangeStyle={{
            height: 6,
            borderRadius: 999,
            backgroundColor: props.scheme().primary,
          }}
          thumbStyle={{
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: props.scheme().primary,
          }}
          onChange={(event) => {
            if (isDisabled()) return;
            const raw = typeof event.value === "number" ? event.value : event.value[0];
            const next = clampNum(raw, props.min, props.max);
            if (Math.abs(next - clampNum(props.value(), props.min, props.max)) > 1e-6) {
              props.onChanged(next);
            }
          }}
        />
      </View>
      <If when={hasFooterLabels()}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 11,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.minLabel?.() ?? ""}
          </Text>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 11,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.midLabel?.() ?? ""}
          </Text>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 11,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.maxLabel?.() ?? ""}
          </Text>
        </View>
      </If>
    </View>
  );
}

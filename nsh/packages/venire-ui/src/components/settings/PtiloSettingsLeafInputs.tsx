/**
 * Independent NSH leaf input adapters for settings switches, enum selectors,
 * section jump menus, and labeled sliders:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`
 *   (`PtiloSegmentedSwitchTile`, `PtiloConnectedPillGroup`, `PtiloSettingSectionJumpPill`)
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_l10n.dart`
 *   (`PtiloLabeledSliderRow`)
 *
 * `PtiloSettingSectionJumpPill` and `PtiloLabeledSliderRow` live in
 * `./PtiloSettingsLeafInputsParts` and are re-exported below.
 */
import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { Switch as M3Switch } from "nsh-m3";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  ptiloSegmentedTileRadius,
  type CornerRadii,
} from "./PtiloSettingsLeafSections";
import {
  SETTINGS_FONT_SANS,
  ptiloSettingsCardBackground,
  type SettingsScheme,
} from "./settings_tokens";

export {
  PtiloSettingSectionJumpPill,
  PtiloLabeledSliderRow,
  type PtiloJumpSectionItem,
  type PtiloSettingSectionJumpPillProps,
  type PtiloLabeledSliderRowProps,
} from "./PtiloSettingsLeafInputsParts";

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
    <M3Switch
      testID={props.testID}
      checked={props.checked()}
      disabled={isDisabled()}
      accessibilityLabel={props.accessibilityLabel?.() ?? null}
      onChange={(event) => {
        if (isDisabled()) return;
        props.onChanged?.(event.checked);
      }}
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
          borderColor: props.scheme().isEnergy ? props.scheme().outlineVariant : "transparent",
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
          accessibilityState={{ checked: props.value(), disabled: isDisabled() }}
          onPress={() => trigger(!props.value())}
          style={{
            flex: 1,
            flexShrink: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {props.icon?.() != null ? (
            <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
              <SettingsGlyph
                name={() => props.icon?.() ?? "tune"}
                size={20}
                color={() => props.scheme().onSurfaceVariant}
              />
              <View style={{ width: 14, flexShrink: 0 }} />
            </View>
          ) : null}
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
            <Text
              style={{
                fontFamily: SETTINGS_FONT_SANS,
                fontSize: 13.5,
                lineHeight: 19,
                fontWeight: "700",
                color: props.scheme().onSurface,
                flexShrink: 1,
              }}
            >
              {props.title()}
            </Text>
            {hasSubtitle() ? (
              <View style={{ flexDirection: "column" }}>
                <View style={{ height: 2 }} />
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 12,
                    lineHeight: 16,
                    color: props.scheme().onSurfaceVariant,
                    flexShrink: 1,
                  }}
                >
                  {subtitleText()}
                </Text>
              </View>
            ) : null}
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
      {props.options().map((opt, idx) => {
        const isSelected = () => props.selectedValue() === opt.value;
        const isOptDisabled = () => isGroupDisabled() || Boolean(opt.disabled);
        const radii = () =>
          ptiloConnectedPillRadius(idx, props.options().length, isSelected());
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
          ? `${props.keyPrefix}_${opt.value}`
          : props.testID
            ? `${props.testID}_${opt.value}`
            : undefined;

        return (
          <Button
            testID={itemTestID}
            role="radio"
            disabled={isOptDisabled()}
            selected={isSelected()}
            accessibilityLabel={opt.label}
            accessibilityState={{ checked: isSelected(), disabled: isOptDisabled() }}
            onPress={() => {
              if (isOptDisabled()) return;
              props.onSelected(opt.value);
            }}
            style={{
              flex: expand ? 1 : undefined,
              flexShrink: 1,
              minWidth: 0,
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
                  : "transparent",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              opacity: isOptDisabled() ? 0.45 : 1,
            }}
          >
            {opt.icon != null ? (
              <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
                <SettingsGlyph
                  name={() => opt.icon ?? "tune"}
                  size={15}
                  color={fg}
                />
                <View style={{ width: 5, flexShrink: 0 }} />
              </View>
            ) : null}
            <Text
              class="line-clamp-1"
              style={{
                fontFamily: SETTINGS_FONT_SANS,
                fontSize: 12,
                lineHeight: 16,
                fontWeight: isSelected() ? "800" : "600",
                color: fg(),
                flexShrink: 1,
              }}
            >
              {opt.label}
            </Text>
          </Button>
        );
      })}
    </View>
  );
}

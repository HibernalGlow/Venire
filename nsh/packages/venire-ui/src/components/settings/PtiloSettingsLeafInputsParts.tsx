/**
 * Extracted independent NSH leaf input controls from `PtiloSettingsLeafInputs.tsx`:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`
 *   (`PtiloSettingSectionJumpPill`)
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_l10n.dart`
 *   (`PtiloLabeledSliderRow`)
 */
import { Text, View } from "nsh";
import { Button, Menu, MenuItem, Slider } from "nsh/base";
import { Badge } from "nsh-m3";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  SETTINGS_FONT_SANS,
  clampNum,
  withAlpha,
  type SettingsScheme,
} from "./settings_tokens";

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
            accessibilityState={{ disabled: isDisabled() }}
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
            <Badge
              inline
              label={`${clampedIdx() + 1}/${count()}`}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
            <View style={{ width: 8, flexShrink: 0 }} />
            <SettingsGlyph
              name={() => current()?.icon ?? "tune"}
              size={16}
              color={() => props.scheme().onSurfaceVariant}
            />
            <View style={{ width: 6, flexShrink: 0 }} />
            <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
              <Text
                class="line-clamp-1"
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "700",
                  color: props.scheme().onSurface,
                  flexShrink: 1,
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
              accessibilityLabel={item().title}
              accessibilityState={{
                checked: i() === clampedIdx(),
                disabled: isDisabled() || Boolean(item().disabled),
              }}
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
                    : "transparent",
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
              <View style={{ width: 8, flexShrink: 0 }} />
              <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 13,
                    lineHeight: 18,
                    fontWeight: i() === clampedIdx() ? "700" : "500",
                    color: props.scheme().onSurface,
                    flexShrink: 1,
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
                  flexShrink: 0,
                  marginLeft: 6,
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
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "700",
              color: props.scheme().onSurface,
              flexShrink: 1,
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
            flexShrink: 0,
            marginLeft: 8,
          }}
        >
          {props.valueText()}
        </Text>
        <If when={props.trailingIcon?.() != null}>
          <View style={{ width: 8, flexShrink: 0 }} />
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

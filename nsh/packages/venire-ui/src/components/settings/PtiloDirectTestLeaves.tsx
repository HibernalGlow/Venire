/**
 * Independent NSH leaf adapters for
 * `vendor/ptilo/flutter/lib/features/settings/ptilo_direct_test_widgets.dart`
 * (`_TunerTierChip`, `_DirectTestCheckboxRow`, `_DirectTargetResultCard`).
 */
import { signal, Text, View } from "nsh";
import { Button, Checkbox } from "nsh/base";
import { SettingsGlyph } from "./SettingsGlyph";
import { SETTINGS_FONT_SANS, type SettingsScheme } from "./settings_tokens";

/** Port of `_TunerTierChip` (`ptilo_direct_test_widgets.dart:3-27`). */
export function PtiloTunerTierChip(props: {
  readonly testID?: string;
  readonly label: () => string;
  readonly scheme: () => SettingsScheme;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        alignSelf: "flex-start",
        borderRadius: 999,
        backgroundColor: props.scheme().secondaryContainer,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text
        style={{
          fontFamily: SETTINGS_FONT_SANS,
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "600",
          color: props.scheme().onSecondaryContainer,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export interface PtiloDirectTestCheckboxRowProps {
  readonly testID?: string;
  readonly checkboxTestID?: string;
  readonly checked: () => boolean;
  readonly enabled: () => boolean;
  readonly title: () => string;
  readonly description: () => string;
  readonly onChanged: (next: boolean) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `_DirectTestCheckboxRow` (`ptilo_direct_test_widgets.dart:29-78`).
 * Min height 64, padding 12×8, borderRadius 16.
 * Isolates Checkbox from label Button so pressing either fires `onChanged`
 * strictly ONCE, and both are blocked when `enabled()` is `false`.
 */
export function PtiloDirectTestCheckboxRow(props: PtiloDirectTestCheckboxRowProps) {
  function isDisabled(): boolean {
    return !props.enabled();
  }
  function trigger(next: boolean): void {
    if (isDisabled()) return;
    props.onChanged(next);
  }

  return (
    <View
      testID={props.testID}
      style={{
        minHeight: 64,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        opacity: isDisabled() ? 0.5 : 1,
      }}
    >
      <Checkbox
        testID={props.checkboxTestID ?? (props.testID ? `${props.testID}_box` : undefined)}
        checked={props.checked()}
        disabled={isDisabled()}
        accessibilityLabel={props.title()}
        onChange={(event) => trigger(event.checked)}
        indicatorStyle={{
          width: 20,
          height: 20,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: props.checked() ? props.scheme().primary : props.scheme().outline,
          backgroundColor: props.checked() ? props.scheme().primary : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
        indicator={
          props.checked() ? (
            <SettingsGlyph
              name={() => "check"}
              size={13}
              color={() => props.scheme().onPrimary}
            />
          ) : null
        }
      />
      <View style={{ width: 8 }} />
      <Button
        testID={props.testID ? `${props.testID}_label` : undefined}
        disabled={isDisabled()}
        accessibilityLabel={props.title()}
        onPress={() => trigger(!props.checked())}
        style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}
      >
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 14,
            lineHeight: 20,
            color: props.scheme().onSurface,
          }}
        >
          {props.title()}
        </Text>
        <View style={{ height: 2 }} />
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 12,
            lineHeight: 16,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {props.description()}
        </Text>
      </Button>
    </View>
  );
}

export interface PtiloDirectStepView {
  readonly statusLabel: string;
  readonly label: string;
  readonly detail?: string | null;
  readonly isError?: boolean;
}

export interface PtiloDirectTargetReportView {
  readonly title: string;
  readonly statusLabel: string;
  readonly isFailed?: boolean;
  readonly subtitle: string;
  readonly steps: readonly PtiloDirectStepView[];
}

/**
 * Port of `_DirectTargetResultCard` (`ptilo_direct_test_widgets.dart:107-201`).
 * Default `_expanded = true`; toggles expand/collapse on header press.
 */
export function PtiloDirectTargetResultCard(props: {
  readonly testID?: string;
  readonly report: () => PtiloDirectTargetReportView;
  readonly initiallyExpanded?: boolean;
  readonly scheme: () => SettingsScheme;
}) {
  const expanded = signal(props.initiallyExpanded ?? true);

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: props.scheme().surfaceContainerHigh,
        borderRadius: 28,
        padding: 16,
        flexDirection: "column",
        alignItems: "stretch",
      }}
    >
      <Button
        testID={props.testID ? `${props.testID}_toggle` : undefined}
        expanded={expanded()}
        accessibilityLabel={props.report().title}
        onPress={() => expanded.update((v) => !v)}
        style={{
          borderRadius: 14,
          paddingVertical: 4,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <View style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 15,
              lineHeight: 20,
              fontWeight: "600",
              color: props.scheme().onSurface,
            }}
          >
            {props.report().title}
          </Text>
          <View style={{ height: 2 }} />
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "600",
              color: props.report().isFailed
                ? props.scheme().error
                : props.scheme().primary,
            }}
          >
            {props.report().statusLabel}
          </Text>
        </View>
        <SettingsGlyph
          name={() => (expanded() ? "chevronUp" : "chevronDown")}
          size={20}
          color={() => props.scheme().onSurfaceVariant}
        />
      </Button>
      <View style={{ height: 4 }} />
      <Text
        style={{
          fontFamily: SETTINGS_FONT_SANS,
          fontSize: 12,
          lineHeight: 16,
          color: props.scheme().onSurfaceVariant,
        }}
      >
        {props.report().subtitle}
      </Text>
      {expanded() ? (
        <View style={{ flexDirection: "column" }}>
          <View style={{ height: 8 }} />
          {props.report().steps.map((step) => (
            <View style={{ paddingBottom: 6 }}>
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: "600",
                  color: step.isError
                    ? props.scheme().error
                    : props.scheme().onSurface,
                }}
              >
                {`${step.statusLabel} · ${step.label}`}
              </Text>
              {step.detail != null && step.detail.length > 0 ? (
                <View style={{ flexDirection: "column" }}>
                  <View style={{ height: 2 }} />
                  <Text
                    style={{
                      fontFamily: SETTINGS_FONT_SANS,
                      fontSize: 12.5,
                      lineHeight: 17,
                      color: props.scheme().onSurface,
                    }}
                  >
                    {step.detail}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

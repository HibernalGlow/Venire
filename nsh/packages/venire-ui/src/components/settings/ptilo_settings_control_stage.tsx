/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_control_stage.dart`.
 *
 * Visual live-preview control stage rendering Expressive Bento cards alongside a preview stage.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloStagePanel {
  readonly id: string;
  readonly icon?: string;
  readonly title: string;
  readonly value?: string;
  readonly control?: JSX.Element;
  readonly inline?: boolean;
}

export interface PtiloSettingsControlStageProps {
  readonly scope?: Scope;
  readonly name?: string;
  readonly panels?: readonly PtiloStagePanel[];
  readonly preview?: JSX.Element;
  readonly expandInline?: boolean;
  readonly testID?: string;
}

export function Tree__PtiloSettingsControlStageState__buildBentoBody(
  props: {
    readonly scope?: Scope;
    readonly panel?: PtiloStagePanel;
    readonly value?: string;
    readonly control?: JSX.Element;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const value = (props.value ?? props.panel?.value ?? props.scope?.n4?.text?.() ?? "").trim();
  const control = props.control ?? props.panel?.control;

  return (
    <View style={{ paddingTop: 6, flexDirection: "column", alignItems: "stretch", rowGap: 6 }}>
      {value.length > 0 ? (
        <View style={{ alignSelf: "flex-start" }}>
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSecondaryContainer }}>
              {value}
            </Text>
          </View>
        </View>
      ) : null}
      {control ?? null}
    </View>
  );
}

export function Tree__PtiloSettingsControlStageState_build(
  props: PtiloSettingsControlStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const panels = props.panels ?? [];

  return (
    <View
      testID={props.testID ?? `ptilo_settings_control_stage_${props.name ?? "default"}`}
      style={{ flexDirection: "column", alignItems: "stretch", rowGap: 12 }}
    >
      <View
        style={{
          padding: 14,
          borderRadius: 20,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          rowGap: 10,
        }}
      >
        {props.preview ? (
          <View style={{ marginBottom: 4 }}>{props.preview}</View>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {panels.map((p) => (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: theme().colors.surfaceContainerHigh,
                }}
              >
                {p.icon ? (
                  <SettingsGlyph name={p.icon} size={14} color={theme().colors.primary} />
                ) : null}
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
                  {p.value && p.value.length > 0 ? p.value : p.title}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {panels.map((panel) => (
            <View
              style={{
                flexGrow: 1,
                minWidth: 180,
                padding: 10,
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainer,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {panel.icon ? (
                  <SettingsGlyph name={panel.icon} size={15} color={theme().colors.primary} />
                ) : null}
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  {panel.title}
                </Text>
              </View>
              <Tree__PtiloSettingsControlStageState__buildBentoBody panel={panel} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_schema_model.dart`.
 *
 * Schema-driven settings section, field row, and inline text input.
 */

import { Each, Text, TextInput, View, signal, type JSX } from "nsh";
import { Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSchemaFieldItem {
  readonly key: string;
  readonly label: string;
  readonly description?: string;
  readonly kind: "toggle" | "text";
  readonly boolValue?: boolean;
  readonly textValue?: string;
}

export function Tree__InlineSchemaTextFieldState_build(
  props: {
    readonly label?: string;
    readonly value?: string;
    readonly onChangeText?: (text: string) => void;
  } = {},
): JSX.Element {
  const value = signal(props.value ?? "");

  return (
    <TextInput
      value={value()}
      placeholder={props.label ?? "输入值"}
      accessibilityLabel={props.label ?? "字段输入"}
      onChangeText={(text) => {
        value.set(text);
        props.onChangeText?.(text);
      }}
    />
  );
}

export function Tree__SchemaFieldRow_build(
  props: {
    readonly field?: PtiloSchemaFieldItem;
    readonly onChangeBool?: (key: string, value: boolean) => void;
    readonly onChangeText?: (key: string, value: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const field = props.field;
  if (!field) {
    return <View />;
  }

  return (
    <View
      testID={`schema_field_${field.key}`}
      style={{
        padding: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
            {field.label}
          </Text>
          {field.description ? (
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              {field.description}
            </Text>
          ) : null}
        </View>
        {field.kind === "toggle" ? (
          <Switch
            checked={Boolean(field.boolValue)}
            accessibilityLabel={field.label}
            onChange={(event) => props.onChangeBool?.(field.key, event.checked)}
          />
        ) : null}
      </View>
      {field.kind === "text" ? (
        <Tree__InlineSchemaTextFieldState_build
          label={field.label}
          value={field.textValue}
          onChangeText={(text) => props.onChangeText?.(field.key, text)}
        />
      ) : null}
    </View>
  );
}

export function Tree__PtiloSchemaSettingsSectionState_build(
  props: {
    readonly title?: string;
    readonly fields?: readonly PtiloSchemaFieldItem[];
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const fields = props.fields ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_settings_schema_section"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      {props.title ? (
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title}
        </Text>
      ) : null}
      <Each items={fields}>
        {(field) => <Tree__SchemaFieldRow_build field={field} />}
      </Each>
    </View>
  );
}

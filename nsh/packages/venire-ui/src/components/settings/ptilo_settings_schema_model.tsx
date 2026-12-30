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
      accessibilityLabel={field.label}
      accessibilityState={
        field.kind === "toggle" ? { checked: Boolean(field.boolValue) } : undefined
      }
      style={{
        padding: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainerLow,
        rowGap: 6,
        minWidth: 0,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          minWidth: 0,
        }}
      >
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, rowGap: 2 }}>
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
          <View style={{ flexShrink: 0 }}>
            <Switch
              checked={Boolean(field.boolValue)}
              accessibilityLabel={field.label}
              onChange={(event) => props.onChangeBool?.(field.key, event.checked)}
            />
          </View>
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
    readonly emptyLabel?: string;
    readonly isLoading?: boolean;
    readonly errorMessage?: string;
    readonly onRetry?: () => void;
    readonly onChangeBool?: (key: string, value: boolean) => void;
    readonly onChangeText?: (key: string, value: string) => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const fields = props.fields ?? [];
  const sectionLabel = props.title ?? "设置项分区";

  return (
    <View
      testID={props.testID ?? "ptilo_settings_schema_section"}
      accessibilityLabel={sectionLabel}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
        minWidth: 0,
      }}
    >
      {props.title ? (
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title}
        </Text>
      ) : null}
      {props.isLoading ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          正在加载设置项…
        </Text>
      ) : props.errorMessage ? (
        <View style={{ rowGap: 6, minWidth: 0 }}>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            {props.errorMessage}
          </Text>
          {props.onRetry ? (
            <View
              role="button"
              accessibilityLabel="重试加载设置项"
              onPress={props.onRetry}
              style={{
                alignSelf: "flex-start",
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: theme().colors.primary,
                flexShrink: 0,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.primary }}>
                重试
              </Text>
            </View>
          ) : null}
        </View>
      ) : fields.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          {props.emptyLabel ?? "暂无可配置项，可刷新或返回上级设置查看"}
        </Text>
      ) : (
        <Each items={fields}>
          {(field) => (
            <Tree__SchemaFieldRow_build
              field={field}
              onChangeBool={props.onChangeBool}
              onChangeText={props.onChangeText}
            />
          )}
        </Each>
      )}
    </View>
  );
}

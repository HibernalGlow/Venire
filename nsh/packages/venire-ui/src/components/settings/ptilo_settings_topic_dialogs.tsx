/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_topic_dialogs.dart`.
 *
 * Settings dialogs & sheets: reset data, license, locale picker, create/delete topic, shape & color section.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTopicDialogBaseProps {
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloResetDataDialog(
  props: PtiloTopicDialogBaseProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_reset_data_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        重置本地数据
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        此操作将清除本地缓存与偏好设置，且不可撤销。
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消重置本地数据"
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="确认重置本地数据"
          onPress={() => props.onConfirm?.()}
        >
          确认重置
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloLicenseBottomSheet(
  props: PtiloTopicDialogBaseProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_license_bottom_sheet"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        开源许可
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        Venire / Ptilo 使用开源组件构建，完整许可协议可在仓库 LICENSE 中查阅。
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end" }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="关闭开源许可"
          onPress={() => props.onCancel?.()}
        >
          关闭
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloLocaleBottomSheet(
  props: { readonly locale?: string; readonly onSelectLocale?: (locale: string) => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const locales = [
    { id: "zh-CN", label: "简体中文" },
    { id: "en-US", label: "English" },
    { id: "ja-JP", label: "日本語" },
  ];

  return (
    <View
      testID="ptilo_locale_bottom_sheet"
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        界面语言
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {locales.map((item) => (
          <Button
            variant={props.locale === item.id ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`切换界面语言为${item.label}`}
            accessibilityState={{ selected: props.locale === item.id }}
            onPress={() => props.onSelectLocale?.(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </View>
    </View>
  );
}

export function Tree__TopicShapeColorSection_build(
  props: {
    readonly selectedShape?: string;
    readonly selectedColor?: string;
    readonly onSelectShape?: (shape: string) => void;
    readonly onSelectColor?: (color: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const shapes = [
    { id: "pill", label: "胶囊" },
    { id: "squircle", label: "超椭圆" },
    { id: "arch", label: "拱形" },
    { id: "clover", label: "四叶草" },
  ];
  const colors = [
    { hex: theme().colors.primary, label: "主题主色" },
    { hex: theme().colors.secondary, label: "辅助色" },
    { hex: theme().colors.tertiary, label: "强调色" },
    { hex: theme().colors.error, label: "警示色" },
  ];

  return (
    <View testID="ptilo_topic_shape_color_section" style={{ rowGap: 8 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        形状与主题色
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {shapes.map((shape) => (
          <Button
            variant={props.selectedShape === shape.id ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`选择${shape.label}形状`}
            accessibilityState={{ selected: props.selectedShape === shape.id }}
            onPress={() => props.onSelectShape?.(shape.id)}
          >
            {shape.label}
          </Button>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {colors.map((item) => (
          <View
            accessibilityLabel={item.label}
            accessibilityState={{ selected: props.selectedColor === item.hex }}
            style={{
              width: 24,
              height: 24,
              borderRadius: 999,
              backgroundColor: item.hex,
              borderWidth: props.selectedColor === item.hex ? 2 : 0,
              borderColor: theme().colors.onSurface,
            }}
          />
        ))}
      </View>
    </View>
  );
}

export function Tree_showPtiloCreateTopicBottomSheet(
  props: { readonly onCreate?: (name: string) => void; readonly onCancel?: () => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const name = signal("");

  return (
    <View
      testID="ptilo_create_topic_bottom_sheet"
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        新建专题
      </Text>
      <TextInput
        value={name()}
        placeholder="输入专题名称"
        accessibilityLabel="专题名称"
        onChangeText={(text) => name.set(text)}
      />
      <Tree__TopicShapeColorSection_build />
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消新建专题"
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="确认创建专题"
          onPress={() => props.onCreate?.(name())}
        >
          创建
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloTopicShapeColorBottomSheet(
  props: { readonly onCancel?: () => void; readonly onConfirm?: () => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="ptilo_topic_shape_color_bottom_sheet"
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        编辑专题外观
      </Text>
      <Tree__TopicShapeColorSection_build />
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消编辑专题外观"
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="保存专题外观"
          onPress={() => props.onConfirm?.()}
        >
          保存
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloDeleteTopicDialog(
  props: { readonly topicName?: string; readonly onCancel?: () => void; readonly onConfirm?: () => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="ptilo_delete_topic_dialog"
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
        {`删除专题「${props.topicName ?? "未命名"}」`}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
        删除后仅移除该专题分组，不会删除本地图片文件。
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="取消删除专题"
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          accessibilityLabel="确认删除专题"
          onPress={() => props.onConfirm?.()}
        >
          删除
        </Button>
      </View>
    </View>
  );
}

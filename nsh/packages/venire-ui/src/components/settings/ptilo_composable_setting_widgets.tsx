/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_composable_setting_widgets.dart`.
 *
 * Composable setting board widgets, pin/add widget dialogs, and activity summary card.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSettingWidgetSlotItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly pinned?: boolean;
}

export type PtiloWidgetPresentation = "widget" | "native";

export interface PtiloComposableDialogProps {
  readonly open?: boolean;
  readonly title?: string;
  readonly items?: readonly PtiloSettingWidgetSlotItem[];
  readonly presentation?: PtiloWidgetPresentation;
  readonly onChangePresentation?: (next: PtiloWidgetPresentation) => void;
  readonly onSelect?: (item: PtiloSettingWidgetSlotItem) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

function PresentationModeGroup(props: {
  readonly value: () => PtiloWidgetPresentation;
  readonly onChange: (next: PtiloWidgetPresentation) => void;
  readonly testID: string;
}): JSX.Element {
  return (
    <ButtonGroup testID={props.testID} variant="connected" size="extraSmall" spacing={2}>
      <ButtonGroupItem
        selected={props.value() === "widget"}
        label="小组件化"
        onPress={() => props.onChange("widget")}
      />
      <ButtonGroupItem
        selected={props.value() === "native"}
        label="原样嵌入"
        onPress={() => props.onChange("native")}
      />
    </ButtonGroup>
  );
}

/** List of composable setting entries. */
export function Tree_ptiloComposableSettingEntries(
  props: { readonly items?: readonly PtiloSettingWidgetSlotItem[]; readonly onSelect?: (item: PtiloSettingWidgetSlotItem) => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  return (
    <View style={{ rowGap: 6 }}>
      {items().map((item) => (
        <View
          role="button"
          accessibilityLabel={item.title}
          accessibilityState={{ selected: Boolean(item.pinned) }}
          onPress={() => props.onSelect?.(item)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
              {item.title}
            </Text>
            {item.subtitle ? (
              <Text style={{ flexShrink: 1, fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>
          <Text style={{ flexShrink: 0, fontSize: 12, color: theme().colors.primary }}>
            {item.pinned ? "已固定" : "添加"}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Individual slot card inside the top settings widget board. */
export function Tree_buildPtiloSettingBoardSlot(
  props: {
    readonly item?: PtiloSettingWidgetSlotItem;
    readonly onPress?: (item: PtiloSettingWidgetSlotItem) => void;
    readonly onRemove?: (id: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const item = () => props.item ?? { id: "slot", title: "快捷入口" };

  return (
    <View
      role="button"
      accessibilityLabel={item().title}
      onPress={() => props.onPress?.(item())}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        minWidth: 140,
        maxWidth: "100%",
        rowGap: 4,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
        <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          {item().title}
        </Text>
        {props.onRemove ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel={`移除 ${item().title}`}
            onPress={() => props.onRemove?.(item().id)}
          >
            ×
          </Button>
        ) : null}
      </View>
      {item().subtitle ? (
        <Text style={{ flexShrink: 1, fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {item().subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/** Compact activity summary widget for settings home. */
export function Tree__PtiloSettingsActivityWidgetState_build(
  props: { readonly title?: string; readonly summary?: string; readonly metricLabel?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      accessibilityLabel={`${props.title ?? "设置概览"}：${props.metricLabel ?? "已就绪"}`}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.primaryContainer,
        rowGap: 4,
      }}
    >
      <Text style={{ flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onPrimaryContainer }}>
        {props.title ?? "设置概览"}
      </Text>
      <Text style={{ flexShrink: 1, fontSize: 18, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
        {props.metricLabel ?? "已就绪"}
      </Text>
      {props.summary ? (
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onPrimaryContainer }}>
          {props.summary}
        </Text>
      ) : null}
    </View>
  );
}

/** Dialog to pin a setting item to the quick board. */
export function Tree_showPtiloPinSettingDialog(
  props: PtiloComposableDialogProps = {},
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const localPresentation = signal<PtiloWidgetPresentation>(props.presentation ?? "widget");
  const presentation = () => props.presentation ?? localPresentation();
  const setPresentation = (next: PtiloWidgetPresentation) => {
    localPresentation.set(next);
    props.onChangePresentation?.(next);
  };
  if (!props.open) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_pin_setting_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "固定设置快捷方式"}
      </Text>
      <Divider />
      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
          展示形态
        </Text>
        <PresentationModeGroup
          testID="ptilo_pin_setting_presentation_group"
          value={presentation}
          onChange={setPresentation}
        />
      </View>
      <Tree_ptiloComposableSettingEntries items={props.items} onSelect={props.onSelect} />
      <View style={{ alignItems: "flex-end" }}>
        <Button variant="text" size="small" accessibilityLabel="关闭" onPress={() => props.onClose?.()}>
          关闭
        </Button>
      </View>
    </View>
  );
}

/** Dialog to add a composable widget card to the settings board. */
export function Tree_showPtiloAddSettingWidgetDialog(
  props: PtiloComposableDialogProps = {},
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const localPresentation = signal<PtiloWidgetPresentation>(props.presentation ?? "widget");
  const presentation = () => props.presentation ?? localPresentation();
  const setPresentation = (next: PtiloWidgetPresentation) => {
    localPresentation.set(next);
    props.onChangePresentation?.(next);
  };
  if (!props.open) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_add_setting_widget_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "添加设置小组件"}
      </Text>
      <Divider />
      <PresentationModeGroup
        testID="ptilo_add_widget_presentation_group"
        value={presentation}
        onChange={setPresentation}
      />
      <Tree_ptiloComposableSettingEntries items={props.items} onSelect={props.onSelect} />
      <View style={{ alignItems: "flex-end" }}>
        <Button variant="text" size="small" accessibilityLabel="关闭" onPress={() => props.onClose?.()}>
          关闭
        </Button>
      </View>
    </View>
  );
}

/** Top board container displaying pinned setting slots and add button. */
export function Tree__PtiloPageTopWidgetBoardState_build(
  props: {
    readonly items?: readonly PtiloSettingWidgetSlotItem[];
    readonly onPressItem?: (item: PtiloSettingWidgetSlotItem) => void;
    readonly onRemoveItem?: (id: string) => void;
    readonly onAddWidget?: () => void;
  } = {},
): JSX.Element {
  const items = () => props.items ?? [];

  return (
    <View testID="ptilo_page_top_widget_board" style={{ rowGap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {items().map((item) => (
          <Tree_buildPtiloSettingBoardSlot
            item={item}
            onPress={props.onPressItem}
            onRemove={props.onRemoveItem}
          />
        ))}
        {props.onAddWidget ? (
          <Button
            variant="tonal"
            size="small"
            shape="round"
            accessibilityLabel="添加小组件"
            onPress={() => props.onAddWidget?.()}
          >
            + 添加
          </Button>
        ) : null}
      </View>
    </View>
  );
}

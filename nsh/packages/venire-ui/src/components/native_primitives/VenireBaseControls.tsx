/**
 * NSH-70 `nsh/base` Behavioral Primitives:
 * - `VenireColorPickerPanel` (`ColorPicker` + `ColorSwatch` + `ColorField`)
 * - `VenireMarkdownView` (`TextView`)
 * - `VenireToastOverlay` (`ToastStack` + `Toast`)
 */
import { Text, View } from "nsh";
import { ColorField, ColorPicker, ColorSwatch, TextView, Toast, ToastStack } from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface VenireColorPickerPanelProps {
  readonly value: () => string;
  readonly swatches?: readonly string[];
  readonly onChange?: (hex: string) => void;
  readonly onChangeEnd?: (hex: string) => void;
  readonly testID?: string;
}

export function VenireColorPickerPanel(props: VenireColorPickerPanelProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      testID={props.testID ?? "venire_base_color_picker"}
      class="flex-col gap-[8px] p-[12px] rounded-[14px]"
      style={{
        backgroundColor: colors().surfaceContainerLow,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <ColorPicker
        value={props.value()}
        format="hex"
        onChange={(e) => props.onChange?.(e.formatted)}
        onChangeEnd={(e) => props.onChangeEnd?.(e.formatted)}
        class="flex-row items-center gap-[10px]"
      >
        <ColorSwatch
          color={props.value()}
          class="w-[28px] h-[28px] rounded-[8px]"
          style={{ borderWidth: 1, borderColor: colors().outlineVariant }}
        />
        <ColorField
          accessibilityLabel="主题色十六进制值"
          class="px-[10px] py-[6px] rounded-[10px] text-[12px]"
          style={{
            backgroundColor: colors().surfaceContainerHigh,
            color: colors().onSurface,
            minWidth: 100,
          }}
        />
      </ColorPicker>
      {props.swatches && props.swatches.length > 0 ? (
        <View class="flex-row flex-wrap gap-[6px]">
          {props.swatches.map((hex) => (
            <View
              testID={`color_swatch_${hex.replace("#", "")}`}
              role="button"
              accessibilityLabel={`选择颜色 ${hex}`}
              onPress={() => {
                props.onChange?.(hex);
                props.onChangeEnd?.(hex);
              }}
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                backgroundColor: hex,
                borderWidth: props.value().toUpperCase() === hex.toUpperCase() ? 2 : 1,
                borderColor: props.value().toUpperCase() === hex.toUpperCase() ? colors().primary : colors().outlineVariant,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireMarkdownViewProps {
  readonly markdown: () => string;
  readonly onLinkPress?: (url: string) => void;
  readonly testID?: string;
}

export function VenireMarkdownView(props: VenireMarkdownViewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      testID={props.testID ?? "venire_base_text_view"}
      class="p-[12px] rounded-[14px]"
      style={{
        backgroundColor: colors().surfaceContainerLow,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <TextView
        markdown={props.markdown()}
        selectable
        onLinkPress={(e) => props.onLinkPress?.(e.url)}
        style={{ color: colors().onSurface, fontSize: 13 }}
      />
    </View>
  );
}

export interface VenireToastEntry {
  readonly id: string;
  readonly message: string;
  readonly tone?: "info" | "success" | "error";
}

export interface VenireToastOverlayProps {
  readonly toasts: () => readonly VenireToastEntry[];
  readonly onDismiss: (id: string) => void;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly testID?: string;
}

export function VenireToastOverlay(props: VenireToastOverlayProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <ToastStack
      testID={props.testID ?? "venire_base_toast_stack"}
      placement="bottomRight"
      onExpandedChange={(e) => props.onExpandedChange?.(e.expanded)}
      onCancel={() => {
        const list = props.toasts();
        if (list.length > 0) props.onDismiss(list[list.length - 1].id);
      }}
      style={{ width: 280 }}
    >
      {props.toasts().map((item) => {
        const isError = item.tone === "error";
        return (
          <Toast
            testID={`venire_toast_${item.id}`}
            role={isError ? "alert" : "status"}
            accessibilityLabel={item.message}
            swipeDirection="right"
            onDismissRequest={() => props.onDismiss(item.id)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: isError ? colors().errorContainer : colors().secondaryContainer,
              borderWidth: 1,
              borderColor: colors().outlineVariant,
            }}
          >
            <Text
              class="text-[12px] font-medium"
              style={{
                color: isError ? colors().onErrorContainer : colors().onSecondaryContainer,
              }}
            >
              {item.message}
            </Text>
          </Toast>
        );
      })}
    </ToastStack>
  );
}

/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_mode_settings.dart`.
 *
 * Network mode section and transport picker panel.
 */

import { Each, Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloNetworkTransportOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
}

const DEFAULT_TRANSPORT_OPTIONS: readonly PtiloNetworkTransportOption[] = [
  { id: "direct", label: "直连", description: "免代理直连目标站点" },
  { id: "system", label: "系统代理", description: "遵循操作系统代理设置" },
  { id: "http", label: "HTTP 代理", description: "使用自定义 HTTP 代理地址" },
  { id: "socks5", label: "SOCKS5 代理", description: "使用自定义 SOCKS5 代理地址" },
];

/** Transport mode picker panel matching `PtiloNetworkModeSection._showTransportPicker`. */
export function Tree_PtiloNetworkModeSection__showTransportPicker(
  props: {
    readonly open?: boolean;
    readonly selectedMode?: string;
    readonly options?: readonly PtiloNetworkTransportOption[];
    readonly onSelect?: (modeId: string) => void;
    readonly onClose?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open) return null;
  const options = () => props.options ?? DEFAULT_TRANSPORT_OPTIONS;

  return (
    <View
      testID={props.testID ?? "ptilo_network_transport_picker"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface }}>
          选择传输模式
        </Text>
        <Button variant="text" size="extraSmall" accessibilityLabel="关闭" onPress={() => props.onClose?.()}>
          关闭
        </Button>
      </View>
      <Divider />
      <Each items={options()} key={(opt, idx) => `transport_${opt.id}_${idx}`}>
        {(opt) => {
          const selected = () => props.selectedMode === opt.id;
          return (
            <View
              role="button"
              accessibilityLabel={opt.label}
              accessibilityState={{ selected: selected() }}
              onPress={() => {
                props.onSelect?.(opt.id);
                props.onClose?.();
              }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: selected()
                  ? theme().colors.primaryContainer
                  : theme().colors.surfaceContainerLow,
                rowGap: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: selected()
                    ? theme().colors.onPrimaryContainer
                    : theme().colors.onSurface,
                }}
              >
                {opt.label}
              </Text>
              {opt.description ? (
                <Text
                  style={{
                    fontSize: 11,
                    color: selected()
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurfaceVariant,
                  }}
                >
                  {opt.description}
                </Text>
              ) : null}
            </View>
          );
        }}
      </Each>
    </View>
  );
}

/** Network mode settings section with current mode summary and picker toggle. */
export function Tree_PtiloNetworkModeSection_build(
  props: {
    readonly selectedMode?: string;
    readonly options?: readonly PtiloNetworkTransportOption[];
    readonly onChangeMode?: (modeId: string) => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [pickerOpen, setPickerOpen] = signal(false);
  const mode = () => props.selectedMode ?? "direct";
  const options = () => props.options ?? DEFAULT_TRANSPORT_OPTIONS;
  const currentLabel = () =>
    options().find((o) => o.id === mode())?.label ?? mode();

  return (
    <View testID={props.testID ?? "ptilo_network_mode_section"} style={{ rowGap: 8 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
            网络传输模式
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {`当前：${currentLabel()}`}
          </Text>
        </View>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="切换网络传输模式"
          onPress={() => setPickerOpen(!pickerOpen())}
        >
          切换
        </Button>
      </View>

      <Tree_PtiloNetworkModeSection__showTransportPicker
        open={pickerOpen()}
        selectedMode={mode()}
        options={options()}
        onSelect={props.onChangeMode}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

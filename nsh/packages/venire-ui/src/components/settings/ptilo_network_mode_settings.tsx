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

const MODE_LABEL_FALLBACKS: Readonly<Record<string, string>> = {
  direct: "直连",
  system: "系统代理",
  http: "HTTP 代理",
  socks5: "SOCKS5 代理",
};

function normalizeModeId(modeId: string): string {
  return modeId.trim().toLowerCase();
}

function resolveModeLabel(
  modeId: string,
  options: readonly PtiloNetworkTransportOption[],
): string {
  const normalized = normalizeModeId(modeId);
  const matched = options.find((o) => normalizeModeId(o.id) === normalized)?.label;
  if (matched) return matched;
  return MODE_LABEL_FALLBACKS[normalized] ?? "自定义模式";
}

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
  const selectedId = () => normalizeModeId(props.selectedMode ?? "direct");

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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <Text
          style={{
            flexShrink: 1,
            minWidth: 0,
            fontSize: 14,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          选择传输模式
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="关闭传输模式选择器"
          accessibilityState={{ disabled: false }}
          onPress={() => props.onClose?.()}
        >
          关闭
        </Button>
      </View>
      <Divider />
      {options().length === 0 ? (
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无可选传输模式
        </Text>
      ) : (
        <Each items={options()} key={(opt, idx) => `transport_${opt.id}_${idx}`}>
          {(opt) => {
            const selected = () => selectedId() === normalizeModeId(opt.id);
            return (
              <View
                role="button"
                accessibilityLabel={
                  opt.description ? `${opt.label}，${opt.description}` : opt.label
                }
                accessibilityState={{ selected: selected() }}
                onPress={() => {
                  props.onSelect?.(opt.id);
                  props.onClose?.();
                }}
                style={{
                  minWidth: 0,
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
                    flexShrink: 1,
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
                      flexShrink: 1,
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
      )}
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
  const mode = () => normalizeModeId(props.selectedMode ?? "direct") || "direct";
  const options = () => props.options ?? DEFAULT_TRANSPORT_OPTIONS;
  const currentLabel = () => resolveModeLabel(mode(), options());

  return (
    <View testID={props.testID ?? "ptilo_network_mode_section"} style={{ rowGap: 8 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View style={{ flexShrink: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            style={{
              flexShrink: 1,
              fontSize: 14,
              fontWeight: "600",
              color: theme().colors.onSurface,
            }}
          >
            网络传输模式
          </Text>
          <Text
            style={{
              flexShrink: 1,
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {`当前：${currentLabel()}`}
          </Text>
        </View>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel={
            pickerOpen() ? "收起网络传输模式选择器" : "切换网络传输模式"
          }
          accessibilityState={{ expanded: pickerOpen() }}
          onPress={() => setPickerOpen(!pickerOpen())}
        >
          {pickerOpen() ? "收起" : "切换"}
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

// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_native_drag.dart
import { type JSX, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { DOWNLOAD, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../components/expressive/expressive_theme";

export interface NativeDragWrapperProps {
  readonly enabled?: () => boolean;
  readonly label?: string;
  readonly onDragStart?: () => void;
  readonly children?: JSX.Element;
}

export function Tree_wrapArtworkDrag(props: NativeDragWrapperProps) {
  return (
    <View
      accessibilityLabel={props.label}
      class="relative"
      onPress={props.enabled?.() === false ? undefined : props.onDragStart}
    >
      {props.children ?? null}
    </View>
  );
}

export function Tree_wrapDownloadDrag(props: NativeDragWrapperProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      accessibilityLabel={props.label ?? "拖拽下载项"}
      class="relative flex-row items-center gap-[6px]"
      onPress={props.enabled?.() === false ? undefined : props.onDragStart}
    >
      <Icon source={DOWNLOAD} size={14} color={colors().onSurfaceVariant} />
      {props.children ?? null}
    </View>
  );
}

export interface PtiloSearchDropProps {
  readonly active?: () => boolean;
  readonly hint?: string;
  readonly onDrop?: (payload: string) => void;
  readonly children?: JSX.Element;
}

export function Tree_PtiloSearchDrop_build(props: PtiloSearchDropProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const isActive = () => (props.active ? props.active() : false);

  return (
    <View
      accessibilityLabel={props.hint ?? "拖入图片或标签以搜索"}
      class="relative rounded-[16px]"
      style={{
        borderWidth: isActive() ? 2 : 0,
        borderColor: isActive() ? colors().primary : "transparent",
        backgroundColor: isActive() ? colors().primaryContainer : "transparent",
      }}
    >
      {props.children ?? null}
      {isActive() ? (
        <View
          class="absolute inset-0 rounded-[16px] items-center justify-center flex-row gap-[6px]"
          style={{ backgroundColor: colors().primaryContainer }}
        >
          <Icon source={SEARCH} size={18} color={colors().onPrimaryContainer} />
          <Text class="text-[13px] font-semibold" style={{ color: colors().onPrimaryContainer }}>
            {props.hint ?? "释放以搜索"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

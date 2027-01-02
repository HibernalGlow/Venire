// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_native_drag.dart
// NSH-70: Adopts native NSH `dragValue` / `canDrop` / `onDragOver` / `onDrop`
// while keeping UI hover feedback local and committing only on drop.
import { type JSX, signal, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { DOWNLOAD, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../components/expressive/expressive_theme";

export interface PtiloNativeDragPayload {
  readonly kind: "artwork" | "download" | "widget";
  readonly id: string;
  readonly label?: string;
}

export interface NativeDragWrapperProps {
  readonly enabled?: () => boolean;
  readonly label?: string;
  readonly dragPayload?: PtiloNativeDragPayload | string;
  readonly onDragStart?: () => void;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

function normalizeDragPayload(
  fallbackKind: "artwork" | "download",
  props: NativeDragWrapperProps,
): PtiloNativeDragPayload {
  if (props.dragPayload && typeof props.dragPayload === "object") {
    return props.dragPayload;
  }
  const raw = typeof props.dragPayload === "string" ? props.dragPayload : (props.label ?? fallbackKind);
  return { kind: fallbackKind, id: raw, label: props.label ?? raw };
}

export function Tree_wrapArtworkDrag(props: NativeDragWrapperProps) {
  const isEnabled = () => props.enabled?.() !== false;
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      class="relative"
      dragValue={isEnabled() ? normalizeDragPayload("artwork", props) : undefined}
      onPress={isEnabled() ? props.onDragStart : undefined}
    >
      {props.children ?? null}
    </View>
  );
}

export function Tree_wrapDownloadDrag(props: NativeDragWrapperProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const isEnabled = () => props.enabled?.() !== false;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label ?? "拖拽下载项"}
      class="relative flex-row items-center gap-[6px]"
      dragValue={isEnabled() ? normalizeDragPayload("download", props) : undefined}
      onPress={isEnabled() ? props.onDragStart : undefined}
    >
      <Icon source={DOWNLOAD} size={14} color={colors().onSurfaceVariant} />
      {props.children ?? null}
    </View>
  );
}

export interface PtiloSearchDropProps {
  readonly active?: () => boolean;
  readonly hint?: string;
  readonly testID?: string;
  readonly canDropPayload?: (value: unknown) => boolean;
  readonly onDrop?: (payload: string) => void;
  readonly children?: JSX.Element;
}

function extractDropPayloadText(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  if (value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if (typeof rec.id === "string" && rec.id.trim().length > 0) return rec.id.trim();
    if (typeof rec.label === "string" && rec.label.trim().length > 0) return rec.label.trim();
  }
  return null;
}

export function Tree_PtiloSearchDrop_build(props: PtiloSearchDropProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const localDragOver = signal(false);
  const isActive = () => (props.active ? props.active() : false) || localDragOver();

  const canDrop = (value: unknown): boolean => {
    if (props.canDropPayload) return props.canDropPayload(value);
    return extractDropPayloadText(value) !== null;
  };

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.hint ?? "拖入图片或标签以搜索"}
      class="relative rounded-[16px]"
      canDrop={canDrop}
      onDragEnter={() => {
        if (!localDragOver()) localDragOver.set(true);
      }}
      onDragOver={() => {
        if (!localDragOver()) localDragOver.set(true);
      }}
      onDragLeave={() => {
        if (localDragOver()) localDragOver.set(false);
      }}
      onDrop={(e) => {
        localDragOver.set(false);
        const payload = extractDropPayloadText(e.value);
        if (payload) props.onDrop?.(payload);
      }}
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

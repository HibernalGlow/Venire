// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_widgets.dart

import { Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";
import type { PtiloPathVariableSpec } from "./ptilo_download_path_planner_widgets";

export interface ActionPillProps {
  readonly icon?: DownloadGlyphName;
  readonly label: string;
  readonly enabled?: boolean | (() => boolean);
  readonly destructive?: boolean;
  readonly onPress?: () => void;
}

export function ActionPill(props: ActionPillProps) {
  const theme = useVenireExpressiveTheme();
  const isEnabled = () =>
    props.enabled === undefined
      ? true
      : typeof props.enabled === "function"
        ? props.enabled()
        : props.enabled;

  const colors = () => {
    const scheme = theme().scheme;
    if (!isEnabled()) {
      return {
        bg: scheme.surfaceContainerHigh,
        fg: scheme.onSurfaceVariant,
        opacity: 0.45,
      };
    }
    if (props.destructive) {
      return {
        bg: scheme.error,
        fg: scheme.onError,
        opacity: 1,
      };
    }
    return {
      bg: scheme.surfaceContainerLowest,
      fg: scheme.onSurface,
      opacity: 1,
    };
  };

  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={() => ({ disabled: !isEnabled() })}
      onClick={() => {
        if (isEnabled()) props.onPress?.();
      }}
      style={() => ({
        cursor: isEnabled() ? "pointer" : "default",
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 4,
        paddingHorizontal: 11,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: colors().bg,
        opacity: colors().opacity,
      })}
    >
      <DownloadGlyph
        name={props.icon ?? "sliders"}
        size={14}
        color={() => colors().fg}
      />
      <Text
        style={() => ({
          fontSize: 11,
          flexShrink: 1,
          fontWeight: "700",
          color: colors().fg,
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface VariablePaletteChipProps {
  readonly spec: PtiloPathVariableSpec;
  readonly compact?: boolean;
  readonly onPress?: () => void;
}

export function VariablePaletteChip(props: VariablePaletteChipProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => {
    const scheme = theme().scheme;
    if (props.spec.toneIndex === 1) {
      return {
        bg: scheme.secondaryContainer,
        fg: scheme.onSecondaryContainer,
      };
    }
    if (props.spec.toneIndex === 2) {
      return {
        bg: scheme.tertiaryContainer,
        fg: scheme.onTertiaryContainer,
      };
    }
    return {
      bg: scheme.primaryContainer,
      fg: scheme.onPrimaryContainer,
    };
  };

  return (
    <View
      role="button"
      accessibilityLabel={`添加变量标签：${props.spec.label} ${props.spec.raw}`}
      accessibilityState={{ disabled: false }}
      onClick={() => props.onPress?.()}
      style={() => ({
        cursor: "pointer",
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 4,
        paddingHorizontal: props.compact ? 11 : 12,
        paddingVertical: props.compact ? 8 : 7,
        borderRadius: 999,
        backgroundColor: colors().bg,
      })}
    >
      <DownloadGlyph
        name={props.spec.icon ?? "layers"}
        size={14}
        color={() => colors().fg}
      />
      <Text
        style={() => ({
          fontSize: 12,
          flexShrink: 1,
          fontWeight: "800",
          color: colors().fg,
        })}
      >
        {props.spec.label}
      </Text>
      <Text
        style={() => ({
          fontSize: 10,
          flexShrink: 1,
          fontWeight: "600",
          color: colors().fg,
          opacity: 0.72,
        })}
      >
        {props.spec.raw}
      </Text>
    </View>
  );
}

export interface SeparatorPaletteChipProps {
  readonly label: string;
  readonly icon?: DownloadGlyphName;
  readonly emphasized?: boolean;
  readonly onPress?: () => void;
}

export function SeparatorPaletteChip(props: SeparatorPaletteChipProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={`插入符号：${props.label}`}
      accessibilityState={{ disabled: false }}
      onClick={() => props.onPress?.()}
      style={() => ({
        cursor: "pointer",
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: props.emphasized
          ? theme().scheme.tertiaryContainer
          : theme().scheme.surfaceContainerHigh,
      })}
    >
      <Show when={() => props.icon !== undefined}>
        <DownloadGlyph
          name={() => props.icon ?? "sliders"}
          size={14}
          color={() =>
            props.emphasized
              ? theme().scheme.onTertiaryContainer
              : theme().scheme.onSurface
          }
        />
      </Show>
      <Text
        style={() => ({
          fontSize: 12,
          flexShrink: 1,
          fontWeight: "800",
          color: props.emphasized
            ? theme().scheme.onTertiaryContainer
            : theme().scheme.onSurface,
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function Tree__ActionPill_build(props: Partial<ActionPillProps>) {
  return (
    <ActionPill
      icon={props.icon}
      label={props.label ?? ""}
      enabled={props.enabled}
      destructive={props.destructive}
      onPress={props.onPress}
    />
  );
}

export function Tree__SeparatorPaletteChip_build(
  props: Partial<SeparatorPaletteChipProps>,
) {
  return (
    <SeparatorPaletteChip
      label={props.label ?? ""}
      icon={props.icon}
      emphasized={props.emphasized}
      onPress={props.onPress}
    />
  );
}

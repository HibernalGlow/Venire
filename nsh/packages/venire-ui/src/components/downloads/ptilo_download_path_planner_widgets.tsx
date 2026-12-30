// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_path_planner_widgets.dart

import { Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph, type DownloadGlyphName } from "./DownloadGlyph";

export type PtiloPathTokenKind = "variable" | "folder" | "separator" | "literal";

export interface PtiloPathToken {
  readonly id: string;
  readonly kind: PtiloPathTokenKind;
  readonly raw: string;
}

export interface PtiloPathVariableSpec {
  readonly raw: string;
  readonly label: string;
  readonly toneIndex: 0 | 1 | 2;
  readonly icon?: DownloadGlyphName;
}

export interface PtiloPathPreset {
  readonly id: string;
  readonly label: string;
  readonly template: string;
  readonly icon?: DownloadGlyphName;
}

export const K_PTILO_PATH_VARIABLES: readonly PtiloPathVariableSpec[] = [
  { raw: "{source}", label: "来源站点", toneIndex: 0, icon: "globe" },
  { raw: "{artist}", label: "画师 / 作者", toneIndex: 1, icon: "open" },
  { raw: "{title}", label: "作品标题", toneIndex: 1, icon: "image" },
  { raw: "{id}", label: "作品 ID", toneIndex: 0, icon: "layers" },
  { raw: "{page}", label: "页码", toneIndex: 2, icon: "layers" },
  { raw: "{date}", label: "日期", toneIndex: 2, icon: "history" },
  { raw: "{ext}", label: "扩展名", toneIndex: 0, icon: "storage" },
];

export const K_PTILO_PATH_PRESETS: readonly PtiloPathPreset[] = [
  {
    id: "default",
    label: "站点 / 画师 / 作品",
    template: "{source}/{artist}/{id}_{page}.{ext}",
    icon: "layers",
  },
  {
    id: "flat",
    label: "平铺文件名",
    template: "{source}_{artist}_{id}_{page}.{ext}",
    icon: "image",
  },
  {
    id: "date",
    label: "按日期归档",
    template: "{date}/{source}/{id}_{title}.{ext}",
    icon: "history",
  },
];

export function findPtiloPathVariableSpec(
  raw: string,
): PtiloPathVariableSpec | undefined {
  return K_PTILO_PATH_VARIABLES.find((spec) => spec.raw === raw);
}

export interface PreviewSegmentPillProps {
  readonly icon?: DownloadGlyphName;
  readonly label: string;
  readonly backgroundColor?: string | (() => string);
  readonly color?: string | (() => string);
  readonly bold?: boolean;
}

export function PreviewSegmentPill(props: PreviewSegmentPillProps) {
  const theme = useVenireExpressiveTheme();
  const resolveBg = () =>
    typeof props.backgroundColor === "function"
      ? props.backgroundColor()
      : (props.backgroundColor ?? theme().scheme.surfaceContainerHigh);
  const resolveFg = () =>
    typeof props.color === "function"
      ? props.color()
      : (props.color ?? theme().scheme.onSurface);
  return (
    <View
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
        backgroundColor: resolveBg(),
      })}
    >
      <DownloadGlyph
        name={props.icon ?? "storage"}
        size={13}
        color={resolveFg}
      />
      <Text
        style={() => ({
          fontSize: 11,
          flexShrink: 1,
          fontWeight: props.bold ? "800" : "700",
          color: resolveFg(),
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

export interface PresetPillButtonProps {
  readonly preset: PtiloPathPreset;
  readonly selected?: boolean | (() => boolean);
  readonly onPress?: () => void;
}

export function PresetPillButton(props: PresetPillButtonProps) {
  const theme = useVenireExpressiveTheme();
  const isSelected = () =>
    typeof props.selected === "function"
      ? props.selected()
      : Boolean(props.selected);

  return (
    <Pressable
      role="button"
      accessibilityLabel={`应用路径预设：${props.preset.label}`}
      accessibilityState={() => ({ selected: isSelected() })}
      onPress={() => props.onPress?.()}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: isSelected() ? 14 : 999,
        backgroundColor: isSelected()
          ? theme().scheme.primaryContainer
          : theme().scheme.surfaceContainerHigh,
      })}
    >
      <DownloadGlyph
        name={props.preset.icon ?? "layers"}
        size={14}
        color={() =>
          isSelected()
            ? theme().scheme.onPrimaryContainer
            : theme().scheme.onSurfaceVariant
        }
      />
      <Text
        style={() => ({
          fontSize: 12,
          flexShrink: 1,
          fontWeight: isSelected() ? "800" : "600",
          color: isSelected()
            ? theme().scheme.onPrimaryContainer
            : theme().scheme.onSurfaceVariant,
        })}
      >
        {props.preset.label}
      </Text>
    </Pressable>
  );
}

export interface ComposerTokenChipProps {
  readonly token: PtiloPathToken;
  readonly selected?: boolean | (() => boolean);
  readonly onPress?: () => void;
  readonly onDelete?: () => void;
}

export function ComposerTokenChip(props: ComposerTokenChipProps) {
  const theme = useVenireExpressiveTheme();
  const isSelected = () =>
    typeof props.selected === "function"
      ? props.selected()
      : Boolean(props.selected);

  const spec = () =>
    props.token.kind === "variable"
      ? findPtiloPathVariableSpec(props.token.raw)
      : undefined;

  const colors = () => {
    const scheme = theme().scheme;
    if (props.token.kind === "variable") {
      if (isSelected()) {
        return { bg: scheme.primary, fg: scheme.onPrimary };
      }
      const tone = spec()?.toneIndex ?? 0;
      if (tone === 1) {
        return {
          bg: scheme.secondaryContainer,
          fg: scheme.onSecondaryContainer,
        };
      }
      if (tone === 2) {
        return {
          bg: scheme.tertiaryContainer,
          fg: scheme.onTertiaryContainer,
        };
      }
      return {
        bg: scheme.primaryContainer,
        fg: scheme.onPrimaryContainer,
      };
    }
    if (props.token.kind === "folder") {
      return isSelected()
        ? { bg: scheme.tertiary, fg: scheme.onTertiary }
        : { bg: scheme.tertiaryContainer, fg: scheme.onTertiaryContainer };
    }
    if (props.token.kind === "separator") {
      return isSelected()
        ? { bg: scheme.primary, fg: scheme.onPrimary }
        : { bg: scheme.surfaceContainerHigh, fg: scheme.onSurface };
    }
    return isSelected()
      ? { bg: scheme.secondary, fg: scheme.onSecondary }
      : { bg: scheme.surfaceContainerHighest, fg: scheme.onSurface };
  };

  const title = () => {
    if (props.token.kind === "variable") {
      return spec()?.label ?? props.token.raw;
    }
    if (props.token.kind === "folder") {
      return "/";
    }
    return props.token.raw;
  };

  const iconName = (): DownloadGlyphName | undefined => {
    if (props.token.kind === "variable") {
      return spec()?.icon ?? "sliders";
    }
    if (props.token.kind === "folder") {
      return "storage";
    }
    return undefined;
  };

  return (
    <Pressable
      role="button"
      accessibilityLabel={() => `路径标签：${title()}`}
      accessibilityState={() => ({ selected: isSelected() })}
      onPress={() => props.onPress?.()}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        flexShrink: 1,
        maxWidth: "100%",
        gap: 5,
        paddingHorizontal: props.token.kind === "separator" ? 10 : 11,
        paddingVertical: 8,
        borderRadius: isSelected()
          ? 12
          : props.token.kind === "separator"
            ? 10
            : 999,
        backgroundColor: colors().bg,
      })}
    >
      <Show when={() => iconName() !== undefined}>
        <DownloadGlyph
          name={() => iconName() ?? "sliders"}
          size={14}
          color={() => colors().fg}
        />
      </Show>
      <Text
        style={() => ({
          fontSize: 12,
          flexShrink: 1,
          fontWeight: "800",
          color: colors().fg,
        })}
      >
        {title}
      </Text>
      <Show when={() => props.token.kind === "variable" && spec() !== undefined}>
        <Text
          style={() => ({
            fontSize: 10,
            flexShrink: 1,
            fontWeight: "600",
            color: colors().fg,
            opacity: 0.72,
          })}
        >
          {props.token.raw}
        </Text>
      </Show>
      <Show when={isSelected}>
        <Pressable
          role="button"
          accessibilityLabel={() => `删除标签：${title()}`}
          accessibilityState={{ disabled: false }}
          onPress={() => props.onDelete?.()}
          style={{ paddingLeft: 2, flexShrink: 0 }}
        >
          <DownloadGlyph name="close" size={14} color={() => colors().fg} />
        </Pressable>
      </Show>
    </Pressable>
  );
}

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
        bg: scheme.errorContainer,
        fg: scheme.onErrorContainer,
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
    <Pressable
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={() => ({ disabled: !isEnabled() })}
      disabled={() => !isEnabled()}
      onPress={() => {
        if (isEnabled()) props.onPress?.();
      }}
      style={() => ({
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
    </Pressable>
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
    <Pressable
      role="button"
      accessibilityLabel={`添加变量标签：${props.spec.label} ${props.spec.raw}`}
      accessibilityState={{ disabled: false }}
      onPress={() => props.onPress?.()}
      style={() => ({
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
    </Pressable>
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
    <Pressable
      role="button"
      accessibilityLabel={`插入符号：${props.label}`}
      accessibilityState={{ disabled: false }}
      onPress={() => props.onPress?.()}
      style={() => ({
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
    </Pressable>
  );
}

export function Tree__PreviewSegmentPill_build(
  props: Partial<PreviewSegmentPillProps>,
) {
  return (
    <PreviewSegmentPill
      icon={props.icon}
      label={props.label ?? ""}
      backgroundColor={props.backgroundColor}
      color={props.color}
      bold={props.bold}
    />
  );
}

export function Tree__PresetPillButton_build(
  props: Partial<PresetPillButtonProps>,
) {
  return (
    <PresetPillButton
      preset={props.preset ?? K_PTILO_PATH_PRESETS[0]}
      selected={props.selected}
      onPress={props.onPress}
    />
  );
}

export function Tree__ComposerTokenChip_build(
  props: Partial<ComposerTokenChipProps>,
) {
  return (
    <ComposerTokenChip
      token={
        props.token ?? {
          id: "empty",
          kind: "literal",
          raw: "",
        }
      }
      selected={props.selected}
      onPress={props.onPress}
      onDelete={props.onDelete}
    />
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

export function Tree__VariablePaletteChip_build(
  props: Partial<VariablePaletteChipProps>,
) {
  return (
    <VariablePaletteChip
      spec={props.spec ?? K_PTILO_PATH_VARIABLES[0]}
      compact={props.compact}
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

/**
 * Semantic Expressive Avatar adapter reusing `nsh-m3@0.3.3` `<Shape>`, `<Avatar>`, and `<Icon>`.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_expressive_avatar.dart`
 *
 * Verified `nsh-m3@0.3.3` API note:
 * - `Shape` accepts semantic `ColorRole` only (not arbitrary hex fills). Polygon silhouettes
 *   delegate directly to `<Shape>` using deterministic `ColorRole` tones, while `person`
 *   default circular avatars delegate directly to `<Avatar>`.
 * - `resolveExpressiveAvatarPlaceholderColors()` preserves the exact Pingogram HSL palette
 *   computation for consumers that apply raw colors on custom surfaces.
 */

import { computed, Text, View, type JSX } from "nsh";
import { Avatar, Icon, Shape, type AvatarTone, type ColorRole, type MaterialShape } from "nsh-m3";
import { CHECK } from "nsh-m3/icons/rounded";
import {
  getShapePresetIndex,
  isShapeSurfaceEnabled,
  useVenireShapeConfig,
  VENIRE_SHAPE_PRESETS,
  type VenireShapeConfig,
  type VenireShapePresetId,
} from "./expressive_shapes";
import { useVenireExpressiveTheme } from "./expressive_theme";

export type VenireAvatarKind = "person" | "group" | "channel" | "forum" | "savedMessages";

export function defaultPresetForAvatarKind(kind: VenireAvatarKind): VenireShapePresetId {
  switch (kind) {
    case "group":
      return "COOKIE_9_SIDED";
    case "channel":
      return "FLOWER";
    case "savedMessages":
      return "CLOVER_4_LEAF";
    case "forum":
      return "COOKIE_12_SIDED";
    case "person":
      return "SUNNY";
  }
}

export function resolveExpressiveAvatarInitials(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = Array.from(parts[0])[0] ?? "";
    const second = Array.from(parts[1])[0] ?? "";
    return `${first}${second}`.toUpperCase();
  }
  return Array.from(trimmed).slice(0, 2).join("").toUpperCase();
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toByte = (v: number) =>
    Math.min(255, Math.max(0, Math.round((v + m) * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

const PINGOGRAM_HUES = [164, 206, 266, 44, 224, 26, 8, 134] as const;

/** Exact port of Pingogram harmonized HSL avatar placeholder colors. */
export function resolveExpressiveAvatarPlaceholderColors(input: {
  readonly seed: number;
  readonly selected: boolean;
  readonly kind: VenireAvatarKind;
  readonly isDark: boolean;
  readonly primary: string;
  readonly onPrimary: string;
}): { readonly bg: string; readonly fg: string } {
  if (input.selected) {
    return { bg: input.primary, fg: input.onPrimary };
  }
  if (input.kind === "savedMessages") {
    return {
      bg: hslToHex(8, input.isDark ? 0.56 : 0.84, input.isDark ? 0.68 : 0.72),
      fg: hslToHex(8, 0.72, input.isDark ? 0.12 : 0.16),
    };
  }
  const hue = PINGOGRAM_HUES[Math.abs(input.seed) % PINGOGRAM_HUES.length];
  return {
    bg: hslToHex(hue, input.isDark ? 0.48 : 0.76, input.isDark ? 0.68 : 0.78),
    fg: hslToHex(hue, 0.55, input.isDark ? 0.12 : 0.16),
  };
}

export function resolveExpressiveAvatarShape(input: {
  readonly kind: VenireAvatarKind;
  readonly checked?: boolean;
  readonly overrideShape?: MaterialShape | null;
  readonly followGlobalShape?: boolean;
  readonly applyGlobalShapeToPerson?: boolean;
  readonly seed?: number;
  readonly shapeConfig: VenireShapeConfig;
}): MaterialShape | null {
  if (input.overrideShape) return input.overrideShape;
  if (input.checked) return "softBurst";
  if (input.kind === "person" && !input.applyGlobalShapeToPerson) return null;
  const defaultPreset = defaultPresetForAvatarKind(input.kind);
  const presetIdx = getShapePresetIndex(defaultPreset);
  if (input.followGlobalShape === false) {
    return VENIRE_SHAPE_PRESETS[presetIdx].shape;
  }
  if (!isShapeSurfaceEnabled(input.shapeConfig, "avatar")) return null;
  const poolLen = VENIRE_SHAPE_PRESETS.length;
  const heroIdx = getShapePresetIndex(input.shapeConfig.fixedHeroPreset);
  const baseOffset = (presetIdx - heroIdx + poolLen) % poolLen;
  const salt =
    input.shapeConfig.randomTrigger === "FIXED"
      ? baseOffset
      : baseOffset + (Math.abs(input.seed ?? 0) % poolLen);
  let idx = heroIdx + salt;
  if (input.shapeConfig.randomTrigger === "ON_LAUNCH") {
    idx += input.shapeConfig.launchSeed;
  } else if (input.shapeConfig.randomTrigger === "PERIODIC") {
    idx += input.shapeConfig.launchSeed + input.shapeConfig.periodicTick;
  }
  return VENIRE_SHAPE_PRESETS[Math.abs(idx) % poolLen].shape;
}

const TONE_PAIRS: readonly { container: ColorRole; content: ColorRole; avatarTone: AvatarTone }[] = [
  { container: "primaryContainer", content: "onPrimaryContainer", avatarTone: "primary" },
  { container: "secondaryContainer", content: "onSecondaryContainer", avatarTone: "secondary" },
  { container: "tertiaryContainer", content: "onTertiaryContainer", avatarTone: "tertiary" },
];

export interface VenireExpressiveAvatarProps {
  readonly label: string;
  readonly kind?: VenireAvatarKind;
  readonly size?: number;
  readonly seed?: number;
  readonly src?: string | null;
  readonly selected?: boolean;
  readonly online?: boolean;
  readonly checked?: boolean;
  readonly iconSource?: string | null;
  readonly overrideShape?: MaterialShape | null;
  readonly followGlobalShape?: boolean;
  readonly applyGlobalShapeToPerson?: boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function VenireExpressiveAvatar(props: VenireExpressiveAvatarProps) {
  const shapeConfig = useVenireShapeConfig();
  const theme = useVenireExpressiveTheme();

  const size = () => props.size ?? 48;
  const initials = computed(() => resolveExpressiveAvatarInitials(props.label));
  const resolvedShape = computed(() =>
    resolveExpressiveAvatarShape({
      kind: props.kind ?? "person",
      checked: props.checked ?? false,
      overrideShape: props.overrideShape ?? null,
      followGlobalShape: props.followGlobalShape !== false,
      applyGlobalShapeToPerson: props.applyGlobalShapeToPerson ?? false,
      seed: props.seed ?? 0,
      shapeConfig: shapeConfig(),
    }),
  );

  const tonePair = computed(() => {
    if (props.checked || props.selected) {
      return { container: "primary" as ColorRole, content: "onPrimary" as ColorRole, avatarTone: "primary" as AvatarTone };
    }
    return TONE_PAIRS[Math.abs(props.seed ?? 0) % TONE_PAIRS.length];
  });

  const onlineDotSize = () => Math.min(15, Math.max(11, Math.round(size() * 0.28)));
  const onlineDotColor = () => theme().colors.tertiary;
  const onlineBorderColor = () =>
    props.selected ? theme().colors.secondaryContainer : theme().colors.surface;

  const renderInner = (): JSX.Element => {
    if (props.checked) {
      return <Icon source={CHECK} size={Math.round(size() * 0.5)} />;
    }
    if (props.iconSource) {
      return <Icon source={props.iconSource} size={Math.round(size() * 0.46)} />;
    }
    return (
      <Text
        style={{
          fontSize: size() >= 44 ? 14 : 12,
          fontWeight: "700",
          letterSpacing: 0.2,
        }}
      >
        {initials()}
      </Text>
    );
  };

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? (props.label.trim() ? props.label : "头像")}
      accessibilityState={{
        selected: props.selected ?? false,
        checked: props.checked ?? false,
      }}
      style={{ width: size(), height: size(), flexShrink: 0, position: "relative" }}
    >
      {resolvedShape() ? (
        <Shape
          shape={resolvedShape()!}
          size={size()}
          containerColor={tonePair().container}
          contentColor={tonePair().content}
        >
          {renderInner()}
        </Shape>
      ) : (
        <Avatar
          src={props.src ?? null}
          name={props.label}
          size={size()}
          tone={tonePair().avatarTone}
          shape="full"
          fallback={props.iconSource ? <Icon source={props.iconSource} size={Math.round(size() * 0.46)} /> : undefined}
        />
      )}

      {props.online && !props.checked ? (
        <View
          testID={props.testID ? `${props.testID}-online` : undefined}
          accessibilityLabel={`${props.label.trim() || "用户"} 在线`}
          style={{
            position: "absolute",
            right: -1,
            bottom: -1,
            width: onlineDotSize(),
            height: onlineDotSize(),
            flexShrink: 0,
            borderRadius: 999,
            backgroundColor: onlineDotColor(),
            borderWidth: 2,
            borderColor: onlineBorderColor(),
          }}
        />
      ) : null}
    </View>
  );
}

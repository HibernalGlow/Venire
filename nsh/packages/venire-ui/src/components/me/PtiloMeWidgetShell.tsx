/**
 * Shared atomic shell & primitive controls for Ptilo Me workbench widgets
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart`).
 */

import { Canvas, Text, View } from "nsh";
import { MeTinyBadge as GeneratedBadge } from "./MeTinyBadge.gen";
import { getShapeParams, type MeChromeMode, type MeSurfaceStyle } from "./me_freya_board";
import {
  drawMeOrganicBlob,
  drawMeSlantedRect,
  getMeScheme,
  meHexAlpha,
  type MeThemePalette,
} from "./me_tokens";

export type MeAccentRole = "primary" | "secondary" | "tertiary" | "neutral";

export interface MeAccentColors {
  readonly bg: string;
  readonly fg: string;
  readonly container: string;
  readonly onContainer: string;
}

export function resolveMeAccent(
  role: MeAccentRole,
  isDark: boolean,
  palette: MeThemePalette = "ptilo_sage",
): MeAccentColors {
  const s = getMeScheme(isDark, palette);
  switch (role) {
    case "primary":
      return {
        bg: s.primary,
        fg: s.onPrimary,
        container: s.primaryContainer,
        onContainer: s.onPrimaryContainer,
      };
    case "secondary":
      return {
        bg: s.secondary,
        fg: s.onSecondary,
        container: s.secondaryContainer,
        onContainer: s.onSecondaryContainer,
      };
    case "tertiary":
      return {
        bg: s.tertiary,
        fg: s.onTertiary,
        container: s.tertiaryContainer,
        onContainer: s.onTertiaryContainer,
      };
    case "neutral":
    default:
      return {
        bg: s.surfaceContainerHighest,
        fg: s.onSurface,
        container: s.surfaceContainerHigh,
        onContainer: s.onSurface,
      };
  }
}

export interface PtiloMeWidgetCardShellProps {
  readonly id: string;
  readonly testID?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly badgeText?: string;
  readonly accentRole: MeAccentRole;
  readonly surfaceStyle: MeSurfaceStyle;
  readonly chromeMode: MeChromeMode;
  readonly shapeToken: string;
  readonly isDark: () => boolean;
  readonly height?: number;
  readonly showChevron?: boolean;
  readonly onCardTap?: () => void;
  readonly onOpenFullView?: () => void;
  readonly children?: unknown;
}

export function PtiloMeWidgetCardShell(props: PtiloMeWidgetCardShellProps) {
  const s = () => getMeScheme(props.isDark());
  const accent = () => resolveMeAccent(props.accentRole, props.isDark());
  const isBorderless = () => props.surfaceStyle === "borderless" || props.surfaceStyle === "transparent";
  const isExpressiveShape = () => props.surfaceStyle === "expressiveShape";
  const isTinted = () => props.surfaceStyle === "tinted";

  const bg = () => {
    if (isBorderless() || isExpressiveShape()) return "transparent";
    if (isTinted()) return accent().container;
    return s().surfaceContainerLow;
  };

  const borderColor = () => {
    if (isBorderless() || isExpressiveShape() || isTinted()) return "transparent";
    return meHexAlpha(s().outlineVariant, 0.35);
  };

  return (
    <View
      testID={props.testID ?? `me_widget_${props.id}`}
      role={props.onCardTap ? "button" : undefined}
      onPress={props.onCardTap}
      class="flex-1 flex-col relative overflow-hidden"
      style={{
        height: props.height,
        backgroundColor: bg(),
        borderRadius: isBorderless() ? 0 : isExpressiveShape() ? 28 : 24,
        borderWidth: borderColor() === "transparent" ? 0 : 1,
        borderColor: borderColor(),
        padding: isBorderless() ? 0 : isExpressiveShape() ? 10 : 14,
      }}
    >
      {/* Expressive shape backing canvas for 1×1 Ambient expressiveShape tiles */}
      {isExpressiveShape() ? (
        <Canvas
          class="absolute left-0 top-0 w-full h-full"
          draw={(cx, sz) => {
            cx.fillStyle = accent().container;
            if (props.shapeToken === "slanted") {
              const side = Math.min(sz.width, sz.height);
              const ox = (sz.width - side * 0.94) / 2;
              const oy = (sz.height - side * 0.96) / 2;
              cx.save();
              cx.translate(ox, oy);
              drawMeSlantedRect(cx, side * 0.94, side * 0.96, side * 0.12, side * 0.2);
              cx.fill();
              cx.restore();
            } else {
              const p = getShapeParams(props.shapeToken);
              const r = Math.min(sz.width, sz.height) * 0.48;
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, r, p.lobes, p.amplitude, p.rotationRad);
              cx.fill();
            }
          }}
        />
      ) : null}

      {props.chromeMode === "header" ? (
        <View class="flex-row items-center gap-[8px] mb-[8px]">
          <View class="w-[28px] h-[28px] items-center justify-center relative">
            <Canvas
              class="absolute left-0 top-0 w-[28px] h-[28px]"
              draw={(cx, sz) => {
                const p = getShapeParams(props.shapeToken);
                drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 13.5, p.lobes, p.amplitude, p.rotationRad);
                cx.fillStyle = s().tertiaryContainer;
                cx.fill();
              }}
            />
            <View class="w-[7px] h-[7px] rounded-full" style={{ backgroundColor: s().tertiary }} />
          </View>
          <View class="flex-1 flex-col">
            <Text class="text-[13px] leading-[17px] font-bold truncate" style={{ color: s().onSurface }}>
              {props.title}
            </Text>
            {props.subtitle ? (
              <Text class="text-[10px] leading-[13px] truncate" style={{ color: s().onSurfaceVariant }}>
                {props.subtitle}
              </Text>
            ) : null}
          </View>
          {props.showChevron || props.onOpenFullView ? (
            <View
              testID={`me_widget_header_open_${props.id}`}
              role="button"
              onPress={props.onOpenFullView ?? props.onCardTap}
              class="w-[24px] h-[24px] items-center justify-center rounded-full"
            >
              <Text class="text-[16px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
                ›
              </Text>
            </View>
          ) : null}
          {props.badgeText ? (
            <MeTinyBadge text={props.badgeText} bg={s().surfaceContainerHighest} fg={s().onSurfaceVariant} />
          ) : null}
        </View>
      ) : null}

      <View class="flex-1 flex-col justify-between relative">{props.children as any}</View>
    </View>
  );
}

export function MeTinyBadge(props: {
  readonly testID?: string;
  readonly text: string;
  readonly bg: string;
  readonly fg: string;
}) {
  return <GeneratedBadge testID={props.testID} text={() => props.text} bg={() => props.bg} fg={() => props.fg} />;
}

export function MeSelectablePill(props: {
  readonly testID?: string;
  readonly text: string;
  readonly selected: boolean;
  readonly isDark: () => boolean;
  readonly dotColor?: string;
  readonly onTap?: () => void;
  readonly onPress?: () => void;
}) {
  const s = () => getMeScheme(props.isDark());
  const handlePress = () => {
    props.onTap?.();
    props.onPress?.();
  };
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityState={{ selected: props.selected }}
      onPress={handlePress}
      class="flex-1 flex-row items-center justify-center gap-[5px] px-[10px] rounded-full"
      style={{
        height: 32,
        backgroundColor: props.selected ? s().primaryContainer : s().surfaceContainerHigh,
        borderWidth: props.selected ? 1 : 0,
        borderColor: props.selected ? s().primary : "transparent",
      }}
    >
      {props.dotColor ? (
        <View class="w-[8px] h-[8px] rounded-full" style={{ backgroundColor: props.dotColor }} />
      ) : null}
      <Text
        class="text-[12px] leading-[14px] truncate"
        style={{
          color: props.selected ? s().onPrimaryContainer : s().onSurfaceVariant,
          fontWeight: props.selected ? "700" : "500",
        }}
      >
        {props.text}
      </Text>
    </View>
  );
}

export function MeSegmentedGroup(props: {
  readonly testIDPrefix?: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly selected: string;
  readonly isDark: () => boolean;
  readonly onChange?: (value: string) => void;
}) {
  const s = () => getMeScheme(props.isDark());
  return (
    <View class="flex-row gap-[2px]">
      {props.options.map((opt, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === props.options.length - 1;
        const active = () => opt.value === props.selected;
        return (
          <View
            testID={props.testIDPrefix ? `${props.testIDPrefix}_${opt.value}` : undefined}
            role="button"
            accessibilityState={{ selected: active() }}
            onPress={() => props.onChange?.(opt.value)}
            class="flex-1 items-center justify-center px-[6px]"
            style={{
              height: 32,
              backgroundColor: active() ? s().secondaryContainer : s().surfaceContainerHigh,
              borderTopLeftRadius: isFirst || active() ? 16 : 6,
              borderBottomLeftRadius: isFirst || active() ? 16 : 6,
              borderTopRightRadius: isLast || active() ? 16 : 6,
              borderBottomRightRadius: isLast || active() ? 16 : 6,
            }}
          >
            <Text
              class="text-[11px] leading-[13px] truncate"
              style={{
                color: active() ? s().onSecondaryContainer : s().onSurfaceVariant,
                fontWeight: active() ? "700" : "500",
              }}
            >
              {opt.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function MeMiniToggle(props: {
  readonly testID?: string;
  readonly label: string;
  readonly checked: boolean;
  readonly isDark: () => boolean;
  readonly onToggle?: (checked: boolean) => void;
}) {
  const s = () => getMeScheme(props.isDark());
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityState={{ checked: props.checked }}
      onPress={() => props.onToggle?.(!props.checked)}
      class="flex-row items-center justify-between gap-[6px] px-[10px]"
      style={{
        height: 32,
        borderRadius: 14,
        backgroundColor: props.checked ? meHexAlpha(s().primaryContainer, 0.72) : s().surfaceContainerHigh,
      }}
    >
      <Text class="text-[11px] leading-[13px] font-semibold truncate" style={{ color: s().onSurface }}>
        {props.label}
      </Text>
      <View
        class="w-[30px] h-[18px] rounded-full justify-center px-[2px]"
        style={{
          backgroundColor: props.checked ? s().primary : s().surfaceContainerHighest,
          alignItems: props.checked ? "flex-end" : "flex-start",
        }}
      >
        <View
          class="w-[14px] h-[14px] rounded-full"
          style={{ backgroundColor: props.checked ? s().onPrimary : s().onSurfaceVariant }}
        />
      </View>
    </View>
  );
}

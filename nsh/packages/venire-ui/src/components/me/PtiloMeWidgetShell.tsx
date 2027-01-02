/**
 * Shared atomic shell & primitive controls for Ptilo Me workbench widgets
 * (`vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart`).
 *
 * Unified on `nsh-m3@0.3.3` (`ButtonGroup`, `ButtonGroupItem`, `Chip`, `Switch`)
 * and `VenireSuperellipseSurface` continuous-corner geometry, while keeping the
 * `MeTinyBadge` -> `./MeTinyBadge` compatibility entry (rewritten from `MeTinyBadge.gen`).
 */

import { Canvas, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem, Switch } from "nsh-m3";
import { VenireSuperellipseSurface } from "../expressive/VenireSuperellipse";
import { MeTinyBadge as GeneratedBadge } from "./MeTinyBadge";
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
  readonly palette?: () => MeThemePalette;
  readonly height?: number;
  readonly showChevron?: boolean;
  readonly onCardTap?: () => void;
  readonly onOpenFullView?: () => void;
  readonly children?: unknown;
}

export function PtiloMeWidgetCardShell(props: PtiloMeWidgetCardShellProps) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const accent = () => resolveMeAccent(props.accentRole, props.isDark(), pal());
  const isBorderless = () => props.surfaceStyle === "borderless" || props.surfaceStyle === "transparent";
  const isExpressiveShape = () => props.surfaceStyle === "expressiveShape";
  const isTinted = () => props.surfaceStyle === "tinted";

  const bg = () => {
    if (isBorderless() || isExpressiveShape()) return "transparent";
    if (isTinted()) return accent().container;
    return s().surfaceContainerLow;
  };

  const borderColor = () => {
    if (isBorderless() || isExpressiveShape() || isTinted()) return undefined;
    return meHexAlpha(s().outlineVariant, 0.35);
  };

  const innerContent = (
    <>
      {props.chromeMode === "header" ? (
        <View class="flex-row items-center gap-[8px] mb-[8px] min-w-0">
          <View class="w-[28px] h-[28px] items-center justify-center relative shrink-0" style={{ flexShrink: 0 }}>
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
          <View class="flex-1 flex-col min-w-0" style={{ flexShrink: 1 }}>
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
              accessibilityLabel={`打开${props.title}`}
              accessibilityState={{ disabled: !(props.onOpenFullView ?? props.onCardTap) }}
              onPress={props.onOpenFullView ?? props.onCardTap}
              class="w-[24px] h-[24px] items-center justify-center rounded-full shrink-0"
              style={{ flexShrink: 0 }}
            >
              <Text class="text-[16px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
                ›
              </Text>
            </View>
          ) : null}
          {props.badgeText ? (
            <View class="shrink-0" style={{ flexShrink: 0 }}>
              <MeTinyBadge text={props.badgeText} bg={s().surfaceContainerHighest} fg={s().onSurfaceVariant} />
            </View>
          ) : null}
        </View>
      ) : null}

      <View class="flex-1 flex-col justify-between relative min-w-0">{props.children as any}</View>
    </>
  );

  // Borderless & expressiveShape tiles manage their own contour canvas directly.
  if (isBorderless() || isExpressiveShape()) {
    return (
      <View
        testID={props.testID ?? `me_widget_${props.id}`}
        role={props.onCardTap ? "button" : undefined}
        accessibilityLabel={props.title}
        accessibilityState={props.onCardTap ? { disabled: false } : undefined}
        onPress={props.onCardTap}
        class="flex-1 flex-col relative overflow-hidden min-w-0"
        style={{
          height: props.height,
          backgroundColor: "transparent",
          borderRadius: isBorderless() ? 0 : 28,
          padding: isBorderless() ? 0 : 10,
        }}
      >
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
        {innerContent}
      </View>
    );
  }

  return (
    <View
      testID={props.testID ?? `me_widget_${props.id}`}
      role={props.onCardTap ? "button" : undefined}
      accessibilityLabel={props.title}
      accessibilityState={props.onCardTap ? { disabled: false } : undefined}
      onPress={props.onCardTap}
      class="flex-1 flex-col min-w-0"
      style={{ height: props.height }}
    >
      <VenireSuperellipseSurface
        radius={24}
        fillColor={bg()}
        borderColor={borderColor()}
        borderWidth={borderColor() ? 1 : 0}
        class="flex-1 flex-col overflow-hidden"
        style={{ padding: 14 }}
      >
        {innerContent}
      </VenireSuperellipseSurface>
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
  readonly palette?: () => MeThemePalette;
  readonly dotColor?: string;
  readonly onTap?: () => void;
  readonly onPress?: () => void;
}) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const handlePress = () => {
    props.onTap?.();
    props.onPress?.();
  };
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.text}
      accessibilityState={{ selected: props.selected }}
      onPress={handlePress}
      class="flex-row items-center gap-[5px] px-[12px] py-[6px] rounded-full"
      style={{
        backgroundColor: props.selected ? s().primaryContainer : s().surfaceContainerHigh,
        borderWidth: props.selected ? 1 : 0,
        borderColor: props.selected ? s().primary : undefined,
        flexShrink: 0,
      }}
    >
      {props.dotColor ? (
        <View class="w-[8px] h-[8px] rounded-full" style={{ backgroundColor: props.dotColor }} />
      ) : null}
      <Text
        class="text-[12px] leading-[15px] font-bold"
        style={{
          color: props.selected ? s().onPrimaryContainer : s().onSurfaceVariant,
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
  readonly palette?: () => MeThemePalette;
  readonly wrap?: boolean;
  readonly onChange?: (value: string) => void;
}) {
  if (props.wrap) {
    const pal = () => (props.palette ? props.palette() : "ptilo_sage");
    const s = () => getMeScheme(props.isDark(), pal());
    return (
      <View class="flex-row flex-wrap items-center gap-[4px] min-w-0">
        {props.options.map((opt) => {
          const selected = opt.value === props.selected;
          return (
            <View
              testID={props.testIDPrefix ? `${props.testIDPrefix}_${opt.value}` : undefined}
              role="button"
              accessibilityLabel={opt.label}
              accessibilityState={{ selected }}
              onPress={() => props.onChange?.(opt.value)}
              class="flex-row items-center px-[8px] py-[4px] rounded-full"
              style={{
                backgroundColor: selected ? s().primaryContainer : s().surfaceContainerHigh,
                borderWidth: selected ? 1 : 0,
                borderColor: selected ? s().primary : undefined,
                flexShrink: 0,
              }}
            >
              <Text
                class="text-[11px] leading-[14px] font-bold"
                style={{
                  color: selected ? s().onPrimaryContainer : s().onSurfaceVariant,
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
  return (
    <ButtonGroup variant="connected" size="extraSmall">
      {props.options.map((opt) => (
        <ButtonGroupItem
          testID={props.testIDPrefix ? `${props.testIDPrefix}_${opt.value}` : undefined}
          label={opt.label}
          selected={opt.value === props.selected}
          accessibilityLabel={opt.label}
          onPress={() => props.onChange?.(opt.value)}
        />
      ))}
    </ButtonGroup>
  );
}

export function MeMiniToggle(props: {
  readonly testID?: string;
  readonly label: string;
  readonly checked: boolean;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
  readonly onToggle?: (checked: boolean) => void;
}) {
  return (
    <Switch
      testID={props.testID}
      label={props.label}
      checked={props.checked}
      accessibilityLabel={props.label}
      onChange={(e) => props.onToggle?.(e.checked)}
    />
  );
}

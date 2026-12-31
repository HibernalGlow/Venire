/**
 * Atomic `VenireBubbleInlineEntry` component.
 * Ported 1:1 from `_BubbleInlineEntry` in
 * `flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart`.
 *
 * Supports:
 * - Expanded row: radius `selected ? 12 : 999`, opaque/translucent fill,
 *   `1px primary@0.35` selected border, `30px` avatar, title+subtitle, `24x24` close button
 * - Collapsed item: `44x44` container, centered `38px` avatar, bottom-right semantic corner badge
 *   (`novel`/`manga` `%`, `novelSeries` `章/系`, `specialPanel` `特`, `instanceOrdinal`, or `itemCount`)
 */

import { Text, View } from "nsh";
import { BubbleDragScope } from "./BubbleDrag";
import { tr } from "../../i18n/nsh_i18n";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export function resolveInlineBubbleMotionSpec(
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec("microEffect", tier, systemReducedMotion || explicitReducedMotion);
}

export function resolveInlineBubbleM3Token() {
  return resolveM3MotionToken("microEffect");
}

export function resolveInlineBubbleProgress(
  rawProgress: number,
  selected: boolean,
  spec: VenireMotionSpec,
): number {
  if (spec.isInstant) return selected ? 1 : 0;
  return Math.max(0, Math.min(1, rawProgress));
}

export function resolveInlineBubbleTransitionStyle(spec: VenireMotionSpec): VenireTransitionStyle {
  return buildVenireTransitionStyle(spec, "background-color, border-radius, opacity", "opacity");
}
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceBubbleAvatar } from "./VenireWorkspaceBubbleAvatar";
import {
  getBubbleScheme,
  hexWithAlpha,
  lerpHex,
  resolveBubbleCornerBadge,
  resolveBubbleSubtitle,
  resolveVenireInteractiveSurfaceState,
  type BubbleCornerBadgeTone,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type VenireSurfaceInteractionState,
  type WorkspaceBubbleItem,
} from "./types";

export interface VenireBubbleInlineEntryProps {
  readonly item: WorkspaceBubbleItem;
  readonly selected: () => boolean;
  /** Optional 0..1 interpolation for deterministic motion keyframe capture. */
  readonly selectionProgress?: () => number;
  readonly sidebarExpanded: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly scheme?: () => VenireEnergyBubbleScheme;
  readonly instanceOrdinal?: number;
  readonly translucent?: boolean;
  readonly interactionState?: () => VenireSurfaceInteractionState;
  readonly disabled?: () => boolean;
  readonly hovered?: () => boolean;
  /** Optional arrow-key navigation callback (-1 prev, +1 next). */
  readonly onNavigate?: (delta: -1 | 1) => void;
  readonly focused?: () => boolean;
  readonly pressed?: () => boolean;
  readonly motionTier?: () => VenireMotionTier;
  readonly reducedMotion?: () => boolean;
  readonly onSelect: (workspaceId: string) => void;
  readonly onDismiss: (workspaceId: string) => void;
}

function badgeColors(scheme: VenireEnergyBubbleScheme, tone: BubbleCornerBadgeTone) {
  switch (tone) {
    case "primary":
      return { bg: scheme.primary, fg: scheme.onPrimary };
    case "secondary":
      return { bg: scheme.secondary, fg: scheme.onSecondary };
    case "tertiary":
      return { bg: scheme.tertiary, fg: scheme.onTertiary };
  }
}

export function VenireBubbleInlineEntry(props: VenireBubbleInlineEntryProps) {
  const { item, onSelect, onDismiss, translucent = false } = props;
  const drag = BubbleDragScope();
  const title = () => item.specialPanelKind ? tr("bubble." + item.specialPanelKind) : item.displayTitle;
  const expressive = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const subtitle = resolveBubbleSubtitle(item);
  const cornerBadge = resolveBubbleCornerBadge(item, props.instanceOrdinal);

  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const bubbleMotionSpec = () => resolveInlineBubbleMotionSpec(effectiveTier(), isReduced());

  const scheme = (): VenireEnergyBubbleScheme =>
    props.scheme
      ? props.scheme()
      : getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  const selT = () => {
    const raw = props.selectionProgress
      ? props.selectionProgress()
      : props.selected()
        ? 1
        : 0;
    return resolveInlineBubbleProgress(raw, props.selected(), bubbleMotionSpec());
  };

  const triggerSelect = () => {
    if (!bubbleMotionSpec().isInstant) {
      configureVenireLayoutSpring("microEffect", effectiveTier(), isReduced());
    }
    if (drag?.canPress(item.workspaceId) !== false) onSelect(item.workspaceId);
  };

  const triggerDismiss = () => {
    if (!bubbleMotionSpec().isInstant) {
      configureVenireLayoutSpring("microEffect", effectiveTier(), isReduced());
    }
    if (drag?.canPress(item.workspaceId) !== false) onDismiss(item.workspaceId);
  };

  const surfaceState = () =>
    resolveVenireInteractiveSurfaceState({
      selected: selT() > 0.01,
      state: props.interactionState?.(),
      disabled: props.disabled?.(),
      hovered: props.hovered?.(),
      focused: props.focused?.(),
      pressed: props.pressed?.(),
      radius: Math.round(30 - (30 - 12) * selT()),
      pressedRadius: 12,
      scheme: scheme(),
    });

  return (
    <View>
      {props.sidebarExpanded() ? (
        <View
          role="button"
          accessibilityLabel={tr("bubble.select", {name: title()})}
          onPress={() => {
            if (surfaceState().interactive) triggerSelect();
          }}
          onKeyDown={(e) => {
            if (!surfaceState().interactive) return;
            if (e.key === "Enter" || e.key === " ") {
              if (drag?.canPress(item.workspaceId) !== false) onSelect(item.workspaceId);
            } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
              props.onNavigate?.(-1);
            } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
              props.onNavigate?.(1);
            }
          }}
          class="flex-row items-center pl-[8px] pr-[4px]"
          style={{
            height: selT() >= 0.5 ? 62 : 60,
            opacity: surfaceState().contentOpacity,
            borderRadius: surfaceState().radius,
            backgroundColor: (() => {
              const s = scheme();
              const t = selT();
              const st = surfaceState();
              if (translucent) {
                const base = hexWithAlpha(s.onSurface, s.isDark ? 0.06 : 0.04);
                const sel = hexWithAlpha(s.primary, s.isDark ? 0.22 : 0.14);
                return t >= 0.5 ? sel : base;
              }
              const fill = lerpHex(s.surfaceContainerHigh, s.primaryContainer, t);
              return st.stateLayerAlpha > 0
                ? lerpHex(fill, s.primary, st.stateLayerAlpha)
                : fill;
            })(),
            borderWidth: 1,
            borderColor: (() => {
              const s = scheme();
              const t = selT();
              const st = surfaceState();
              if (st.state === "focus") return st.borderColor;
              return t > 0.01 ? hexWithAlpha(s.primary, st.borderAlpha * t) : "transparent";
            })(),
            ...resolveInlineBubbleTransitionStyle(bubbleMotionSpec()),
          }}
        >
          <VenireWorkspaceBubbleAvatar
            item={item}
            size={30}
            selected={props.selected}
            selectionProgress={props.selectionProgress}
            isDark={props.isDark}
            themeMode={props.themeMode}
            scheme={scheme}
          />
          <View class="flex-1 ml-[8px] min-w-0">
            <Text
              class={`text-[12px] leading-[14px] truncate ${
                selT() >= 0.5 ? "font-bold" : "font-semibold"
              }`}
              style={{
                color: (() => {
                  const s = scheme();
                  return selT() >= 0.5 ? s.onPrimaryContainer : s.onSurface;
                })(),
              }}
            >
              {title()}
            </Text>
            {subtitle ? (
              <Text
                class="text-[11px] leading-[14px] mt-[2px] truncate"
                style={{ color: scheme().onSurfaceVariant }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View
            role="button"
            accessibilityLabel={tr("bubble.close", {name: title()})}
            onPress={() => {
              if (surfaceState().interactive) triggerDismiss();
            }}
            class="w-[24px] h-[24px] items-center justify-center rounded-full"
          >
            <VenireGlyph
              name="close"
              size={15}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>
      ) : (
        <View
          role="button"
          accessibilityLabel={tr("bubble.select", {name: title()})}
          onPress={() => {
            if (surfaceState().interactive) triggerSelect();
          }}
          onKeyDown={(e) => {
            if (!surfaceState().interactive) return;
            if (e.key === "Enter" || e.key === " ") {
              if (drag?.canPress(item.workspaceId) !== false) onSelect(item.workspaceId);
            } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
              props.onNavigate?.(-1);
            } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
              props.onNavigate?.(1);
            }
          }}
          class="w-[44px] h-[44px] items-center justify-center relative self-center"
          style={{ opacity: surfaceState().contentOpacity }}
        >
          <VenireWorkspaceBubbleAvatar
            item={item}
            size={38}
            selected={props.selected}
            selectionProgress={props.selectionProgress}
            isDark={props.isDark}
            themeMode={props.themeMode}
            scheme={scheme}
          />
          {cornerBadge ? (
            <View
              class="absolute right-0 bottom-0 max-w-[36px] px-[4px] py-[1px] rounded-full overflow-hidden"
              style={{
                backgroundColor: badgeColors(scheme(), cornerBadge.tone).bg,
              }}
            >
              <Text
                class="text-[10px] leading-[12px] font-extrabold truncate"
                style={{
                  color: badgeColors(scheme(), cornerBadge.tone).fg,
                }}
              >
                {cornerBadge.text}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

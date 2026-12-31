/**
 * Atomic `VenireSidebarWorkspaceBubbles` component.
 * Ported 1:1 from `SidebarWorkspaceBubbles` in
 * `flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart`.
 *
 * Displays up to `maxInline` (default 3) active workspace bubbles in the sidebar
 * (expanded row list or collapsed 44x44 avatar rail) with top hairline divider,
 * section header `'工作区气泡 (N)'`, and overflow toggle pill (`'+N 展开'` / `'+N'`).
 *
 * Motion: wired to unified `expressive_motion.tsx` tokens aligned against `nsh-m3@0.3.3`
 * Motion curves/springs (critically-damped zero-overshoot) with strict `reducedMotion`
 * accessibility degradation.
 */

import { BubbleDragTarget } from "./BubbleDrag";
import { Text, View } from "nsh";
import {
  configureVenireLayoutSpring,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionSpec,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireBubbleInlineEntry } from "./VenireBubbleInlineEntry";
import {
  getBubbleScheme,
  hexWithAlpha,
  lerpHex,
  type BubbleBarVisualState,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type WorkspaceBubbleItem,
} from "./types";

/**
 * Resolves unified Venire motion specs aligned with `nsh-m3@0.3.3` Motion tokens
 * (critically-damped zero-overshoot springs) for workspace bubbles.
 */
export function resolveSidebarBubbleMotionSpec(
  target: "bar" | "item",
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  const role = target === "bar" ? "navWorkspace" : "microEffect";
  return resolveVenireMotionSpec(role, tier, systemReducedMotion || explicitReducedMotion);
}

/**
 * Clamps or snaps 0..1 interpolation progress according to the active motion spec.
 * Under `reducedMotion` / `off`, snaps strictly to `targetState` (0 or 1) with zero
 * intermediate spatial interpolation.
 */
export function resolveSidebarBubbleProgress(
  rawProgress: number | undefined,
  targetState: 0 | 1,
  spec: VenireMotionSpec,
): number {
  if (spec.isInstant || rawProgress === undefined) return targetState;
  return Math.max(0, Math.min(1, rawProgress));
}

export interface VenireSidebarWorkspaceBubblesProps {
  readonly items: readonly WorkspaceBubbleItem[];
  readonly activeWorkspaceId: () => string | null;
  /** Optional per-item 0..1 selection interpolation for motion keyframe capture. */
  readonly itemSelectionProgress?: (workspaceId: string) => number;
  readonly barState: () => BubbleBarVisualState;
  /** Optional 0..1 bar expand interpolation for motion keyframe capture. */
  readonly barExpandProgress?: () => number;
  readonly sidebarExpanded: () => boolean;
  readonly maxInline?: number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly scheme?: () => VenireEnergyBubbleScheme;
  readonly translucent?: boolean;
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit accessibility `reducedMotion` override. */
  readonly reducedMotion?: () => boolean;
  readonly onNavigate?: (step: -1 | 1) => void;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onDismissWorkspace: (workspaceId: string) => void;
  /** Optional placeholder shown when items is empty (hidden by default). */
  readonly emptyLabel?: string;
  readonly onToggleExpandedBar?: () => void;
}

export function VenireSidebarWorkspaceBubbles(
  props: VenireSidebarWorkspaceBubblesProps,
) {
  const maxInline = props.maxInline ?? 3;
  const visibleItems = () => props.items.slice(0, maxInline);
  const overflowCount = () => Math.max(0, props.items.length - maxInline);
  const expressive = useVenireExpressiveTheme();
  const motion = useVenireMotion();

  const effectiveTier = (): VenireMotionTier =>
    props.motionTier?.() ?? motion().tier;
  const isReducedMotion = (): boolean =>
    motion().systemReducedMotion || (props.reducedMotion?.() ?? false);
  const barMotionSpec = () =>
    resolveSidebarBubbleMotionSpec("bar", effectiveTier(), isReducedMotion());
  const itemMotionSpec = () =>
    resolveSidebarBubbleMotionSpec("item", effectiveTier(), isReducedMotion());

  const triggerBarMotion = () => {
    configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReducedMotion());
  };
  const triggerItemMotion = () => {
    configureVenireLayoutSpring("microEffect", effectiveTier(), isReducedMotion());
  };

  const scheme = (): VenireEnergyBubbleScheme =>
    props.scheme
      ? props.scheme()
      : getBubbleScheme(
          props.isDark(),
          props.themeMode?.() ?? "calm_m3e",
          expressive().colors,
        );

  const barT = () => {
    const targetState: 0 | 1 = props.barState() === "expanded" ? 1 : 0;
    return resolveSidebarBubbleProgress(
      props.barExpandProgress?.(),
      targetState,
      barMotionSpec(),
    );
  };

  if (props.items.length === 0) {
    if (!props.emptyLabel) return null;
    return (
      <View
        accessibilityLabel={props.emptyLabel}
        style={{
          paddingLeft: props.sidebarExpanded() ? 12 : 8,
          paddingRight: props.sidebarExpanded() ? 12 : 8,
          paddingTop: 6,
          paddingBottom: 6,
        }}
      >
        <Text
          class="text-[11px] leading-[16px] truncate"
          style={{ color: scheme().onSurfaceVariant }}
        >
          {props.sidebarExpanded() ? props.emptyLabel : "空"}
        </Text>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={`工作区气泡列表 (${props.items.length})，${props.sidebarExpanded() ? "已展开" : "已收起"}`}
      style={{
        backgroundColor: props.translucent ? "transparent" : scheme().surfaceContainerLow,
        paddingLeft: props.sidebarExpanded() ? 12 : 8,
        paddingRight: props.sidebarExpanded() ? 12 : 8,
        paddingTop: 6,
        paddingBottom: 6,
      }}
    >
      {/* Top VenireDivider (height 12, centered 1px hairline outlineVariant@0.55) */}
      <View class="h-[12px] justify-center">
        <View
          class="h-[1px] w-full"
          style={{
            backgroundColor: hexWithAlpha(scheme().outlineVariant, 0.55),
          }}
        />
      </View>

      {/* Expanded header: title + overflow expand pill */}
      {props.sidebarExpanded() ? (
        <View class="flex-row items-center justify-between pl-[4px] pr-[4px] pb-[6px]">
          <Text
            class="text-[11px] leading-[16px] font-semibold truncate"
            style={{ color: scheme().onSurfaceVariant }}
          >
            {`工作区气泡 (${props.items.length})`}
          </Text>

          {overflowCount() > 0 ? (
            <View
              role="button"
              accessibilityLabel={`展开其余 ${overflowCount()} 个工作区气泡`}
              onPress={() => {
                triggerBarMotion();
                props.onToggleExpandedBar?.();
              }}
              class="px-[8px] py-[3px] rounded-full"
              style={{
                backgroundColor: (() => {
                  const s = scheme();
                  const t = barT();
                  if (props.translucent && t < 0.5) {
                    return hexWithAlpha(s.onSurface, s.isDark ? 0.08 : 0.05);
                  }
                  return lerpHex(s.surfaceContainerHigh, s.primaryContainer, t);
                })(),
              }}
            >
              <Text
                class="max-w-[68px] text-[11px] leading-[15px] font-bold truncate"
                style={{
                  color: (() => {
                    const s = scheme();
                    return lerpHex(s.onSurfaceVariant, s.onPrimaryContainer, barT());
                  })(),
                }}
              >
                {`+${overflowCount()} 展开`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Inline bubble entries with 6px vertical spacing */}
      <View class="flex-col gap-[6px]">
        {visibleItems().map((item) => (
          <BubbleDragTarget item={item} edge="left">
          <VenireBubbleInlineEntry
            onNavigate={props.onNavigate}
            instanceOrdinal={item.ordinal ?? undefined}
            item={item}
            selected={() => props.activeWorkspaceId() === item.workspaceId}
            selectionProgress={
              props.itemSelectionProgress
                ? () =>
                    resolveSidebarBubbleProgress(
                      props.itemSelectionProgress!(item.workspaceId),
                      props.activeWorkspaceId() === item.workspaceId ? 1 : 0,
                      itemMotionSpec(),
                    )
                : undefined
            }
            sidebarExpanded={props.sidebarExpanded}
            isDark={props.isDark}
            themeMode={props.themeMode}
            scheme={scheme}
            translucent={props.translucent}
            onSelect={(id) => {
              triggerItemMotion();
              props.onSelectWorkspace(id);
            }}
            onDismiss={(id) => {
              triggerItemMotion();
              props.onDismissWorkspace(id);
            }}
          />
          </BubbleDragTarget>
        ))}
      </View>

      {/* Collapsed overflow pill */}
      {!props.sidebarExpanded() && (overflowCount() > 0 || props.items.length > 1) ? (
        <View class="mt-[6px] items-center">
          <View
            role="button"
            accessibilityLabel={
              overflowCount() > 0 ? `展开其余 ${overflowCount()} 个工作区气泡` : "切换气泡栏"
            }
            onPress={() => {
              triggerBarMotion();
              props.onToggleExpandedBar?.();
            }}
            class="max-w-[48px] px-[10px] py-[4px] rounded-full overflow-hidden"
            style={{
              backgroundColor: (() => {
                const s = scheme();
                return lerpHex(s.secondaryContainer, s.primary, barT());
              })(),
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-extrabold truncate"
              style={{
                color: (() => {
                  const s = scheme();
                  return lerpHex(s.onSecondaryContainer, s.onPrimary, barT());
                })(),
              }}
            >
              {overflowCount() > 0 ? `+${overflowCount() > 99 ? "99+" : overflowCount()}` : "•••"}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Atomic `VenireSidebarWorkspaceBubbles` component.
 * Ported 1:1 from `SidebarWorkspaceBubbles` in
 * `flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart`.
 *
 * Displays up to `maxInline` (default 3) active workspace bubbles in the sidebar
 * (expanded row list or collapsed 44x44 avatar rail) with top hairline divider,
 * section header `'工作区气泡 (N)'`, and overflow toggle pill (`'+N 展开'` / `'+N'`).
 */

import { Text, View } from "nsh";
import { VenireBubbleInlineEntry } from "./VenireBubbleInlineEntry";
import {
  getEnergyBubbleScheme,
  hexWithAlpha,
  lerpHex,
  type BubbleBarVisualState,
  type WorkspaceBubbleItem,
} from "./types";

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
  readonly translucent?: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onDismissWorkspace: (workspaceId: string) => void;
  readonly onToggleExpandedBar?: () => void;
}

export function VenireSidebarWorkspaceBubbles(
  props: VenireSidebarWorkspaceBubblesProps,
) {
  const maxInline = props.maxInline ?? 3;
  const visibleItems = props.items.slice(0, maxInline);
  const overflowCount = Math.max(0, props.items.length - maxInline);

  const barT = () =>
    props.barExpandProgress
      ? Math.max(0, Math.min(1, props.barExpandProgress()))
      : props.barState() === "expanded"
        ? 1
        : 0;

  if (props.items.length === 0) return null;

  return (
    <View
      style={{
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
            backgroundColor: hexWithAlpha(
              getEnergyBubbleScheme(props.isDark()).outlineVariant,
              0.55,
            ),
          }}
        />
      </View>

      {/* Expanded header: title + overflow expand pill */}
      {props.sidebarExpanded() ? (
        <View class="flex-row items-center justify-between pl-[4px] pr-[4px] pb-[7px]">
          <Text
            class="text-[11px] leading-[16px] font-semibold truncate"
            style={{ color: getEnergyBubbleScheme(props.isDark()).onSurfaceVariant }}
          >
            {`工作区气泡 (${props.items.length})`}
          </Text>

          {overflowCount > 0 ? (
            <View
              role="button"
              onPress={() => props.onToggleExpandedBar?.()}
              class="px-[8px] py-[3px] rounded-full"
              style={{
                backgroundColor: (() => {
                  const s = getEnergyBubbleScheme(props.isDark());
                  const t = barT();
                  if (props.translucent && t < 0.5) {
                    return s.isDark
                      ? "rgba(242,243,245,0.08)"
                      : "rgba(24,26,31,0.05)";
                  }
                  return lerpHex(s.surfaceContainerHigh, s.primaryContainer, t);
                })(),
              }}
            >
              <Text
                class="text-[11px] leading-[15px] font-bold"
                style={{
                  color: (() => {
                    const s = getEnergyBubbleScheme(props.isDark());
                    return lerpHex(s.onSurfaceVariant, s.onPrimaryContainer, barT());
                  })(),
                }}
              >
                {`+${overflowCount} 展开`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Inline bubble entries with 6px vertical spacing */}
      <View class="flex-col gap-[6px]">
        {visibleItems.map((item) => (
          <VenireBubbleInlineEntry
            item={item}
            selected={() => props.activeWorkspaceId() === item.workspaceId}
            selectionProgress={
              props.itemSelectionProgress
                ? () => props.itemSelectionProgress!(item.workspaceId)
                : undefined
            }
            sidebarExpanded={props.sidebarExpanded}
            isDark={props.isDark}
            translucent={props.translucent}
            onSelect={props.onSelectWorkspace}
            onDismiss={props.onDismissWorkspace}
          />
        ))}
      </View>

      {/* Collapsed overflow pill */}
      {!props.sidebarExpanded() && (overflowCount > 0 || props.items.length > 1) ? (
        <View class="mt-[6px] items-center">
          <View
            role="button"
            onPress={() => props.onToggleExpandedBar?.()}
            class="px-[10px] py-[4px] rounded-full"
            style={{
              backgroundColor: (() => {
                const s = getEnergyBubbleScheme(props.isDark());
                return lerpHex(s.secondaryContainer, s.primary, barT());
              })(),
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-extrabold"
              style={{
                color: (() => {
                  const s = getEnergyBubbleScheme(props.isDark());
                  return lerpHex(s.onSecondaryContainer, s.onPrimary, barT());
                })(),
              }}
            >
              {overflowCount > 0 ? `+${overflowCount}` : "•••"}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

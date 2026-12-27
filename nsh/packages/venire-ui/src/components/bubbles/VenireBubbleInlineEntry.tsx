/**
 * Atomic `VenireBubbleInlineEntry` component.
 * Ported 1:1 from `_BubbleInlineEntry` in
 * `flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart`.
 *
 * Supports:
 * - Expanded row: radius `selected ? 12 : 999`, opaque/translucent fill,
 *   `1px primary@0.35` selected border, `30px` avatar, title+subtitle, `24x24` close button
 * - Collapsed item: `44x44` container, centered `38px` avatar, bottom-right `tertiary` count pill badge
 */

import { Text, View } from "nsh";
import { VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceBubbleAvatar } from "./VenireWorkspaceBubbleAvatar";
import {
  getEnergyBubbleScheme,
  hexWithAlpha,
  lerpHex,
  resolveBubbleSubtitle,
  type WorkspaceBubbleItem,
} from "./types";

export interface VenireBubbleInlineEntryProps {
  readonly item: WorkspaceBubbleItem;
  readonly selected: () => boolean;
  /** Optional 0..1 interpolation for deterministic motion keyframe capture. */
  readonly selectionProgress?: () => number;
  readonly sidebarExpanded: () => boolean;
  readonly isDark: () => boolean;
  readonly translucent?: boolean;
  readonly onSelect: (workspaceId: string) => void;
  readonly onDismiss: (workspaceId: string) => void;
}

export function VenireBubbleInlineEntry(props: VenireBubbleInlineEntryProps) {
  const { item, onSelect, onDismiss, translucent = false } = props;
  const subtitle = resolveBubbleSubtitle(item);

  const selT = () =>
    props.selectionProgress
      ? Math.max(0, Math.min(1, props.selectionProgress()))
      : props.selected()
        ? 1
        : 0;

  return (
    <View>
      {props.sidebarExpanded() ? (
        <View
          role="button"
          onPress={() => onSelect(item.workspaceId)}
          class="flex-row items-center pl-[8px] pr-[4px]"
          style={{
            height: selT() >= 0.5 ? 62 : 60,
            borderRadius: Math.round(30 - (30 - 12) * selT()),
            backgroundColor: (() => {
              const s = getEnergyBubbleScheme(props.isDark());
              const t = selT();
              if (translucent) {
                const base = s.isDark ? "rgba(242,243,245,0.06)" : "rgba(24,26,31,0.04)";
                const sel = hexWithAlpha(s.primary, s.isDark ? 0.22 : 0.14);
                return t >= 0.5 ? sel : base;
              }
              return lerpHex(s.surfaceContainerHigh, s.primaryContainer, t);
            })(),
            borderWidth: 1,
            borderColor: (() => {
              const s = getEnergyBubbleScheme(props.isDark());
              const t = selT();
              return t > 0.01 ? hexWithAlpha(s.primary, 0.35 * t) : "transparent";
            })(),
          }}
        >
          <VenireWorkspaceBubbleAvatar
            item={item}
            size={30}
            selected={props.selected}
            selectionProgress={props.selectionProgress}
            isDark={props.isDark}
          />
          <View class="flex-1 ml-[8px] min-w-0">
            <Text
              class={`text-[12px] leading-[14px] truncate ${
                selT() >= 0.5 ? "font-bold" : "font-semibold"
              }`}
              style={{
                color: (() => {
                  const s = getEnergyBubbleScheme(props.isDark());
                  return selT() >= 0.5 ? s.onPrimaryContainer : s.onSurface;
                })(),
              }}
            >
              {item.displayTitle}
            </Text>
            {subtitle ? (
              <Text
                class="text-[11px] leading-[14px] mt-[2px] truncate"
                style={{ color: getEnergyBubbleScheme(props.isDark()).onSurfaceVariant }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View
            role="button"
            onPress={() => onDismiss(item.workspaceId)}
            class="w-[24px] h-[24px] items-center justify-center rounded-full"
          >
            <VenireGlyph
              name="close"
              size={15}
              color={() => getEnergyBubbleScheme(props.isDark()).onSurfaceVariant}
            />
          </View>
        </View>
      ) : (
        <View
          role="button"
          onPress={() => onSelect(item.workspaceId)}
          class="w-[44px] h-[44px] items-center justify-center relative self-center"
        >
          <VenireWorkspaceBubbleAvatar
            item={item}
            size={38}
            selected={props.selected}
            selectionProgress={props.selectionProgress}
            isDark={props.isDark}
          />
          {(item.itemCount ?? 0) > 0 ? (
            <View
              class="absolute right-0 bottom-0 px-[4px] py-[1px] rounded-full"
              style={{
                backgroundColor: getEnergyBubbleScheme(props.isDark()).tertiary,
              }}
            >
              <Text
                class="text-[10px] leading-[12px] font-extrabold"
                style={{
                  color: getEnergyBubbleScheme(props.isDark()).onTertiary,
                }}
              >
                {`${item.itemCount}`}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

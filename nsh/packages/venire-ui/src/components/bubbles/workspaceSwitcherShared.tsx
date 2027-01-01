/**
 * Shared helpers and atomic row/card primitives for the Venire Workspace Switcher
 * (fullscreen Expressive Bento stage, portrait deck, and mobile bottom sheet).
 */

import { Text, View } from "nsh";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import type { Glyph } from "../icons/glyph";
import { VenireWorkspaceEmblem } from "../sidebar/VenireWorkspaceEmblem";
import {
  alphaBlendHex,
  hexWithAlpha,
  resolveWorkspaceTonalColors,
  type VenireEnergyBubbleScheme,
  type VenireSwitcherWorkspaceItem,
} from "./types";

export interface CategoryCount {
  readonly label: string;
  readonly count: number;
}

export function glyphForWorkspaceCategory(category: string): Glyph {
  const lower = category.toLowerCase();
  if (lower.includes("pixiv")) return AppGlyphs.sparkle;
  if (lower.includes("归档") || lower.includes("archive")) return AppGlyphs.archive;
  if (lower.includes("booru")) return AppGlyphs.photos;
  if (lower.includes("社交") || lower.includes("social") || lower === "tg" || lower === "x") {
    return AppGlyphs.send;
  }
  if (lower.includes("漫画") || lower.includes("阅读") || lower.includes("rossi")) {
    return AppGlyphs.openBook;
  }
  if (lower.includes("多源") || lower.includes("源") || lower.includes("工作区")) {
    return AppGlyphs.layers;
  }
  return AppGlyphs.compass;
}

export function categoryOf(ws: VenireSwitcherWorkspaceItem): string {
  const raw = (ws.badgeText ?? "").trim();
  return raw.length === 0 ? "其他" : raw;
}

export function extractCategories(
  workspaces: readonly VenireSwitcherWorkspaceItem[],
  minItems: number,
): CategoryCount[] {
  if (workspaces.length <= minItems) return [];
  const counts = new Map<string, number>();
  for (const ws of workspaces) {
    const label = categoryOf(ws);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  if (counts.size < 2) return [];
  let hasCluster = false;
  for (const c of counts.values()) {
    if (c >= 2) hasCluster = true;
  }
  if (!hasCluster) return [];
  const out: CategoryCount[] = [];
  for (const [label, count] of counts.entries()) {
    out.push({ label, count });
  }
  return out;
}

export function filterWorkspaces(
  workspaces: readonly VenireSwitcherWorkspaceItem[],
  selectedCategory: string | null,
  searchQuery: string,
): VenireSwitcherWorkspaceItem[] {
  const q = searchQuery.trim().toLowerCase();
  return workspaces.filter((ws) => {
    if (selectedCategory !== null && categoryOf(ws) !== selectedCategory) return false;
    if (!q) return true;
    return (
      ws.name.toLowerCase().includes(q) ||
      ws.subtitle.toLowerCase().includes(q) ||
      ws.id.toLowerCase().includes(q) ||
      (ws.badgeText ?? "").toLowerCase().includes(q)
    );
  });
}

export function groupedItemRadii(index: number, totalCount: number) {
  if (totalCount <= 1) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  if (index === 0) {
    return {
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
    };
  }
  if (index === totalCount - 1) {
    return {
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    };
  }
  return {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  };
}

export function bentoColumnsForWidth(width: number): number {
  if (width >= 1120) return 4;
  if (width >= 820) return 3;
  return 2;
}

export function resolvedCardFill(
  accent: string,
  scheme: VenireEnergyBubbleScheme,
  isCurrent: boolean,
  isFocused: boolean,
  tonalContainer: string,
): string {
  if (isCurrent || isFocused) return tonalContainer;
  const alpha = scheme.isDark ? 0.045 : 0.025;
  return alphaBlendHex(accent, alpha, scheme.surfaceContainer);
}

export function PillBadge(props: { label: string; fill: string; foreground: string }) {
  return (
    <View
      class="px-[8px] py-[2px] rounded-full shrink-0"
      style={{ backgroundColor: props.fill }}
    >
      <Text
        class="text-[10.5px] leading-[14px] font-bold truncate"
        style={{ color: props.foreground }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function CompactBentoCard(props: {
  item: VenireSwitcherWorkspaceItem;
  index: number;
  isCurrent: () => boolean;
  isFocused: () => boolean;
  currentBadgeLabel: string;
  isDark: () => boolean;
  scheme: () => VenireEnergyBubbleScheme;
  onPress: () => void;
}) {
  const accent = props.item.accentColor || props.scheme().primary;
  const tonal = () =>
    resolveWorkspaceTonalColors(accent, props.scheme(), props.isCurrent(), props.isFocused());
  const fill = () =>
    resolvedCardFill(accent, props.scheme(), props.isCurrent(), props.isFocused(), tonal().container);
  const displayName = props.item.pinned ? `${props.item.name} ★` : props.item.name;

  return (
    <View
      role="button"
      testID={`venire-ws-card-${props.item.id}`}
      accessibilityLabel={`切换到工作空间 ${props.item.name}`}
      onPress={props.onPress}
      class="flex-1 flex-row items-center px-[11px] py-[8.5px] min-w-0"
      style={{
        borderRadius: props.isCurrent() || props.isFocused() ? 20 : 16,
        backgroundColor: fill(),
        borderWidth: props.isCurrent() ? 1.5 : 1,
        borderColor: tonal().outline ?? hexWithAlpha(props.scheme().outlineVariant, 0.25),
      }}
    >
      <VenireWorkspaceEmblem
        id={props.item.id}
        siteKey={props.item.siteKey}
        glyph={props.item.glyph}
        index={props.index}
        iconText={props.item.iconText}
        accentColor={accent}
        size={36}
        isActive={() => props.isCurrent() || props.isFocused()}
        isDark={props.isDark}
      />
      <View class="flex-1 ml-[10px] min-w-0">
        <View class="flex-row items-center gap-[5px]">
          <Text
            class="text-[13.5px] leading-[17px] font-bold truncate"
            style={{ color: props.scheme().onSurface }}
          >
            {displayName}
          </Text>
          {props.isCurrent() ? (
            <PillBadge
              label={props.currentBadgeLabel}
              fill={tonal().badgeFill}
              foreground={tonal().badgeForeground}
            />
          ) : null}
        </View>
        {props.item.subtitle ? (
          <Text
            class="text-[11.5px] leading-[15px] mt-[1.5px] truncate"
            style={{ color: props.scheme().onSurfaceVariant }}
          >
            {props.item.subtitle}
          </Text>
        ) : null}
      </View>
      <View class="ml-[6px] shrink-0">
        <VenireGlyph
          name={props.isCurrent() ? AppGlyphs.check : AppGlyphs.chevronForward}
          size={14}
          color={() =>
            props.isCurrent() || props.isFocused()
              ? accent
              : hexWithAlpha(props.scheme().onSurfaceVariant, 0.65)
          }
        />
      </View>
    </View>
  );
}

export function GroupedWorkspaceRow(props: {
  item: VenireSwitcherWorkspaceItem;
  index: number;
  totalCount: number;
  isCurrent: () => boolean;
  isFocused: () => boolean;
  currentBadgeLabel: string;
  compact: boolean;
  isDark: () => boolean;
  scheme: () => VenireEnergyBubbleScheme;
  onPress: () => void;
}) {
  const accent = props.item.accentColor || props.scheme().primary;
  const tonal = () =>
    resolveWorkspaceTonalColors(accent, props.scheme(), props.isCurrent(), props.isFocused());
  const fill = () =>
    resolvedCardFill(accent, props.scheme(), props.isCurrent(), props.isFocused(), tonal().container);
  const radii = groupedItemRadii(props.index, props.totalCount);
  const displayName = props.item.pinned ? `${props.item.name} ★` : props.item.name;
  const badge = () => (props.isCurrent() ? props.currentBadgeLabel : props.item.badgeText ?? "");

  return (
    <View
      role="button"
      testID={`venire-ws-row-${props.item.id}`}
      accessibilityLabel={`切换到工作空间 ${props.item.name}`}
      onPress={props.onPress}
      class={props.compact ? "flex-row items-center px-[10px] py-[7px]" : "flex-row items-center px-[12px] py-[9px]"}
      style={{
        ...radii,
        backgroundColor: fill(),
        borderWidth: props.isCurrent() ? 1.2 : 0,
        borderColor: props.isCurrent() ? (tonal().outline ?? accent) : "transparent",
      }}
    >
      <VenireWorkspaceEmblem
        id={props.item.id}
        siteKey={props.item.siteKey}
        glyph={props.item.glyph}
        index={props.index}
        iconText={props.item.iconText}
        accentColor={accent}
        size={props.compact ? 32 : 40}
        isActive={() => props.isCurrent() || props.isFocused()}
        isDark={props.isDark}
      />
      <View class={props.compact ? "flex-1 ml-[10px] min-w-0" : "flex-1 ml-[12px] min-w-0"}>
        <Text
          class={props.compact ? "text-[13.5px] leading-[17px] truncate" : "text-[15px] leading-[19px] truncate"}
          style={{
            color: props.scheme().onSurface,
            fontWeight: props.isCurrent() ? "800" : "600",
          }}
        >
          {displayName}
        </Text>
        {props.item.subtitle ? (
          <Text
            class="text-[11.5px] leading-[15px] mt-[1px] truncate"
            style={{ color: props.scheme().onSurfaceVariant }}
          >
            {props.item.subtitle}
          </Text>
        ) : null}
      </View>
      {badge() ? (
        <View class="ml-[6px]">
          <PillBadge
            label={badge()}
            fill={tonal().badgeFill}
            foreground={tonal().badgeForeground}
          />
        </View>
      ) : null}
      {!props.compact && !props.isCurrent() ? (
        <View
          class="w-[28px] h-[28px] rounded-full items-center justify-center ml-[6px] shrink-0"
          style={{ backgroundColor: props.scheme().surfaceContainerHighest }}
        >
          <VenireGlyph
            name={AppGlyphs.chevronForward}
            size={14}
            color={() => props.scheme().onSurfaceVariant}
          />
        </View>
      ) : null}
    </View>
  );
}

export function BentoGridRows(props: {
  items: readonly VenireSwitcherWorkspaceItem[];
  columns: number;
  allWorkspaces: readonly VenireSwitcherWorkspaceItem[];
  activeWorkspaceId: () => string;
  focusedWorkspaceId: () => string;
  currentBadgeLabel: string;
  isDark: () => boolean;
  scheme: () => VenireEnergyBubbleScheme;
  onSelect: (id: string) => void;
}) {
  const rows: VenireSwitcherWorkspaceItem[][] = [];
  for (let i = 0; i < props.items.length; i += props.columns) {
    rows.push(props.items.slice(i, i + props.columns));
  }
  const origIdx = (id: string) => Math.max(0, props.allWorkspaces.findIndex((w) => w.id === id));

  return (
    <View class="flex-col gap-[8px]">
      {rows.map((slice) => (
        <View class="flex-row gap-[8px]">
          {Array.from({ length: props.columns }, (_, col) => {
            const ws = slice[col];
            if (!ws) {
              return <View class="flex-1" />;
            }
            return (
              <CompactBentoCard
                item={ws}
                index={origIdx(ws.id)}
                isCurrent={() => props.activeWorkspaceId() === ws.id}
                isFocused={() => props.focusedWorkspaceId() === ws.id}
                currentBadgeLabel={props.currentBadgeLabel}
                isDark={props.isDark}
                scheme={props.scheme}
                onPress={() => props.onSelect(ws.id)}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

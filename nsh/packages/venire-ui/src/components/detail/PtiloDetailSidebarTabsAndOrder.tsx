/**
 * NSH-53: Detail sidebar built-in thumbnail multi-tab bar + internal module order customizer.
 *
 * Aligns with Flutter Dart sources (read-only reference):
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_live_detail_tabs.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart`
 */

import { resolveAdaptiveDetailTabStyle, PTILO_DETAIL_TABS_WIDTH_BOUNDS } from "./detail_customizer_contract";
import { signal, Text, View, type ImageAsset, type WheelEvent } from "nsh";
import { Badge, Button, Card, Divider, IconButton, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { tr } from "../../i18n/nsh_i18n";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import {
  VenireBubbleTabRail,
  type VenireBubbleTabItem,
  type VenireBubbleTabMode,
} from "../bubbles/VenireBubbleTabRail";

// ---------------------------------------------------------------------------
// 1. Multi-tab strip data model & helpers
// ---------------------------------------------------------------------------

export type PtiloDetailTabStyle = "auto" | "selectedOnly" | "standard" | "compact" | "coverOnly" | "labelOnly";

export interface PtiloDetailSidebarTab {
  readonly id: string;
  readonly title: string;
  readonly thumbnail?: string | ImageAsset | null;
  readonly iconLabel?: string;
  readonly subtitle?: string;
}

export interface PtiloDetailSidebarTabStripProps {
  readonly tabs: readonly PtiloDetailSidebarTab[];
  readonly activeTabId?: string | null;
  readonly tabStyle?: PtiloDetailTabStyle;
  readonly containerWidth?: number;
  readonly maxTabWidth?: number;
  readonly showNewButton?: boolean;
  readonly showCloseAll?: boolean;
  /** Defaults to false: hide per-tab close button unless explicitly enabled. */
  readonly showCloseButton?: boolean;
  /** Render without outer Card container (e.g. inside Bento module surface). */
  readonly bare?: boolean;
  readonly onVerticalWheel?: (e: WheelEvent) => void;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onCloseTab?: (tabId: string) => void;
  readonly onCloseToRight?: (id: string) => void;
  readonly onCloseOtherTabs?: (keepTabId: string) => void;
  readonly onMoveTab?: (fromId: string, targetId: string, after: boolean) => void;
  readonly onDetachTab?: (tabId: string) => void;
  readonly onToggleExpanded?: () => void;
  readonly onNewTab?: () => void;
  readonly onCloseAllTabs?: () => void;
  readonly testID?: string;
}

export function resolveDetailTabWidth(style: PtiloDetailTabStyle, maxTabWidth?: number): number {
  const bounds = PTILO_DETAIL_TABS_WIDTH_BOUNDS;
  const cap = Number.isFinite(maxTabWidth) ? Math.max(bounds.min, Math.min(bounds.max, maxTabWidth!)) : bounds.default;
  if (style === "coverOnly") return 44;
  if (style === "labelOnly") return Math.min(cap - 36, 240);
  // The shared rail uses a fixed item width. Keep its 128dp compact density
  // while allowing wider labels when the user raises the Flutter width limit.
  if (style === "compact") return Math.max(120, cap - 48);
  return cap;
}

export interface PtiloDetailTabSessionState {
  readonly tabs: readonly PtiloDetailSidebarTab[];
  readonly activeTabId: string | null;
}

/** Open or activate a detail sidebar tab with deduplication and LRU cap. */
export function openOrActivateDetailTab(
  tabs: readonly PtiloDetailSidebarTab[],
  newTab: PtiloDetailSidebarTab,
  maxTabs = 12,
): PtiloDetailTabSessionState {
  const existingIdx = tabs.findIndex((t) => t.id === newTab.id);
  if (existingIdx >= 0) {
    const next = [...tabs];
    next[existingIdx] = { ...next[existingIdx], ...newTab };
    return { tabs: next, activeTabId: newTab.id };
  }
  const cap = Math.max(1, Math.floor(maxTabs));
  const next = [...tabs, newTab];
  while (next.length > cap) {
    next.shift();
  }
  return { tabs: next, activeTabId: newTab.id };
}

/** Close a detail sidebar tab and choose the nearest remaining active tab. */
export function closeDetailTab(
  tabs: readonly PtiloDetailSidebarTab[],
  activeTabId: string | null | undefined,
  targetTabId: string,
): PtiloDetailTabSessionState {
  const idx = tabs.findIndex((t) => t.id === targetTabId);
  if (idx < 0) {
    return { tabs: [...tabs], activeTabId: activeTabId ?? null };
  }
  const next = tabs.filter((t) => t.id !== targetTabId);
  if (next.length === 0) {
    return { tabs: [], activeTabId: null };
  }
  if (activeTabId !== targetTabId) {
    return { tabs: next, activeTabId: activeTabId ?? next[0].id };
  }
  const fallbackIdx = Math.min(idx, next.length - 1);
  return { tabs: next, activeTabId: next[fallbackIdx].id };
}

/** Reorder tabs inside the sidebar tab strip safely. */
export function reorderDetailTab<T extends PtiloDetailSidebarTab>(
  tabs: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= tabs.length ||
    toIndex < 0 ||
    toIndex >= tabs.length ||
    fromIndex === toIndex
  ) {
    return [...tabs];
  }
  const next = [...tabs];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

/** Filter and return visible sidebar modules in their exact customized order. */
export function resolveOrderedVisibleModules(
  modules: readonly PtiloDetailModuleEntry[],
): PtiloDetailModuleEntry[] {
  return modules.filter((m) => m.visible);
}

export function PtiloDetailSidebarTabStrip(props: PtiloDetailSidebarTabStripProps) {
  const themeState = useVenireExpressiveTheme();
  const style = () => resolveAdaptiveDetailTabStyle(props.tabStyle ?? "standard", props.containerWidth ?? 420);
  const expanded = () => style() !== "coverOnly";
  const railMode = (): VenireBubbleTabMode => {
    const s = style();
    if (s === "selectedOnly") return "selectedOnly";
    if (s === "labelOnly") return "labelOnly";
    if (s === "compact") return "compact";
    return "expanded";
  };
  // The shared rail handles selected-only expansion with per-item widths.
  const itemWidth = () => style() === "coverOnly"
    ? undefined : resolveDetailTabWidth(style(), props.maxTabWidth);
  const items = (): readonly VenireBubbleTabItem[] =>
    props.tabs.map((tab) => ({
      id: tab.id,
      title: tab.title,
      subtitle: style() === "standard" ? tab.subtitle : undefined,
      tooltip: tab.subtitle ? `${tab.title} · ${tab.subtitle}` : tab.title,
      cover: tab.thumbnail ?? null,
      fallbackLabel: tab.iconLabel ?? (tab.title.trim().slice(0, 1).toUpperCase() || "T"),
      badge: "favorite",
    }));

  const trailing = () => {
    const hasNew = props.showNewButton !== false && Boolean(props.onNewTab);
    const hasCloseAll = Boolean(props.showCloseAll && props.onCloseAllTabs && props.tabs.length > 1);
    if (!hasNew && !hasCloseAll) return null;
    return (
      <View class="flex-row items-center shrink-0" style={{ gap: 4, paddingHorizontal: 4 }}>
        {hasNew ? (
          <IconButton
            testID="detail-sidebar-tab-new"
            accessibilityLabel="新建标签页"
            variant="tonal"
            size={30}
            onPress={props.onNewTab}
          >
            <VenireGlyph
              name={AppGlyphs.add}
              size={15}
              color={() => themeState().colors.onSecondaryContainer}
            />
          </IconButton>
        ) : null}
        {hasCloseAll ? (
          <View
            role="button"
            focusable
            testID="ptilo-detail-close-all-tabs"
            accessibilityLabel={`关闭全部 ${props.tabs.length} 个标签`}
            tooltip={`关闭全部 ${props.tabs.length} 个标签`}
            onPress={props.onCloseAllTabs}
            pressedStyle={{ opacity: 0.72 }}
            class="flex-row items-center justify-center shrink-0"
            style={{
              height: 32,
              paddingHorizontal: 9,
              borderRadius: 999,
              gap: 3,
              backgroundColor: themeState().colors.surfaceContainerHigh,
              cursor: "pointer",
            }}
          >
            <VenireGlyph
              name={AppGlyphs.close}
              size={13}
              color={() => themeState().colors.onSurfaceVariant}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: themeState().colors.onSurfaceVariant,
              }}
            >
              {String(props.tabs.length)}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  const showClose = () => Boolean(props.showCloseButton && props.onCloseTab);
  const rail = () => (
    <VenireBubbleTabRail
      items={items()}
      activeId={props.activeTabId}
      horizontal={true}
      edge="top"
      expanded={expanded()}
      rowLayout={true}
      mode={railMode()}
      itemWidth={itemWidth()}
      showSelectedClose={showClose()}
      showInlineClose={showClose()}
      flushLeading={true}
      onVerticalWheel={props.onVerticalWheel}
      idPrefix="detail-sidebar-tab"
      railTestID="detail-sidebar-tab-rail"
      listTestID="detail-sidebar-tab-list"
      listAccessibilityLabel="图片详情多标签记录"
      tabTestID={(id) => `detail-sidebar-tab-${id}`}
      tabCloseTestID={(id) => `detail-sidebar-tab-close-${id}`}
      onSelect={(id) => props.onSelectTab?.(id)}
      onClose={props.onCloseTab}
      onCloseOthers={props.onCloseOtherTabs}
      onCloseToRight={props.onCloseToRight}
      onCloseAll={props.onCloseAllTabs}
      onMove={props.onMoveTab}
      onDetach={props.onDetachTab}
      onToggle={props.onToggleExpanded}
      trailing={trailing}
    />
  );

  if (props.bare) {
    return (
      <View testID={props.testID ?? "ptilo-detail-multi-tab-strip"} style={{ overflow: "hidden" }}>
        {rail()}
      </View>
    );
  }

  return (
    <Card
      testID={props.testID ?? "ptilo-detail-multi-tab-strip"}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerLow"
      style={{ backgroundColor: themeState().colors.surfaceContainerLow, overflow: "hidden" }}
    >
      {rail()}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 2. Sidebar internal module order customizer & ~/.freya/ serialization
// ---------------------------------------------------------------------------

export const PTILO_DETAIL_MODULE_IDS = [
  "tabs",
  "identity",
  "tags",
  "comments",
  "artistMore",
  "related",
  "stats",
] as const;

export type PtiloDetailModuleId = (typeof PTILO_DETAIL_MODULE_IDS)[number];

export interface PtiloDetailModuleEntry {
  readonly id: PtiloDetailModuleId | string;
  readonly label: string;
  readonly visible: boolean;
}

export interface PtiloDetailModuleOrderConfig {
  readonly version: 1;
  readonly modules: readonly PtiloDetailModuleEntry[];
}

export const DEFAULT_DETAIL_SIDEBAR_MODULES: readonly PtiloDetailModuleEntry[] = [
  { id: "tabs", label: "多标签记录", visible: true },
  { id: "identity", label: "作品信息与作者", visible: true },
  { id: "tags", label: "标签区", visible: true },
  { id: "comments", label: "评论区", visible: true },
  { id: "artistMore", label: "作者更多作品", visible: true },
  { id: "related", label: "相关推荐", visible: true },
  { id: "stats", label: "统计与参数", visible: true },
];

export function moveDetailSidebarModule(
  modules: readonly PtiloDetailModuleEntry[],
  fromIndex: number,
  toIndex: number,
): PtiloDetailModuleEntry[] {
  if (
    fromIndex < 0 ||
    fromIndex >= modules.length ||
    toIndex < 0 ||
    toIndex >= modules.length ||
    fromIndex === toIndex
  ) {
    return [...modules];
  }
  const next = [...modules];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

export function toggleDetailSidebarModuleVisibility(
  modules: readonly PtiloDetailModuleEntry[],
  moduleId: string,
  visible?: boolean,
): PtiloDetailModuleEntry[] {
  return modules.map((entry) =>
    entry.id === moduleId
      ? { ...entry, visible: visible !== undefined ? visible : !entry.visible }
      : entry,
  );
}

export function isDefaultDetailSidebarOrder(
  modules: readonly PtiloDetailModuleEntry[],
  defaults: readonly PtiloDetailModuleEntry[] = DEFAULT_DETAIL_SIDEBAR_MODULES,
): boolean {
  if (modules.length !== defaults.length) return false;
  return modules.every(
    (entry, idx) => entry.id === defaults[idx].id && entry.visible === defaults[idx].visible,
  );
}

/** Serialize sidebar module layout for `~/.freya/` persistence. */
export function serializeDetailSidebarOrderConfig(
  modules: readonly PtiloDetailModuleEntry[],
): string {
  const payload: PtiloDetailModuleOrderConfig = {
    version: 1,
    modules: modules.map((m) => ({
      id: m.id,
      label: m.label,
      visible: Boolean(m.visible),
    })),
  };
  return JSON.stringify(payload);
}

/** Parse persisted `~/.freya/` JSON safely, preserving default fallback entries. */
export function deserializeDetailSidebarOrderConfig(
  raw: string | null | undefined,
  defaults: readonly PtiloDetailModuleEntry[] = DEFAULT_DETAIL_SIDEBAR_MODULES,
): PtiloDetailModuleEntry[] {
  if (!raw) return [...defaults];
  try {
    const parsed = JSON.parse(raw) as Partial<PtiloDetailModuleOrderConfig>;
    if (!parsed || !Array.isArray(parsed.modules)) return [...defaults];
    const defaultById = new Map(defaults.map((d) => [d.id, d]));
    const seen = new Set<string>();
    const result: PtiloDetailModuleEntry[] = [];
    for (const item of parsed.modules) {
      if (!item || typeof item.id !== "string" || seen.has(item.id)) continue;
      const base = defaultById.get(item.id);
      seen.add(item.id);
      result.push({
        id: item.id,
        label: typeof item.label === "string" && item.label.trim() ? item.label : (base?.label ?? item.id),
        visible: typeof item.visible === "boolean" ? item.visible : (base?.visible ?? true),
      });
    }
    for (const d of defaults) {
      if (!seen.has(d.id)) result.push(d);
    }
    return result;
  } catch {
    return [...defaults];
  }
}

export interface PtiloDetailModuleOrderCustomizerProps {
  readonly modules?: readonly PtiloDetailModuleEntry[];
  readonly onChange?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
  readonly onReset?: () => void;
  readonly testID?: string;
}

export function PtiloDetailModuleOrderCustomizer(props: PtiloDetailModuleOrderCustomizerProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const localModules = signal<readonly PtiloDetailModuleEntry[]>(
    props.modules ?? DEFAULT_DETAIL_SIDEBAR_MODULES,
  );
  const currentModules = () => props.modules ?? localModules();
  // The host omits tabs when its strip lives outside the Bento modules.
  const defaults = () => currentModules().some(m => m.id === "tabs")
    ? DEFAULT_DETAIL_SIDEBAR_MODULES : DEFAULT_DETAIL_SIDEBAR_MODULES.slice(1);
  const isDefault = () => isDefaultDetailSidebarOrder(currentModules(), defaults());

  const emit = (next: PtiloDetailModuleEntry[]) => {
    localModules.set(next);
    props.onChange?.(next, serializeDetailSidebarOrderConfig(next));
  };

  const handleReset = () => {
    if (props.onChange || !props.onReset) emit([...defaults()]);
    else props.onReset();
  };

  return (
    <Card
      testID={props.testID ?? "ptilo-detail-module-order-list"}
      variant="outlined"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View class="flex-col" style={{ padding: 14, gap: 10 }}>
        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          <View class="flex-col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "800",
                color: themeState().colors.onSurface,
                textOverflow: "ellipsis",
                flexShrink: 1,
              }}
            >
              {tr("detail.module_order_visibility")}
            </Text>
            <Text
              style={{
                fontSize: 11,
                color: themeState().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
                flexShrink: 1,
              }}
            >
              {tr("detail.module_order_hint")}
            </Text>
          </View>
          <Button
            testID="detail-module-order-reset"
            variant="text"
            size="extraSmall"
            disabled={isDefault()}
            accessibilityLabel="恢复默认侧边栏模块顺序"
            accessibilityState={{ disabled: isDefault() }}
            label={tr("detail.reset_default")}
            onPress={handleReset}
          />
        </View>

        <Divider />

        <View class="flex-col" style={{ gap: 6 }}>
          {currentModules().map((entry, idx) => {
            const canUp = idx > 0;
            const canDown = idx < currentModules().length - 1;
            return (
              <Card
                testID={`detail_module_order_item_${entry.id}`}
                variant="filled"
                shape="large"
                containerColor={
                  entry.visible ? "surfaceContainerHigh" : "surfaceContainerLowest"
                }
              >
                <View
                  class="flex-row items-center justify-between"
                  style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 8 }}
                >
                  <View class="flex-row items-center"
                    testID={`detail-module-label-${entry.id}`}
                    accessibilityLabel={tr("detail.toggle_module", {label: entry.label})}
                    accessibilityState={{checked: entry.visible}}
                    onPress={() => emit(toggleDetailSidebarModuleVisibility(currentModules(), entry.id, !entry.visible))}
                    style={{gap: 8, flex: 1, minWidth: 0, minHeight: 32, cursor: "pointer"}}>
                    <Badge
                      inline={true}
                      label={String(idx + 1)}
                      containerColor="primaryContainer"
                      contentColor="onPrimaryContainer"
                    />
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: "700",
                        color: entry.visible
                          ? themeState().colors.onSurface
                          : themeState().colors.onSurfaceVariant,
                        textOverflow: "ellipsis",
                        flexShrink: 1,
                        minWidth: 0,
                      }}
                    >
                      {entry.label}
                    </Text>
                  </View>

                  <View class="flex-row items-center" style={{ gap: 4, flexShrink: 0 }}>
                    <IconButton
                      testID={`detail-module-move-up-${entry.id}`}
                      accessibilityLabel={`上移模块：${entry.label}`}
                      accessibilityState={{ disabled: !canUp }}
                      variant="text"
                      size={28}
                      disabled={!canUp}
                      onPress={() => emit(moveDetailSidebarModule(currentModules(), idx, idx - 1))}
                    >
                      <VenireGlyph
                        name={AppGlyphs.arrowUp}
                        size={14}
                        color={() =>
                          canUp
                            ? themeState().colors.onSurface
                            : themeState().colors.onSurfaceVariant
                        }
                      />
                    </IconButton>
                    <IconButton
                      testID={`detail-module-move-down-${entry.id}`}
                      accessibilityLabel={`下移模块：${entry.label}`}
                      accessibilityState={{ disabled: !canDown }}
                      variant="text"
                      size={28}
                      disabled={!canDown}
                      onPress={() => emit(moveDetailSidebarModule(currentModules(), idx, idx + 1))}
                    >
                      <VenireGlyph
                        name={AppGlyphs.arrowDown}
                        size={14}
                        color={() =>
                          canDown
                            ? themeState().colors.onSurface
                            : themeState().colors.onSurfaceVariant
                        }
                      />
                    </IconButton>
                    <Switch
                      testID={`detail-module-visible-${entry.id}`}
                      checked={entry.visible}
                      accessibilityLabel={`显示或隐藏模块：${entry.label}`}
                      accessibilityState={{ checked: entry.visible }}
                      onChange={(e) =>
                        emit(
                          toggleDetailSidebarModuleVisibility(
                            currentModules(),
                            entry.id,
                            e.checked,
                          ),
                        )
                      }
                    />
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      </View>
    </Card>
  );
}

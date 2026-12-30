/**
 * NSH-53: Detail sidebar built-in thumbnail multi-tab bar + internal module order customizer.
 *
 * Aligns with Flutter Dart sources (read-only reference):
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_live_detail_tabs.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart`
 */

import { Image, Scroll, signal, Text, View, type ImageAsset } from "nsh";
import { Badge, Button, Card, Divider, IconButton, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { tr } from "../../i18n/nsh_i18n";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";

// ---------------------------------------------------------------------------
// 1. Multi-tab strip data model & helpers
// ---------------------------------------------------------------------------

export type PtiloDetailTabStyle = "standard" | "compact" | "coverOnly" | "labelOnly";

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
  readonly maxTabWidth?: number;
  readonly showNewButton?: boolean;
  readonly showCloseAll?: boolean;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onCloseTab?: (tabId: string) => void;
  readonly onNewTab?: () => void;
  readonly onCloseAllTabs?: () => void;
  readonly testID?: string;
}

export function resolveDetailTabWidth(style: PtiloDetailTabStyle, maxTabWidth?: number): number {
  const cap = Math.max(48, Math.min(240, maxTabWidth ?? 168));
  if (style === "coverOnly") return 44;
  if (style === "compact") return Math.min(cap, 128);
  if (style === "labelOnly") return Math.min(cap, 140);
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
export function reorderDetailTab(
  tabs: readonly PtiloDetailSidebarTab[],
  fromIndex: number,
  toIndex: number,
): PtiloDetailSidebarTab[] {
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
  const style = () => props.tabStyle ?? "standard";
  const tabWidth = () => resolveDetailTabWidth(style(), props.maxTabWidth);

  return (
    <Card
      testID={props.testID ?? "ptilo-detail-multi-tab-strip"}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerLow"
      style={{ backgroundColor: themeState().colors.surfaceContainerLow }}
    >
      <View
        class="flex-row items-center"
        style={{ minHeight: 48, paddingHorizontal: 8, gap: 6 }}
      >
        <Scroll horizontal={true} style={{ flex: 1, minWidth: 0 }}>
          <View class="flex-row items-center" style={{ gap: 6, paddingVertical: 4 }}>
            {props.tabs.map((tab) => {
              const active = tab.id === props.activeTabId;
              const initials =
                tab.iconLabel ?? (tab.title.trim().slice(0, 1).toUpperCase() || "T");
              const resolvedWidth =
                style() === "standard" && props.maxTabWidth === undefined
                  ? 204
                  : tabWidth();
              return (
                <View
                  testID={`detail-sidebar-tab-${tab.id}`}
                  accessibilityLabel={`切换标签：${tab.title}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => props.onSelectTab?.(tab.id)}
                  class="flex-row items-center"
                  style={{
                    width: resolvedWidth,
                    minHeight: 38,
                    paddingHorizontal: style() === "coverOnly" ? 6 : 8,
                    paddingVertical: 4,
                    gap: 6,
                    borderRadius: 12,
                    borderCurve: "continuous",
                    backgroundColor: active
                      ? themeState().colors.secondaryContainer
                      : themeState().colors.surfaceContainerHigh,
                    borderWidth: active ? 1 : 0,
                    borderColor: themeState().colors.primary,
                    flexShrink: 0,
                    overflow: "hidden",
                    cursor: "pointer",
                  }}
                >
                  {style() !== "labelOnly" ? (
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        overflow: "hidden",
                        backgroundColor: themeState().colors.primaryContainer,
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {tab.thumbnail ? (
                        <Image
                          src={tab.thumbnail}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: "800",
                            color: themeState().colors.onPrimaryContainer,
                          }}
                        >
                          {initials}
                        </Text>
                      )}
                    </View>
                  ) : null}

                  {style() !== "coverOnly" ? (
                    <View
                      class="flex-col"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        overflow: "hidden",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          lineHeight: 15,
                          fontWeight: active ? "800" : "600",
                          color: active
                            ? themeState().colors.onSecondaryContainer
                            : themeState().colors.onSurface,
                          flexWrap: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          flexShrink: 1,
                          minWidth: 0,
                        }}
                      >
                        {tab.title}
                      </Text>
                      {style() === "standard" && tab.subtitle ? (
                        <Text
                          style={{
                            fontSize: 9.5,
                            lineHeight: 12,
                            color: active
                              ? themeState().colors.onSecondaryContainer
                              : themeState().colors.onSurfaceVariant,
                            flexWrap: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            flexShrink: 1,
                            minWidth: 0,
                          }}
                        >
                          {tab.subtitle}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}

                  {props.onCloseTab && style() !== "coverOnly" ? (
                    <IconButton
                      testID={`detail-sidebar-tab-close-${tab.id}`}
                      accessibilityLabel={`关闭标签：${tab.title}`}
                      variant="text"
                      size={22}
                      onPress={() => props.onCloseTab?.(tab.id)}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: active
                            ? themeState().colors.onSecondaryContainer
                            : themeState().colors.onSurfaceVariant,
                        }}
                      >
                        ×
                      </Text>
                    </IconButton>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Scroll>

        {props.showNewButton !== false && props.onNewTab ? (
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

        {props.showCloseAll && props.onCloseAllTabs && props.tabs.length > 1 ? (
          <Button
            testID="ptilo-detail-close-all-tabs"
            variant="text"
            size="extraSmall"
            accessibilityLabel={`关闭全部 ${props.tabs.length} 个标签`}
            label={`全部关闭 (${props.tabs.length})`}
            onPress={props.onCloseAllTabs}
          />
        ) : null}
      </View>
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
  { id: "tabs", label: "多标签页栏", visible: true },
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
  const isDefault = () => isDefaultDetailSidebarOrder(currentModules());

  const emit = (next: PtiloDetailModuleEntry[]) => {
    localModules.set(next);
    props.onChange?.(next, serializeDetailSidebarOrderConfig(next));
  };

  const handleReset = () => {
    const defaults = [...DEFAULT_DETAIL_SIDEBAR_MODULES];
    emit(defaults);
    props.onReset?.();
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

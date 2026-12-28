/**
 * NSH-39 Dock & Navigation Customization Showcase (`nsh-m3@0.3.3` + `expressive/`).
 *
 * Reuses `VenireFloatingDock` + `VenireExpressiveThemeProvider` and mirrors
 * `workbench/src/freyaSharedStore.ts` persistence keys:
 * - `navigation.mobileDockTabOrder`
 * - `navigation.mobileDockHiddenTabs`
 *
 * Covers:
 * - `labelMode` 3 states: `selectedOnly` | `always` | `iconOnly`
 * - `collapsed` state (normal vs compact/collapsed floating pill)
 * - Per-slot show/hide & ↑/↓ reorder + optional `hub` slot
 * - Interactive draft preview → reset → save persistence round-trip
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  ADD_CIRCLE,
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  EDIT,
  PALETTE,
  RESTART_ALT,
  SHUFFLE,
  UNDO,
} from "nsh-m3/icons/rounded";
import {
  VENIRE_DOCK_LABEL_MODES,
  VenireExpressiveThemeProvider,
  VenireFloatingDock,
  type VenireDockDestination,
  type VenireDockLabelMode,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive";

export const K_MOBILE_DOCK_TAB_ORDER_KEY = "navigation.mobileDockTabOrder";
export const K_MOBILE_DOCK_HIDDEN_TABS_KEY = "navigation.mobileDockHiddenTabs";
export const K_DOCK_LABEL_MODE_KEY = "navigation.mobileDockLabelMode";
export const K_DOCK_COLLAPSED_KEY = "navigation.mobileDockCollapsed";
export const K_DOCK_SHOW_HUB_KEY = "navigation.mobileDockShowHub";

export const DOCK_LABEL_MODE_LABELS: Readonly<Record<VenireDockLabelMode, string>> = {
  selectedOnly: "仅选中",
  always: "常驻文字",
  iconOnly: "纯图标",
};

export interface DockCustomizationConfig {
  readonly order: readonly string[];
  readonly hiddenIds: readonly string[];
  readonly labelMode: VenireDockLabelMode;
  readonly collapsed: boolean;
  readonly showHub: boolean;
}

export interface DockSharedStoreLike {
  stringValue?(key: string, fallback: string): string;
  setSettingValue(key: string, value: unknown): Promise<void>;
}

export const DOCK_CATALOG: readonly VenireDockDestination[] = [
  { id: "recommend", label: "推荐", iconSource: SHUFFLE },
  { id: "discover", label: "发现", iconSource: PALETTE },
  { id: "ranking", label: "榜单", iconSource: RESTART_ALT },
  { id: "library", label: "收藏", iconSource: EDIT },
  { id: "me", label: "我的", iconSource: UNDO },
];

export const DEFAULT_DOCK_CONFIG: DockCustomizationConfig = {
  order: ["recommend", "discover", "ranking", "library", "me"],
  hiddenIds: [],
  labelMode: "selectedOnly",
  collapsed: false,
  showHub: true,
};

export function resolveVisibleDockDestinations(
  config: DockCustomizationConfig,
  catalog: readonly VenireDockDestination[] = DOCK_CATALOG,
  maxSlots = 5,
): VenireDockDestination[] {
  const byId = new Map(catalog.map((d) => [d.id, d]));
  const hidden = new Set(config.hiddenIds);
  const seen = new Set<string>();
  const out: VenireDockDestination[] = [];

  for (const id of config.order) {
    const dest = byId.get(id);
    if (!dest || seen.has(id) || hidden.has(id)) continue;
    seen.add(id);
    out.push(dest);
  }
  for (const dest of catalog) {
    if (seen.has(dest.id) || hidden.has(dest.id)) continue;
    seen.add(dest.id);
    out.push(dest);
  }
  if (out.length === 0 && catalog.length > 0) {
    out.push(catalog[0]);
  }
  return out.slice(0, Math.max(1, maxSlots));
}

export function toggleDockSlotHidden(
  config: DockCustomizationConfig,
  id: string,
): DockCustomizationConfig {
  const isHidden = config.hiddenIds.includes(id);
  if (isHidden) {
    return {
      ...config,
      hiddenIds: config.hiddenIds.filter((x) => x !== id),
    };
  }
  // Keep at least 1 visible slot.
  const currentlyVisible = resolveVisibleDockDestinations(config).length;
  if (currentlyVisible <= 1) return config;
  return {
    ...config,
    hiddenIds: [...config.hiddenIds, id],
  };
}

export function moveDockSlot(
  config: DockCustomizationConfig,
  id: string,
  delta: number,
): DockCustomizationConfig {
  const list = [...config.order];
  const idx = list.indexOf(id);
  if (idx < 0) return config;
  const target = idx + delta;
  if (target < 0 || target >= list.length) return config;
  const tmp = list[idx];
  list[idx] = list[target];
  list[target] = tmp;
  return { ...config, order: list };
}

function parseLabelMode(raw: string): VenireDockLabelMode {
  if (raw === "always" || raw === "iconOnly" || raw === "selectedOnly") return raw;
  return "selectedOnly";
}

function parseJsonStringArray(raw: string, fallback: readonly string[]): string[] {
  if (!raw.trim()) return [...fallback];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((x) => String(x)).filter(Boolean);
    }
  } catch {
    // Fallback below
  }
  return [...fallback];
}

export function readDockCustomizationFromStore(
  store: DockSharedStoreLike,
): DockCustomizationConfig {
  const read = (k: string, fb: string) => store.stringValue?.(k, fb) ?? fb;
  return {
    order: parseJsonStringArray(read(K_MOBILE_DOCK_TAB_ORDER_KEY, ""), DEFAULT_DOCK_CONFIG.order),
    hiddenIds: parseJsonStringArray(read(K_MOBILE_DOCK_HIDDEN_TABS_KEY, ""), []),
    labelMode: parseLabelMode(read(K_DOCK_LABEL_MODE_KEY, DEFAULT_DOCK_CONFIG.labelMode)),
    collapsed: read(K_DOCK_COLLAPSED_KEY, "false") === "true",
    showHub: read(K_DOCK_SHOW_HUB_KEY, "true") !== "false",
  };
}

export async function saveDockCustomizationToStore(
  store: DockSharedStoreLike,
  config: DockCustomizationConfig,
): Promise<void> {
  await store.setSettingValue(K_MOBILE_DOCK_TAB_ORDER_KEY, [...config.order]);
  await store.setSettingValue(K_MOBILE_DOCK_HIDDEN_TABS_KEY, [...config.hiddenIds]);
  await store.setSettingValue(K_DOCK_LABEL_MODE_KEY, config.labelMode);
  await store.setSettingValue(K_DOCK_COLLAPSED_KEY, config.collapsed);
  await store.setSettingValue(K_DOCK_SHOW_HUB_KEY, config.showHub);
}

function createInMemoryDockStore(): DockSharedStoreLike & {
  writeCount: () => number;
  snapshot: () => Record<string, unknown>;
} {
  const data: Record<string, unknown> = {};
  let writes = 0;
  return {
    writeCount: () => writes,
    snapshot: () => ({ ...data }),
    stringValue: (key, fallback) => {
      const val = data[key];
      if (val === undefined || val === null) return fallback;
      if (typeof val === "string") return val;
      if (typeof val === "boolean") return val ? "true" : "false";
      return JSON.stringify(val);
    },
    async setSettingValue(key, value) {
      writes += 1;
      data[key] = value;
    },
  };
}

function HubSlotButton(props: { readonly onPress: () => void }) {
  return (
    <IconButton
      testID="dock-hub-slot"
      accessibilityLabel="快捷空间"
      variant="tonal"
      size="small"
      onPress={props.onPress}
    >
      <Icon source={ADD_CIRCLE} size={18} />
    </IconButton>
  );
}

export default function DockCustomizerShowcase() {
  const preset = signal<VenirePalettePreset>("ptiloSage");
  const isDark = signal(true);
  const selectedId = signal("recommend");
  const draft = signal<DockCustomizationConfig>(DEFAULT_DOCK_CONFIG);
  const status = signal("未修改（默认 selectedOnly · 5 槽位可见）");
  const store = createInMemoryDockStore();

  const visibleDraftDestinations = () => resolveVisibleDockDestinations(draft());

  const handleSave = async () => {
    await saveDockCustomizationToStore(store, draft());
    const readBack = readDockCustomizationFromStore(store);
    const visCount = resolveVisibleDockDestinations(readBack).length;
    status.set(
      `已保存(${store.writeCount()}次写回) · mode:${readBack.labelMode} · collapsed:${String(readBack.collapsed)} · 可见:${visCount}`,
    );
  };

  const handleReset = () => {
    draft.set(DEFAULT_DOCK_CONFIG);
    status.set("已重置为默认草稿（点击保存应用写回）");
  };

  const orderedCatalog = () => {
    const byId = new Map(DOCK_CATALOG.map((d) => [d.id, d]));
    return draft()
      .order.map((id) => byId.get(id))
      .filter((x): x is VenireDockDestination => Boolean(x));
  };

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <Scroll class="flex-1">
        <View
          class="w-full px-[16px] py-[14px]"
          style={{
            gap: 14,
            backgroundColor: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.canvas : VENIRE_EXPRESSIVE_SURFACES.light.canvas,
          }}
        >
          {/* Header */}
          <View class="w-full flex-row items-center justify-between">
            <View style={{ gap: 2 }}>
              <Text
                class="text-[18px] font-bold"
                style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
              >
                Dock 与导航定制（NSH-39 R8）
              </Text>
              <Text
                testID="dock-customizer-status"
                class="text-[12px]"
                style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}
              >
                {status()}
              </Text>
            </View>
            <View class="flex-row items-center" style={{ gap: 8 }}>
              <Button
                testID="dock-toggle-preset"
                variant="tonal"
                size="small"
                label={preset() === "ptiloSage" ? "切 Energy" : "切 Sage"}
                onPress={() => preset.set(preset() === "ptiloSage" ? "energy" : "ptiloSage")}
              />
              <Button
                testID="dock-toggle-theme"
                variant="outlined"
                size="small"
                label={isDark() ? "切浅色" : "切深色"}
                onPress={() => isDark.set(!isDark())}
              />
            </View>
          </View>

          {/* Static Matrix: 3 labelModes + collapsed */}
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[14px] py-[12px]" style={{ gap: 12 }}>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Badge
                  inline={true}
                  label="三态对照"
                  containerColor="secondaryContainer"
                  contentColor="onSecondaryContainer"
                />
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
                >
                  selectedOnly / always / iconOnly + collapsed 折叠态
                </Text>
              </View>

              <View style={{ gap: 6 }}>
                <Text class="text-[11px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                  1. 仅选中显示文字（selectedOnly · 展开）
                </Text>
                <VenireFloatingDock
                  testID="dock-preview-selected-only"
                  destinations={DOCK_CATALOG}
                  selectedId={selectedId()}
                  onSelect={(id) => selectedId.set(id)}
                  labelMode="selectedOnly"
                  collapsed={false}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text class="text-[11px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                  2. 常驻文字（always · 隐藏“我的”槽位）
                </Text>
                <VenireFloatingDock
                  testID="dock-preview-always"
                  destinations={resolveVisibleDockDestinations({
                    ...DEFAULT_DOCK_CONFIG,
                    hiddenIds: ["me"],
                  })}
                  selectedId={selectedId()}
                  onSelect={(id) => selectedId.set(id)}
                  labelMode="always"
                  collapsed={false}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text class="text-[11px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                  3. 纯图标 + 折叠态 + Hub 槽位（iconOnly · collapsed）
                </Text>
                <VenireFloatingDock
                  testID="dock-preview-icon-only-collapsed"
                  destinations={resolveVisibleDockDestinations({
                    ...DEFAULT_DOCK_CONFIG,
                    hiddenIds: ["ranking", "me"],
                  })}
                  selectedId={selectedId()}
                  onSelect={(id) => selectedId.set(id)}
                  labelMode="iconOnly"
                  collapsed={true}
                  hub={<HubSlotButton onPress={() => status.set("点击了 Hub 快捷空间槽位")} />}
                />
              </View>
            </View>
          </Card>

          {/* Interactive Customizer */}
          <Card variant="outlined" radius={22} containerColor="surfaceContainerLow" class="w-full">
            <View class="w-full px-[16px] py-[14px]" style={{ gap: 12 }}>
              <View class="w-full flex-row items-center justify-between">
                <Text
                  class="text-[15px] font-bold"
                  style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
                >
                  实时定制预览
                </Text>
                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {VENIRE_DOCK_LABEL_MODES.map((m) => (
                    <ButtonGroupItem
                      testID={`dock-mode-${m}`}
                      label={DOCK_LABEL_MODE_LABELS[m]}
                      selected={draft().labelMode === m}
                      onPress={() => draft.set({ ...draft(), labelMode: m })}
                    />
                  ))}
                </ButtonGroup>
              </View>

              {/* Toggle strip */}
              <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
                <Chip
                  testID="dock-toggle-collapsed"
                  variant="filter"
                  label={draft().collapsed ? "折叠态 ✓" : "折叠态"}
                  selected={draft().collapsed}
                  onPress={() => draft.set({ ...draft(), collapsed: !draft().collapsed })}
                />
                <Chip
                  testID="dock-toggle-hub"
                  variant="filter"
                  label={draft().showHub ? "显示 Hub 槽位 ✓" : "显示 Hub 槽位"}
                  selected={draft().showHub}
                  onPress={() => draft.set({ ...draft(), showHub: !draft().showHub })}
                />
              </View>

              {/* Live preview */}
              <Card variant="filled" radius={16} containerColor="surface" class="w-full">
                <View class="w-full items-center py-[14px]">
                  <VenireFloatingDock
                    testID="dock-live-preview"
                    destinations={visibleDraftDestinations()}
                    selectedId={selectedId()}
                    onSelect={(id) => selectedId.set(id)}
                    labelMode={draft().labelMode}
                    collapsed={draft().collapsed}
                    hub={
                      draft().showHub ? (
                        <HubSlotButton onPress={() => status.set("点击了实时预览 Hub 槽位")} />
                      ) : undefined
                    }
                  />
                </View>
              </Card>

              <Divider orientation="horizontal" inset="fullWidth" />

              {/* Slot Show/Hide + Reorder List */}
              <View class="w-full" style={{ gap: 6 }}>
                {orderedCatalog().map((dest, idx) => {
                  const isHidden = () => draft().hiddenIds.includes(dest.id);
                  return (
                    <Card
                      variant="outlined"
                      radius={14}
                      containerColor="surfaceContainer"
                      class="w-full"
                    >
                      <View
                        class="w-full flex-row items-center justify-between px-[12px] py-[8px]"
                        style={{ gap: 8 }}
                      >
                        <View class="flex-row items-center" style={{ gap: 6 }}>
                          <IconButton
                            testID={`dock-move-up-${dest.id}`}
                            accessibilityLabel={`上移 ${dest.label}`}
                            variant="tonal"
                            size="extraSmall"
                            shape="square"
                            disabled={idx === 0}
                            onPress={() => draft.set(moveDockSlot(draft(), dest.id, -1))}
                          >
                            <Icon source={ARROW_UPWARD} size={14} />
                          </IconButton>
                          <IconButton
                            testID={`dock-move-down-${dest.id}`}
                            accessibilityLabel={`下移 ${dest.label}`}
                            variant="tonal"
                            size="extraSmall"
                            shape="square"
                            disabled={idx === orderedCatalog().length - 1}
                            onPress={() => draft.set(moveDockSlot(draft(), dest.id, 1))}
                          >
                            <Icon source={ARROW_DOWNWARD} size={14} />
                          </IconButton>
                          <Text
                            class="text-[13px] font-semibold"
                            style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
                          >
                            {dest.label}
                          </Text>
                        </View>
                        <Chip
                          testID={`dock-visibility-${dest.id}`}
                          variant="filter"
                          label={isHidden() ? "已隐藏" : "显示中"}
                          selected={!isHidden()}
                          onPress={() => draft.set(toggleDockSlotHidden(draft(), dest.id))}
                        />
                      </View>
                    </Card>
                  );
                })}
              </View>

              {/* Footer Actions */}
              <View class="w-full flex-row items-center justify-between pt-[4px]">
                <Button
                  testID="dock-reset"
                  variant="text"
                  size="small"
                  label="重置默认"
                  onPress={handleReset}
                />
                <Button
                  testID="dock-save"
                  variant="filled"
                  size="small"
                  label="保存应用"
                  onPress={() => {
                    void handleSave();
                  }}
                />
              </View>
            </View>
          </Card>
        </View>
      </Scroll>
    </VenireExpressiveThemeProvider>
  );
}

mount(DockCustomizerShowcase);

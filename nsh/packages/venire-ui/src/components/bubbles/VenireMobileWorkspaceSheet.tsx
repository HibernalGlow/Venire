/**
 * Local mobile bottom sheet for switching workspaces (`width < 600px`).
 * 1:1 port of `flutter/packages/venire_design_system/lib/src/navigation/venire_mobile_workspace_sheet.dart`.
 */

import { Scroll, Text, View, signal } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import { normalizeSafeAreaBottom } from "../mobile/mobileDockLayout";
import {
  getBubbleScheme,
  hexWithAlpha,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type VenireSwitcherWorkspaceItem,
} from "./types";
import {
  BentoGridRows,
  GroupedWorkspaceRow,
  categoryOf,
  extractCategories,
  filterWorkspaces,
} from "./workspaceSwitcherShared";

export interface VenireMobileWorkspaceSheetProps {
  readonly workspaces: readonly VenireSwitcherWorkspaceItem[];
  readonly activeWorkspaceId: () => string;
  readonly open: () => boolean;
  readonly viewportWidth: () => number;
  readonly viewportHeight: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  /** Optional native bottom safe-area inset (px or reactive getter) to clear system gesture bars. */
  readonly safeAreaBottom?: number | (() => number);
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly onDismiss: () => void;
}

export function VenireMobileWorkspaceSheet(props: VenireMobileWorkspaceSheetProps) {
  const selectedCategory = signal<string | null>(null);
  const expressive = useVenireExpressiveTheme();
  const scheme = (): VenireEnergyBubbleScheme =>
    getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  const menuTitle = props.menuTitle ?? "切换站点";
  const manageLabel = props.manageLabel ?? "管理";
  const currentBadgeLabel = props.currentBadgeLabel ?? "当前";
  const showManageAction = props.showManageAction ?? true;

  const categories = () => extractCategories(props.workspaces, 6);
  const visible = () => filterWorkspaces(props.workspaces, selectedCategory(), "");
  const useBentoGrid = () => props.workspaces.length <= 6;
  const safeBottom = () => normalizeSafeAreaBottom(props.safeAreaBottom);
  const sheetMarginBottom = () => (safeBottom() > 0 ? safeBottom() + 8 : 8);
  const maxSheetH = () =>
    Math.max(260, Math.round(props.viewportHeight() * 0.78) - safeBottom());
  const scrollMaxH = () =>
    Math.max(140, maxSheetH() - 90 - (categories().length > 0 ? 54 : 0));

  const sections = () => {
    const map = new Map<string, VenireSwitcherWorkspaceItem[]>();
    for (const ws of visible()) {
      const cat = categoryOf(ws);
      const list = map.get(cat);
      if (list) list.push(ws);
      else map.set(cat, [ws]);
    }
    return Array.from(map.entries());
  };

  return (
    <View
      testID="venire-mobile-workspace-sheet-overlay"
      class="absolute inset-0 flex-col justify-end"
      style={{
        display: props.open() ? "flex" : "none",
        zIndex: 55,
      }}
    >
      <View
        role="button"
        accessibilityLabel="关闭站点切换面板"
        onPress={props.onDismiss}
        class="absolute inset-0"
        style={{
          backgroundColor: hexWithAlpha(
            props.isDark()
              ? expressive().colors.surfaceContainerLowest
              : expressive().colors.onSurface,
            0.42,
          ),
        }}
      />

      <View
        testID="venire-mobile-workspace-sheet"
        class="mx-[8px] flex-col overflow-hidden"
        style={{
          marginBottom: sheetMarginBottom(),
          maxHeight: maxSheetH(),
          borderRadius: 28,
          backgroundColor: scheme().surfaceContainerLow,
          borderWidth: 1,
          borderColor: hexWithAlpha(scheme().outlineVariant, 0.34),
        }}
      >
        {/* Grab handle */}
        <View class="pt-[8px] items-center">
          <View
            class="w-[32px] h-[3.5px] rounded-full"
            style={{ backgroundColor: hexWithAlpha(scheme().outlineVariant, 0.8) }}
          />
        </View>

        {/* Sheet Header */}
        <View class="flex-row items-center justify-between pl-[16px] pt-[8px] pr-[12px] pb-[6px]">
          <View class="flex-1 min-w-0">
            <View class="flex-row items-center gap-[6px]">
              <Text
                class="text-[16px] leading-[20px] font-extrabold truncate"
                style={{ color: scheme().onSurface }}
              >
                {menuTitle}
              </Text>
              <View
                class="px-[7px] py-[1.5px] rounded-full"
                style={{ backgroundColor: scheme().secondaryContainer }}
              >
                <Text
                  class="text-[10.5px] leading-[13px] font-extrabold"
                  style={{ color: scheme().onSecondaryContainer }}
                >
                  {`${props.workspaces.length}`}
                </Text>
              </View>
            </View>
            <Text
              class="text-[11px] leading-[14px] mt-[2px]"
              style={{ color: hexWithAlpha(scheme().onSurfaceVariant, 0.78) }}
            >
              切换保持原位不刷新
            </Text>
          </View>

          {showManageAction && props.onManageWorkspaces ? (
            <View
              role="button"
              accessibilityLabel={manageLabel}
              onPress={() => props.onManageWorkspaces?.()}
              class="flex-row items-center gap-[4px] min-h-[44px] h-[44px] px-[14px] rounded-full ml-[8px]"
              style={{ backgroundColor: scheme().m3eTonalBg }}
            >
              <VenireGlyph
                name={AppGlyphs.sliders}
                size={14}
                color={() => scheme().m3eTonalFg}
              />
              <Text
                class="text-[12px] font-bold"
                style={{ color: scheme().m3eTonalFg }}
              >
                {manageLabel.length > 6 ? "管理" : manageLabel}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Category Filter Strip */}
        {categories().length > 0 ? (
          <View class="px-[12px] pb-[6px]">
            <Scroll horizontal>
              <View class="flex-row items-center gap-[4px]">
                <View
                  role="button"
                  onPress={() => selectedCategory.set(null)}
                  class="flex-row items-center gap-[4px] min-h-[44px] h-[44px] px-[14px] rounded-full"
                  style={{
                    backgroundColor:
                      selectedCategory() === null
                        ? scheme().secondaryContainer
                        : scheme().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[11.5px]"
                    style={{
                      color:
                        selectedCategory() === null
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                      fontWeight: selectedCategory() === null ? "800" : "600",
                    }}
                  >
                    全部
                  </Text>
                  <Text
                    class="text-[10.5px] font-bold"
                    style={{
                      color:
                        selectedCategory() === null
                          ? scheme().onSecondaryContainer
                          : scheme().onSurfaceVariant,
                    }}
                  >
                    {`${props.workspaces.length}`}
                  </Text>
                </View>

                {categories().map((cat) => {
                  const sel = () => selectedCategory() === cat.label;
                  return (
                    <View
                      role="button"
                      onPress={() => selectedCategory.set(cat.label)}
                      class="flex-row items-center gap-[4px] min-h-[44px] h-[44px] px-[14px] rounded-full"
                      style={{
                        backgroundColor: sel()
                          ? scheme().secondaryContainer
                          : scheme().surfaceContainerHigh,
                      }}
                    >
                      <Text
                        class="text-[11.5px]"
                        style={{
                          color: sel()
                            ? scheme().onSecondaryContainer
                            : scheme().onSurfaceVariant,
                          fontWeight: sel() ? "800" : "600",
                        }}
                      >
                        {cat.label}
                      </Text>
                      <Text
                        class="text-[10.5px] font-bold"
                        style={{
                          color: sel()
                            ? scheme().onSecondaryContainer
                            : scheme().onSurfaceVariant,
                        }}
                      >
                        {`${cat.count}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </Scroll>
          </View>
        ) : null}

        {/* Scrollable Sheet Body */}
        <Scroll style={{ maxHeight: scrollMaxH(), flexShrink: 1 }}>
          <View class="px-[12px] pt-[2px] pb-[14px]">
            {useBentoGrid() ? (
              <BentoGridRows
                items={visible()}
                columns={2}
                allWorkspaces={props.workspaces}
                activeWorkspaceId={props.activeWorkspaceId}
                focusedWorkspaceId={props.activeWorkspaceId}
                currentBadgeLabel={currentBadgeLabel}
                isDark={props.isDark}
                scheme={scheme}
                onSelect={props.onSelectWorkspace}
              />
            ) : selectedCategory() === null && categories().length > 0 ? (
              <View class="flex-col">
                {sections().map(([label, items], sIdx) => (
                  <View class={sIdx > 0 ? "mt-[10px]" : ""}>
                    <View class="flex-row items-center gap-[5px] px-[4px] pb-[4px]">
                      <Text
                        class="text-[11px] font-bold"
                        style={{ color: scheme().onSurfaceVariant }}
                      >
                        {label}
                      </Text>
                      <Text
                        class="text-[10.5px] font-semibold"
                        style={{ color: hexWithAlpha(scheme().onSurfaceVariant, 0.6) }}
                      >
                        {`${items.length}`}
                      </Text>
                    </View>
                    <View class="flex-col gap-[2px]">
                      {items.map((ws, idx) => (
                        <GroupedWorkspaceRow
                          item={ws}
                          index={idx}
                          totalCount={items.length}
                          isCurrent={() => props.activeWorkspaceId() === ws.id}
                          isFocused={() => false}
                          currentBadgeLabel={currentBadgeLabel}
                          compact={true}
                          isDark={props.isDark}
                          scheme={scheme}
                          onPress={() => props.onSelectWorkspace(ws.id)}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View class="flex-col gap-[2px]">
                {visible().map((ws, idx) => (
                  <GroupedWorkspaceRow
                    item={ws}
                    index={idx}
                    totalCount={visible().length}
                    isCurrent={() => props.activeWorkspaceId() === ws.id}
                    isFocused={() => false}
                    currentBadgeLabel={currentBadgeLabel}
                    compact={true}
                    isDark={props.isDark}
                    scheme={scheme}
                    onPress={() => props.onSelectWorkspace(ws.id)}
                  />
                ))}
              </View>
            )}
          </View>
        </Scroll>
      </View>
    </View>
  );
}

import { SystemMaterial } from "../chrome/system_material";
/**
 * Unified Venire Workspace Switcher Stage.
 *
 * 1:1 port of Flutter originals:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_stage.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_bento.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_workspace_switcher_tiles.dart`
 *
 * Modes:
 * - `"fullscreen"`: Global Expressive stage (asymmetric 4:8 Hero Bento + grouped
 *   compact Bento grids in landscape `width >= 720 && width/height >= 1.08`;
 *   connected grouped deck in portrait), with search pill, category filter dock,
 *   keyboard navigation, full mouse-wheel `<Scroll>`, and toggle to `"compact"`.
 * - `"compact"`: Local anchored floating popover (`VenireWorkspaceSwitcherPopover`)
 *   with bounded `<Scroll>` and toggle back to `"fullscreen"`.
 * - `"mobileSheet"`: Local mobile bottom sheet (`VenireMobileWorkspaceSheet`).
 */

import { Scroll, Text, View, signal } from "nsh";
import { Input } from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import { VenireWorkspaceEmblem } from "../sidebar/VenireWorkspaceEmblem";
import { VenireMobileWorkspaceSheet } from "./VenireMobileWorkspaceSheet";
import { VenireWorkspaceSwitcherPopover } from "./VenireWorkspaceSwitcherPopover";
import {
  getBubbleScheme,
  hexWithAlpha,
  resolveWorkspaceTonalColors,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type VenireSwitcherWorkspaceItem,
} from "./types";
import {
  BentoGridRows,
  GroupedWorkspaceRow,
  PillBadge,
  bentoColumnsForWidth,
  categoryOf,
  extractCategories,
  filterWorkspaces,
  glyphForWorkspaceCategory,
  resolvedCardFill,
} from "./workspaceSwitcherShared";

export type VenireWorkspaceSwitcherMode = "fullscreen" | "compact" | "mobileSheet";

export interface VenireWorkspaceSwitcherStageProps {
  readonly workspaces: readonly VenireSwitcherWorkspaceItem[];
  readonly activeWorkspaceId: () => string;
  readonly open: () => boolean;
  readonly mode: () => VenireWorkspaceSwitcherMode;
  readonly onModeChange?: (mode: VenireWorkspaceSwitcherMode) => void;
  readonly viewportWidth: () => number;
  readonly viewportHeight: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly menuTitle?: string;
  readonly manageLabel?: string;
  readonly currentBadgeLabel?: string;
  readonly showManageAction?: boolean;
  readonly anchorLeft?: number;
  readonly anchorTop?: number;
  readonly compactPanelWidth?: number;
  readonly onSelectWorkspace: (workspaceId: string) => void;
  readonly onManageWorkspaces?: () => void;
  readonly onDismiss: () => void;
}

function HeroWorkspaceCard(props: {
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
  const displayName = props.item.pinned ? `${props.item.name} ★` : props.item.name;

  return (
    <View
      role="button"
      testID={`venire-ws-hero-${props.item.id}`}
      accessibilityLabel={`切换到工作空间 ${props.item.name}`}
      onPress={props.onPress}
      class="flex-1 flex-col justify-between p-[16px] overflow-hidden"
      style={{
        minHeight: 152,
        borderRadius: 26,
        borderCurve: "continuous",
        backgroundColor: tonal().container,
        borderWidth: props.isCurrent() ? 1.5 : 1,
        borderColor: tonal().outline ?? hexWithAlpha(props.scheme().outlineVariant, 0.35),
      }}
    >
      <View class="flex-col">
        <View class="flex-row items-center justify-between">
          <VenireWorkspaceEmblem
            id={props.item.id}
            siteKey={props.item.siteKey}
            glyph={props.item.glyph}
            index={props.index}
            iconText={props.item.iconText}
            accentColor={accent}
            size={48}
            isActive={() => true}
            isDark={props.isDark}
          />
          <View class="flex-row items-center gap-[5px]">
            {props.item.badgeText ? (
              <PillBadge
                label={props.item.badgeText}
                fill={hexWithAlpha(props.scheme().surfaceContainerHighest, props.isDark() ? 0.72 : 0.85)}
                foreground={props.scheme().onSurfaceVariant}
              />
            ) : null}
            {props.isCurrent() ? (
              <PillBadge
                label={props.currentBadgeLabel}
                fill={tonal().badgeFill}
                foreground={tonal().badgeForeground}
              />
            ) : null}
          </View>
        </View>

        <Text
          class="text-[20px] leading-[24px] font-extrabold mt-[12px] truncate"
          style={{
            color: props.scheme().onSurface,
            numberOfLines: 1,
            flexShrink: 1,
            minWidth: 0,
            textOverflow: "ellipsis",
          }}
        >
          {displayName}
        </Text>
        {props.item.subtitle ? (
          <Text
            class="text-[12px] leading-[16px] mt-[4px]"
            style={{
              color: props.scheme().onSurfaceVariant,
              numberOfLines: 2,
              minWidth: 0,
              textOverflow: "ellipsis",
            }}
          >
            {props.item.subtitle}
          </Text>
        ) : null}
      </View>

      <View class="flex-row items-center mt-[14px]">
        <View
          class="flex-row items-center gap-[5px] px-[11px] py-[4.5px] rounded-full"
          style={{
            backgroundColor: props.isCurrent()
              ? tonal().badgeFill
              : props.scheme().surfaceContainerHighest,
          }}
        >
          <VenireGlyph
            name={props.isCurrent() ? AppGlyphs.check : AppGlyphs.arrowForward}
            size={13}
            color={() =>
              props.isCurrent() ? tonal().badgeForeground : props.scheme().onSurface
            }
          />
          <Text
            class="text-[11px] leading-[14px] font-bold"
            style={{
              color: props.isCurrent()
                ? tonal().badgeForeground
                : props.scheme().onSurface,
            }}
          >
            {props.isCurrent() ? "当前空间" : "进入空间"}
          </Text>
        </View>
      </View>
    </View>
  );
}

function FeaturedCompanionCard(props: {
  item: VenireSwitcherWorkspaceItem;
  index: number;
  prominent: boolean;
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
  const badgeLabel = () => (props.isCurrent() ? props.currentBadgeLabel : props.item.badgeText ?? "");

  return (
    <View
      role="button"
      testID={`venire-ws-companion-${props.item.id}`}
      accessibilityLabel={`切换到工作空间 ${props.item.name}`}
      onPress={props.onPress}
      class={props.prominent ? "flex-row items-center px-[14px] py-[11px]" : "flex-1 flex-col justify-between px-[12px] py-[10px]"}
      style={{
        borderRadius: props.isCurrent() || props.isFocused() ? 22 : 18,
        borderCurve: "continuous",
        backgroundColor: fill(),
        borderWidth: props.isCurrent() ? 1.5 : 1,
        borderColor: tonal().outline ?? hexWithAlpha(props.scheme().outlineVariant, 0.3),
      }}
    >
      {props.prominent ? (
        <View class="flex-row items-center flex-1 min-w-0">
          <VenireWorkspaceEmblem
            id={props.item.id}
            siteKey={props.item.siteKey}
            glyph={props.item.glyph}
            index={props.index}
            iconText={props.item.iconText}
            accentColor={accent}
            size={40}
            isActive={() => props.isCurrent() || props.isFocused()}
            isDark={props.isDark}
          />
          <View class="flex-1 ml-[12px] min-w-0">
            <View class="flex-row items-center gap-[6px] min-w-0">
              <Text
                class="text-[15px] leading-[19px] font-extrabold truncate"
                style={{
                  color: props.scheme().onSurface,
                  numberOfLines: 1,
                  flexShrink: 1,
                  minWidth: 0,
                  textOverflow: "ellipsis",
                }}
              >
                {displayName}
              </Text>
              {badgeLabel() ? (
                <PillBadge
                  label={badgeLabel()}
                  fill={tonal().badgeFill}
                  foreground={tonal().badgeForeground}
                />
              ) : null}
            </View>
            {props.item.subtitle ? (
              <Text
                class="text-[12px] leading-[16px] mt-[2px] truncate"
                style={{
                  color: props.scheme().onSurfaceVariant,
                  numberOfLines: 1,
                  flexShrink: 1,
                  minWidth: 0,
                  textOverflow: "ellipsis",
                }}
              >
                {props.item.subtitle}
              </Text>
            ) : null}
          </View>
          <View
            class="w-[28px] h-[28px] rounded-full items-center justify-center ml-[8px] shrink-0"
            style={{
              backgroundColor: props.isFocused()
                ? tonal().badgeFill
                : props.scheme().surfaceContainerHighest,
            }}
          >
            <VenireGlyph
              name={props.isCurrent() ? AppGlyphs.check : AppGlyphs.arrowForward}
              size={14}
              color={() =>
                props.isFocused()
                  ? tonal().badgeForeground
                  : props.scheme().onSurfaceVariant
              }
            />
          </View>
        </View>
      ) : (
        <View class="flex-col flex-1 justify-between">
          <View class="flex-row items-center justify-between">
            <VenireWorkspaceEmblem
              id={props.item.id}
              siteKey={props.item.siteKey}
              glyph={props.item.glyph}
              index={props.index}
              iconText={props.item.iconText}
              accentColor={accent}
              size={34}
              isActive={() => props.isCurrent() || props.isFocused()}
              isDark={props.isDark}
            />
            {badgeLabel() ? (
              <PillBadge
                label={badgeLabel()}
                fill={tonal().badgeFill}
                foreground={tonal().badgeForeground}
              />
            ) : null}
          </View>
          <View class="mt-[8px] min-w-0">
            <Text
              class="text-[14px] leading-[18px] font-extrabold truncate"
              style={{
                color: props.scheme().onSurface,
                numberOfLines: 1,
                flexShrink: 1,
                minWidth: 0,
                textOverflow: "ellipsis",
              }}
            >
              {displayName}
            </Text>
            {props.item.subtitle ? (
              <Text
                class="text-[12px] leading-[16px] mt-[2px] truncate"
                style={{
                  color: props.scheme().onSurfaceVariant,
                  numberOfLines: 1,
                  flexShrink: 1,
                  minWidth: 0,
                  textOverflow: "ellipsis",
                }}
              >
                {props.item.subtitle}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

export function VenireWorkspaceSwitcherStage(props: VenireWorkspaceSwitcherStageProps) {
  const material = SystemMaterial();
  const selectedCategory = signal<string | null>(null);
  const searchQuery = signal("");
  const focusedId = signal("");

  const expressive = useVenireExpressiveTheme();
  const scheme = (): VenireEnergyBubbleScheme =>
    getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  const menuTitle = props.menuTitle ?? "切换站点";
  const manageLabel = props.manageLabel ?? "管理 / 新建工作空间…";
  const currentBadgeLabel = props.currentBadgeLabel ?? "当前";
  const showManageAction = props.showManageAction ?? true;

  const currentFocus = () => focusedId() || props.activeWorkspaceId();
  const categories = () => extractCategories(props.workspaces, 3);
  const visible = () => filterWorkspaces(props.workspaces, selectedCategory(), searchQuery());
  const isLandscape = () => {
    const w = props.viewportWidth();
    const h = props.viewportHeight();
    const aspect = h > 0 ? w / h : 1;
    return w >= 720 && aspect >= 1.08;
  };
  const showSearchPill = () =>
    isLandscape() && props.workspaces.length > 6 && props.viewportWidth() >= 860;
  const showKeyboardHint = () => isLandscape() && props.viewportWidth() >= 1080;
  const showHeroBento = () =>
    selectedCategory() === null &&
    searchQuery().trim().length === 0 &&
    visible().length >= 2;

  const origIdx = (id: string) => Math.max(0, props.workspaces.findIndex((w) => w.id === id));

  const heroItem = () => {
    const list = visible();
    if (list.length === 0) return null;
    return list.find((w) => w.id === props.activeWorkspaceId()) ?? list[0];
  };

  const companionItems = () => {
    const hero = heroItem();
    if (!hero) return [];
    const others = visible().filter((w) => w.id !== hero.id);
    const ordered = [
      ...others.filter((w) => w.pinned),
      ...others.filter((w) => !w.pinned),
    ];
    return ordered.slice(0, Math.min(3, ordered.length));
  };

  const remainingGroups = () => {
    const hero = heroItem();
    const companions = companionItems();
    const featuredIds = new Set<string>();
    if (hero) featuredIds.add(hero.id);
    for (const c of companions) featuredIds.add(c.id);
    const remaining = visible().filter((w) => !featuredIds.has(w.id));
    const map = new Map<string, VenireSwitcherWorkspaceItem[]>();
    for (const ws of remaining) {
      const cat = categoryOf(ws);
      const list = map.get(cat);
      if (list) list.push(ws);
      else map.set(cat, [ws]);
    }
    return Array.from(map.entries());
  };

  const handleKeyDown = (e: { key: string }) => {
    if (e.key === "Escape") {
      if (searchQuery().trim().length > 0) {
        searchQuery.set("");
        return;
      }
      props.onDismiss();
      return;
    }
    const list = visible();
    if (list.length === 0) return;
    const idx = Math.max(0, list.findIndex((w) => w.id === currentFocus()));
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      focusedId.set(list[(idx + 1) % list.length].id);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      focusedId.set(list[(idx - 1 + list.length) % list.length].id);
    } else if (e.key === "Enter") {
      props.onSelectWorkspace(list[idx].id);
    }
  };

  const isFullscreenOpen = () => props.open() && props.mode() === "fullscreen";
  const isCompactOpen = () => props.open() && props.mode() === "compact";
  const isMobileSheetOpen = () => props.open() && props.mode() === "mobileSheet";

  return (
    <View
      class="absolute inset-0"
      style={{
        display: props.open() ? "flex" : "none",
        zIndex: 55,
      }}
    >
      {/* Mode: Local Mobile Bottom Sheet */}
      <VenireMobileWorkspaceSheet
        workspaces={props.workspaces}
        activeWorkspaceId={props.activeWorkspaceId}
        open={isMobileSheetOpen}
        viewportWidth={props.viewportWidth}
        viewportHeight={props.viewportHeight}
        isDark={props.isDark}
        themeMode={props.themeMode}
        menuTitle={menuTitle}
        manageLabel={manageLabel}
        currentBadgeLabel={currentBadgeLabel}
        showManageAction={showManageAction}
        onSelectWorkspace={props.onSelectWorkspace}
        onManageWorkspaces={props.onManageWorkspaces}
        onDismiss={props.onDismiss}
      />

      {/* Mode: Local Compact Anchored Popover (with expand-to-fullscreen toggle & scroll) */}
      <VenireWorkspaceSwitcherPopover
        workspaces={props.workspaces}
        activeWorkspaceId={props.activeWorkspaceId}
        focusedWorkspaceId={currentFocus}
        isDark={props.isDark}
        themeMode={props.themeMode}
        open={isCompactOpen}
        menuTitle={menuTitle}
        manageLabel={manageLabel}
        currentBadgeLabel={currentBadgeLabel}
        showManageAction={showManageAction}
        panelWidth={props.compactPanelWidth ?? 340}
        viewportWidth={props.viewportWidth()}
        viewportHeight={props.viewportHeight()}
        anchorLeft={props.anchorLeft ?? 16}
        anchorTop={props.anchorTop ?? 56}
        showScrim={true}
        onSelectWorkspace={props.onSelectWorkspace}
        onManageWorkspaces={props.onManageWorkspaces}
        onToggleFullscreen={() => props.onModeChange?.("fullscreen")}
        onDismiss={props.onDismiss}
      />

      {/* Mode: Global Fullscreen Expressive Stage */}
      {isFullscreenOpen() ? (
        <View
          testID="venire-ws-fullscreen-stage"
          focusable={true}
          onKeyDown={handleKeyDown}
          class="absolute inset-0 flex-col overflow-hidden"
          style={{
            backgroundColor: material.active("overlay") ? material.paint("overlay", scheme().surfaceContainerLowest) : hexWithAlpha(scheme().surfaceContainerLowest, 0.96),
          }}
        >
          {/* Top Bar */}
          <View
            class="flex-row items-center justify-between"
            style={{
              paddingLeft: isLandscape() ? 24 : 16,
              paddingRight: isLandscape() ? 24 : 14,
              paddingTop: isLandscape() ? 14 : 10,
              paddingBottom: isLandscape() ? 8 : 6,
            }}
          >
            <View class="flex-row items-center flex-1 min-w-0">
              <Text
                class={isLandscape() ? "text-[22px] leading-[28px] font-extrabold truncate" : "text-[17px] leading-[22px] font-extrabold truncate"}
                style={{ color: scheme().onSurface }}
              >
                {menuTitle}
              </Text>
              <View
                class="ml-[8px] px-[8px] py-[2.5px] rounded-full shrink-0"
                style={{ backgroundColor: scheme().secondaryContainer }}
              >
                <Text
                  class="text-[11px] leading-[14px] font-extrabold"
                  style={{ color: scheme().onSecondaryContainer }}
                >
                  {`${props.workspaces.length}`}
                </Text>
              </View>
              {showKeyboardHint() ? (
                <Text
                  class="ml-[12px] text-[11px] truncate"
                  style={{ color: hexWithAlpha(scheme().onSurfaceVariant, 0.78) }}
                >
                  ← → 切换 · Enter 进入 · Esc 关闭
                </Text>
              ) : null}
            </View>

            <View class="flex-row items-center gap-[8px] shrink-0">
              {showSearchPill() ? (
                <View
                  class="w-[208px] h-[34px] flex-row items-center px-[10px] rounded-full"
                  style={{
                    backgroundColor: scheme().surfaceContainerHigh,
                    borderWidth: 1,
                    borderColor: hexWithAlpha(scheme().outlineVariant, 0.42),
                  }}
                >
                  <VenireGlyph
                    name={AppGlyphs.search}
                    size={15}
                    color={() => scheme().onSurfaceVariant}
                  />
                  <Input
                    testID="venire-ws-switcher-filter"
                    returnKeyType="search"
                    style={{ flex: 1, minWidth: 0, marginLeft: 6, height: 32, fontSize: 12,
                      color: scheme().onSurface, placeholderColor: scheme().onSurfaceVariant,
                      backgroundColor: "transparent", borderWidth: 0 }}
                    placeholder="筛选站点…"
                    value={searchQuery()}
                    onChange={event => searchQuery.set(event.value)}
                  />
                  {searchQuery().length > 0 ? (
                    <View
                      role="button"
                      testID="venire-ws-switcher-clear"
                      accessibilityLabel="清除筛选"
                      onPress={() => searchQuery.set("")}
                      class="p-[3px] rounded-full"
                    >
                      <VenireGlyph
                        name={AppGlyphs.close}
                        size={13}
                        color={() => scheme().onSurfaceVariant}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Toggle to local compact popover */}
              <View
                role="button"
                testID="venire-ws-switcher-mode-toggle"
                accessibilityLabel="切换为局部浮层模式"
                onPress={() => props.onModeChange?.("compact")}
                class="w-[34px] h-[34px] rounded-full items-center justify-center"
                style={{ backgroundColor: scheme().m3eTonalBg }}
              >
                <VenireGlyph
                  name={AppGlyphs.compress}
                  size={17}
                  color={() => scheme().m3eTonalFg}
                />
              </View>

              {/* Close */}
              <View
                role="button"
                testID="venire-ws-switcher-close"
                accessibilityLabel="关闭"
                onPress={props.onDismiss}
                class="w-[34px] h-[34px] rounded-full items-center justify-center"
                style={{ backgroundColor: scheme().m3eTonalBg }}
              >
                <VenireGlyph
                  name={AppGlyphs.close}
                  size={17}
                  color={() => scheme().m3eTonalFg}
                />
              </View>
            </View>
          </View>

          {/* Scrollable Stage Body (flex-1 min-h-0 guarantees wheel scrolling) */}
          <Scroll class="flex-1 min-h-0">
            {visible().length === 0 ? (
              <View class="flex-1 items-center justify-center py-[80px]">
                <View
                  class="w-[52px] h-[52px] rounded-[18px] items-center justify-center"
                  style={{ backgroundColor: scheme().surfaceContainerHigh }}
                >
                  <VenireGlyph
                    name={AppGlyphs.searchOff}
                    size={22}
                    color={() => scheme().onSurfaceVariant}
                  />
                </View>
                <Text
                  class="text-[16px] font-bold mt-[10px]"
                  style={{ color: scheme().onSurface }}
                >
                  没有匹配的站点
                </Text>
                <View
                  role="button"
                  onPress={() => {
                    selectedCategory.set(null);
                    searchQuery.set("");
                  }}
                  class="flex-row items-center gap-[5px] mt-[10px] px-[14px] py-[6px] rounded-full"
                  style={{ backgroundColor: scheme().m3eTonalBg }}
                >
                  <VenireGlyph
                    name={AppGlyphs.reset}
                    size={14}
                    color={() => scheme().m3eTonalFg}
                  />
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: scheme().m3eTonalFg }}
                  >
                    重置筛选
                  </Text>
                </View>
              </View>
            ) : isLandscape() ? (
              <View
                class="items-center"
                style={{
                  paddingLeft: props.viewportWidth() >= 1040 ? 24 : 18,
                  paddingRight: props.viewportWidth() >= 1040 ? 24 : 18,
                  paddingTop: 4,
                  paddingBottom: 20,
                }}
              >
                <View class="w-full" style={{ maxWidth: 1220 }}>
                  {showHeroBento() && heroItem() ? (
                    <View class="flex-col">
                      {/* Asymmetric 4:8 Hero Bento Row */}
                      <View class="flex-row gap-[10px]">
                        <View class="flex-col" style={{ flexGrow: 4, flexBasis: 0 }}>
                          <HeroWorkspaceCard
                            item={heroItem()!}
                            index={origIdx(heroItem()!.id)}
                            isCurrent={() => props.activeWorkspaceId() === heroItem()!.id}
                            isFocused={() => currentFocus() === heroItem()!.id}
                            currentBadgeLabel={currentBadgeLabel}
                            isDark={props.isDark}
                            scheme={scheme}
                            onPress={() => props.onSelectWorkspace(heroItem()!.id)}
                          />
                        </View>
                        <View class="flex-col gap-[8px]" style={{ flexGrow: 8, flexBasis: 0 }}>
                          {companionItems().length === 1 ? (
                            <FeaturedCompanionCard
                              item={companionItems()[0]}
                              index={origIdx(companionItems()[0].id)}
                              prominent={true}
                              isCurrent={() => props.activeWorkspaceId() === companionItems()[0].id}
                              isFocused={() => currentFocus() === companionItems()[0].id}
                              currentBadgeLabel={currentBadgeLabel}
                              isDark={props.isDark}
                              scheme={scheme}
                              onPress={() => props.onSelectWorkspace(companionItems()[0].id)}
                            />
                          ) : companionItems().length === 2 ? (
                            <View class="flex-col gap-[8px] flex-1">
                              {companionItems().map((ws) => (
                                <FeaturedCompanionCard
                                  item={ws}
                                  index={origIdx(ws.id)}
                                  prominent={true}
                                  isCurrent={() => props.activeWorkspaceId() === ws.id}
                                  isFocused={() => currentFocus() === ws.id}
                                  currentBadgeLabel={currentBadgeLabel}
                                  isDark={props.isDark}
                                  scheme={scheme}
                                  onPress={() => props.onSelectWorkspace(ws.id)}
                                />
                              ))}
                            </View>
                          ) : (
                            <View class="flex-col gap-[8px] flex-1">
                              <FeaturedCompanionCard
                                item={companionItems()[0]}
                                index={origIdx(companionItems()[0].id)}
                                prominent={true}
                                isCurrent={() => props.activeWorkspaceId() === companionItems()[0].id}
                                isFocused={() => currentFocus() === companionItems()[0].id}
                                currentBadgeLabel={currentBadgeLabel}
                                isDark={props.isDark}
                                scheme={scheme}
                                onPress={() => props.onSelectWorkspace(companionItems()[0].id)}
                              />
                              <View class="flex-row gap-[8px] flex-1">
                                {companionItems().slice(1).map((ws) => (
                                  <FeaturedCompanionCard
                                    item={ws}
                                    index={origIdx(ws.id)}
                                    prominent={false}
                                    isCurrent={() => props.activeWorkspaceId() === ws.id}
                                    isFocused={() => currentFocus() === ws.id}
                                    currentBadgeLabel={currentBadgeLabel}
                                    isDark={props.isDark}
                                    scheme={scheme}
                                    onPress={() => props.onSelectWorkspace(ws.id)}
                                  />
                                ))}
                              </View>
                            </View>
                          )}
                        </View>
                      </View>

                      {/* Grouped Remaining Bento Sections */}
                      {remainingGroups().map(([catLabel, items], sIdx) => (
                        <View class={sIdx === 0 ? "mt-[16px]" : "mt-[14px]"}>
                          <View class="flex-row items-center gap-[7px] mb-[8px]">
                            <View
                              class="w-[22px] h-[22px] rounded-[7px] items-center justify-center"
                              style={{ backgroundColor: scheme().surfaceContainerHigh }}
                            >
                              <VenireGlyph
                                name={glyphForWorkspaceCategory(catLabel)}
                                size={12.5}
                                color={() => scheme().primary}
                              />
                            </View>
                            <Text
                              class="text-[13px] font-extrabold"
                              style={{ color: scheme().onSurface }}
                            >
                              {catLabel}
                            </Text>
                            <View
                              class="px-[7px] py-[1.5px] rounded-full"
                              style={{ backgroundColor: scheme().surfaceContainerHigh }}
                            >
                              <Text
                                class="text-[10.5px] font-bold"
                                style={{ color: scheme().onSurfaceVariant }}
                              >
                                {`${items.length}`}
                              </Text>
                            </View>
                          </View>
                          <BentoGridRows
                            items={items}
                            columns={bentoColumnsForWidth(props.viewportWidth())}
                            allWorkspaces={props.workspaces}
                            activeWorkspaceId={props.activeWorkspaceId}
                            focusedWorkspaceId={currentFocus}
                            currentBadgeLabel={currentBadgeLabel}
                            isDark={props.isDark}
                            scheme={scheme}
                            onSelect={props.onSelectWorkspace}
                          />
                        </View>
                      ))}
                    </View>
                  ) : (
                    <BentoGridRows
                      items={visible()}
                      columns={bentoColumnsForWidth(props.viewportWidth())}
                      allWorkspaces={props.workspaces}
                      activeWorkspaceId={props.activeWorkspaceId}
                      focusedWorkspaceId={currentFocus}
                      currentBadgeLabel={currentBadgeLabel}
                      isDark={props.isDark}
                      scheme={scheme}
                      onSelect={props.onSelectWorkspace}
                    />
                  )}
                </View>
              </View>
            ) : (
              /* Portrait Fullscreen Connected Deck */
              <View class="flex-col gap-[2px] px-[12px] pt-[4px] pb-[16px]">
                {visible().map((ws, idx) => (
                  <GroupedWorkspaceRow
                    item={ws}
                    index={idx}
                    totalCount={visible().length}
                    isCurrent={() => props.activeWorkspaceId() === ws.id}
                    isFocused={() => currentFocus() === ws.id}
                    currentBadgeLabel={currentBadgeLabel}
                    compact={false}
                    isDark={props.isDark}
                    scheme={scheme}
                    onPress={() => props.onSelectWorkspace(ws.id)}
                  />
                ))}
              </View>
            )}
          </Scroll>

          {/* Bottom Floating Command Dock */}
          <View
            class="items-center"
            style={{
              paddingLeft: 14,
              paddingRight: 14,
              paddingTop: 6,
              paddingBottom: isLandscape() ? 14 : 12,
            }}
          >
            <View
              class="flex-row items-center px-[6px] py-[5px] rounded-full max-w-[960px]"
              style={{
                backgroundColor: scheme().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: hexWithAlpha(scheme().outlineVariant, 0.45),
              }}
            >
              {categories().length > 0 ? (
                <Scroll horizontal style={{ flexShrink: 1 }}>
                  <View class="flex-row items-center gap-[3px]">
                    <View
                      role="button"
                      onPress={() => selectedCategory.set(null)}
                      class="flex-row items-center gap-[5px] h-[32px] px-[12px] rounded-full"
                      style={{
                        backgroundColor:
                          selectedCategory() === null
                            ? scheme().secondaryContainer
                            : hexWithAlpha(scheme().surfaceContainerHighest, 0.45),
                      }}
                    >
                      <VenireGlyph
                        name={AppGlyphs.apps}
                        size={14}
                        color={() =>
                          selectedCategory() === null
                            ? scheme().onSecondaryContainer
                            : scheme().onSurfaceVariant
                        }
                      />
                      <Text
                        class="text-[12px]"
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
                        class="text-[11px] font-bold"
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
                          class="flex-row items-center gap-[5px] h-[32px] px-[11px] rounded-full"
                          style={{
                            backgroundColor: sel()
                              ? scheme().secondaryContainer
                              : hexWithAlpha(scheme().surfaceContainerHighest, 0.45),
                          }}
                        >
                          <VenireGlyph
                            name={glyphForWorkspaceCategory(cat.label)}
                            size={14}
                            color={() =>
                              sel()
                                ? scheme().onSecondaryContainer
                                : scheme().onSurfaceVariant
                            }
                          />
                          <Text
                            class="text-[12px]"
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
                            class="text-[11px] font-bold"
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
              ) : (
                <View class="flex-row items-center gap-[6px] px-[10px]">
                  <VenireGlyph
                    name={AppGlyphs.layers}
                    size={14}
                    color={() => scheme().primary}
                  />
                  <Text
                    class="text-[12px] font-semibold"
                    style={{ color: scheme().onSurfaceVariant }}
                  >
                    {`${props.workspaces.length} 个工作空间`}
                  </Text>
                </View>
              )}

              {showManageAction && props.onManageWorkspaces ? (
                <View class="flex-row items-center shrink-0">
                  <View
                    class="w-[1px] h-[18px] mx-[6px]"
                    style={{ backgroundColor: hexWithAlpha(scheme().outlineVariant, 0.55) }}
                  />
                  <View
                    role="button"
                    accessibilityLabel={manageLabel}
                    onPress={() => props.onManageWorkspaces?.()}
                    class="flex-row items-center gap-[5px] h-[32px] px-[12px] rounded-full"
                    style={{ backgroundColor: scheme().m3eTonalBg }}
                  >
                    <VenireGlyph
                      name={AppGlyphs.sliders}
                      size={14}
                      color={() => scheme().m3eTonalFg}
                    />
                    <Text
                      class="text-[12px] font-bold truncate"
                      style={{ color: scheme().m3eTonalFg }}
                    >
                      {manageLabel}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

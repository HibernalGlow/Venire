/**
 * Independent Lane D Wave 2 adapters for search board widgets:
 * - `PtiloActiveFilterChipsBar` (`ptilo_search_board_widgets.dart:183-246`)
 * - `PtiloSearchBarWidgetCardAdapter` (`ptilo_search_board_widgets.dart:84-180`)
 * - `PtiloSearchPresetChip` (`_ExpressivePresetChip`, `ptilo_search_board_widgets.dart:445-644`)
 * - `PtiloSearchPresetCardAdapter` (`PtiloSearchPresetWidgetCard`, `ptilo_search_board_widgets.dart:239-443`)
 * - `PtiloSearchFavoriteTagsCardAdapter` (`PtiloSearchFavoriteTagsWidgetCard`, `ptilo_search_board_widgets.dart:890-979`)
 *
 * Reuses generated `.gen.tsx` components directly without editing them:
 * - `PtiloSearchHeaderTogglePill.gen`
 * - `PtiloSearchCategoryGroupedWrap.gen` (`PtiloSearchCategoryGroupHeader.gen`)
 * - `PtiloSearchTimelineView.gen` (`_TimelineBucketSection.gen`)
 */

import { Canvas, Overlay, signal, Text, View, type ViewRef } from "nsh";
import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import { PtiloSearchBar, type PtiloSearchBarProps } from "./PtiloSearchBar";
import { PtiloSearchCategoryGroupedWrap } from "./PtiloSearchCategoryGroupedWrap.gen";
import { PtiloSearchModeTabs } from "./PtiloSearchControlsAdapters";
import { PtiloSearchHeaderTogglePill } from "./PtiloSearchHeaderTogglePill.gen";
import {
  ptiloGroupSearchItemsByCategory,
  ptiloGroupSearchItemsByTimeline,
  ptiloHasCategorizedSearchGroups,
} from "./PtiloSearchHistoryAdapters";
import type { PtiloSearchModeIndex } from "./PtiloSearchSmartRouter";
import { PtiloSearchTimelineView } from "./PtiloSearchTimelineView.gen";
import { drawSearchGlyph } from "./search_tokens";

export interface PtiloActiveFilterChipItem {
  readonly dimKey: string;
  readonly label: string;
}

export interface PtiloActiveFilterChipsBarProps {
  readonly testID?: string;
  readonly items: () => readonly PtiloActiveFilterChipItem[];
  readonly scheme: () => VenireDetailScheme;
  readonly onOpenFilter: () => void;
  readonly onClearDimension: (dimKey: string) => void;
  readonly inlineRow?: boolean;
}

/** 1:1 port of `PtiloActiveFilterChipsBar` (`ptilo_search_board_widgets.dart:183-246`). */
export function PtiloActiveFilterChipsBar(props: PtiloActiveFilterChipsBarProps) {
  return (
    <If when={props.items().length > 0}>
      <View
        testID={props.testID ?? "ptilo_active_filter_chips_bar"}
        style={{
          flexDirection: "row",
          flexWrap: props.inlineRow ? "nowrap" : "wrap",
          alignItems: "center",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Each of={props.items()} key={(it) => it.dimKey}>
          {(item) => (
            <View
              testID={`ptilo_active_filter_chip_${item().dimKey}`}
              style={{
                minHeight: props.inlineRow ? 32 : 30,
                paddingLeft: 10,
                paddingRight: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: props.scheme().tertiaryContainer,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <View
                role="button"
                testID={`ptilo_active_filter_open_${item().dimKey}`}
                accessibilityLabel={item().label}
                onPress={props.onOpenFilter}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  cursor: "pointer",
                }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "tune",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      14,
                      props.scheme().onTertiaryContainer,
                    );
                  }}
                />
                <Text
                  style={{
                    fontFamily: "PingFang SC",
                    fontSize: 12,
                    lineHeight: 16,
                    fontWeight: "600",
                    color: props.scheme().onTertiaryContainer,
                  }}
                >
                  {item().label}
                </Text>
              </View>
              <View
                role="button"
                testID={`ptilo_active_filter_clear_${item().dimKey}`}
                accessibilityLabel={`清除筛选 ${item().label}`}
                onPress={() => props.onClearDimension(item().dimKey)}
                style={{ alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "close",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      14,
                      props.scheme().onTertiaryContainer,
                    );
                  }}
                />
              </View>
            </View>
          )}
        </Each>
      </View>
    </If>
  );
}

export interface PtiloSearchBarWidgetCardAdapterProps {
  readonly testID?: string;
  readonly scheme: () => VenireDetailScheme;
  readonly isCompact?: () => boolean;
  readonly searchBarProps: PtiloSearchBarProps;
  readonly searchMode: () => PtiloSearchModeIndex;
  readonly onSearchModeChange: (mode: PtiloSearchModeIndex) => void;
  readonly activeFilterChips: () => readonly PtiloActiveFilterChipItem[];
  readonly onOpenFilter: () => void;
  readonly onClearFilterDimension: (dimKey: string) => void;
}

/** 1:1 port of `PtiloSearchBarWidgetCard` (`ptilo_search_board_widgets.dart:84-180`). */
export function PtiloSearchBarWidgetCardAdapter(
  props: PtiloSearchBarWidgetCardAdapterProps,
) {
  const compact = () => (props.isCompact ? props.isCompact() : false);
  const showFilters = () =>
    props.searchMode() === 0 && props.activeFilterChips().length > 0;

  return (
    <View
      testID={props.testID ?? "search_widget_search_bar"}
      style={{
        padding: 14,
        borderRadius: 24,
        backgroundColor: props.scheme().primaryContainer,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "column" }}>
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "700",
            color: props.scheme().onPrimaryContainer,
          }}
        >
          {"搜索与筛选"}
        </Text>
        <If when={!compact()}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 11,
              lineHeight: 16,
              color: detailHexAlpha(props.scheme().onPrimaryContainer, 0.78),
            }}
          >
            {"关键词、分类与筛选条件"}
          </Text>
        </If>
      </View>

      <PtiloSearchBar {...props.searchBarProps} />

      <PtiloSearchModeTabs
        selectedMode={props.searchMode}
        onSelectMode={props.onSearchModeChange}
        scheme={props.scheme}
        compact={compact()}
      />

      <If when={showFilters()}>
        <PtiloActiveFilterChipsBar
          items={props.activeFilterChips}
          scheme={props.scheme}
          onOpenFilter={props.onOpenFilter}
          onClearDimension={props.onClearFilterDimension}
        />
      </If>
    </View>
  );
}

function BoardGlyph(props: {
  readonly kind: "check" | "more" | "heart" | "bookmark";
  readonly size: number;
  readonly color: () => string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        cx.strokeStyle = cx.fillStyle = props.color();
        cx.lineWidth = 2 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        if (props.kind === "check") {
          cx.beginPath();
          cx.moveTo(5 * u, 12.5 * u);
          cx.lineTo(10 * u, 17.5 * u);
          cx.lineTo(19 * u, 7 * u);
          cx.stroke();
        } else if (props.kind === "more") {
          for (const y of [6, 12, 18]) {
            cx.beginPath();
            cx.arc(12 * u, y * u, 1.8 * u, 0, Math.PI * 2);
            cx.fill();
          }
        } else if (props.kind === "heart") {
          cx.beginPath();
          cx.moveTo(12 * u, 19.5 * u);
          cx.lineTo(4.8 * u, 12.5 * u);
          cx.arc(8 * u, 9.2 * u, 4 * u, Math.PI * 0.75, Math.PI * 1.95);
          cx.arc(16 * u, 9.2 * u, 4 * u, Math.PI * 1.05, Math.PI * 0.25);
          cx.closePath();
          cx.fill();
        } else {
          cx.beginPath();
          cx.moveTo(6 * u, 4 * u);
          cx.lineTo(18 * u, 4 * u);
          cx.lineTo(18 * u, 20 * u);
          cx.lineTo(12 * u, 15.5 * u);
          cx.lineTo(6 * u, 20 * u);
          cx.closePath();
          cx.fill();
        }
      }}
    />
  );
}

export interface PtiloSearchPresetItem {
  readonly id: string;
  readonly name: string;
  readonly query: string;
  readonly providerIds: readonly string[];
  readonly unreadNewCount: number;
  readonly collectedCount?: number | null;
  readonly autoCheckEnabled: boolean;
  readonly effectiveTimelineAt: number;
  readonly categories?: readonly string[];
}

export interface PtiloSearchPresetChipProps {
  readonly presetId: string;
  readonly preset: () => PtiloSearchPresetItem;
  readonly displayName?: () => string;
  readonly isActive: () => boolean;
  readonly canOverwrite: () => boolean;
  readonly siteBadge?: () => string | null;
  readonly timeLabel?: string;
  readonly scheme: () => VenireDetailScheme;
  readonly onApply: () => void;
  readonly onOverwrite: () => void;
  readonly onEdit: () => void;
  readonly onToggleAutoCheck: () => void;
  readonly onDelete: () => void;
  readonly onInspectTag?: () => void;
}

/** 1:1 port of `_ExpressivePresetChip` (`ptilo_search_board_widgets.dart:445-644`). */
export function PtiloSearchPresetChip(props: PtiloSearchPresetChipProps) {
  const menuOpen = signal(false);
  const moreRef = signal<ViewRef | null>(null);
  const hasUpdate = () => props.preset().unreadNewCount > 0;
  const labelText = () =>
    props.displayName ? props.displayName() : props.preset().name;
  const badge = () => (props.siteBadge ? props.siteBadge() : null);

  const bg = () => {
    const s = props.scheme();
    if (props.isActive()) return s.primaryContainer;
    if (hasUpdate()) return detailHexAlpha(s.tertiaryContainer, 0.72);
    return s.surfaceContainerHigh;
  };
  const fg = () => {
    const s = props.scheme();
    if (props.isActive()) return s.onPrimaryContainer;
    if (hasUpdate()) return s.onTertiaryContainer;
    return s.onSurface;
  };

  return (
    <View
      testID={`search_preset_chip_${props.presetId}`}
      style={{
        height: 34,
        borderRadius: props.isActive() ? 18 : 12,
        backgroundColor: bg(),
        borderWidth: props.isActive() ? 1 : 0,
        borderColor: detailHexAlpha(props.scheme().primary, 0.55),
        paddingLeft: 10,
        paddingRight: 4,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View
        role="button"
        testID={`search_preset_apply_${props.presetId}`}
        accessibilityLabel={labelText()}
        onPress={props.onApply}
        style={{
          flexDirection: "row",
          alignItems: "center",
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
      >
        <If when={props.isActive()}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <BoardGlyph kind="check" size={14} color={fg} />
            <View style={{ width: 4 }} />
          </View>
        </If>
        <Text
          style={{
            maxWidth: 188,
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontFamily: "PingFang SC",
            fontSize: 12,
            lineHeight: 16,
            fontWeight: props.isActive() ? "700" : "500",
            color: fg(),
          }}
        >
          {labelText()}
        </Text>
        <If when={Boolean(badge())}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 5 }} />
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 16,
                color: detailHexAlpha(fg(), 0.64),
              }}
            >
              {badge() ?? ""}
            </Text>
          </View>
        </If>
        <If when={Boolean(props.timeLabel)}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 5 }} />
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 16,
                color: detailHexAlpha(fg(), 0.68),
              }}
            >
              {props.timeLabel ?? ""}
            </Text>
          </View>
        </If>
        <If when={props.preset().collectedCount != null}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 5 }} />
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 16,
                color: detailHexAlpha(fg(), 0.76),
              }}
            >
              {`${props.preset().collectedCount ?? 0}篇`}
            </Text>
          </View>
        </If>
        <If when={hasUpdate()}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 5 }} />
            <View
              testID={`search_preset_unread_${props.presetId}`}
              style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 999,
                backgroundColor: props.scheme().primary,
              }}
            >
              <Text
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 11,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: props.scheme().onPrimary,
                }}
              >
                {`+${props.preset().unreadNewCount}`}
              </Text>
            </View>
          </View>
        </If>
      </View>

      <View
        ref={(el) => moreRef.set(el)}
        role="button"
        testID={`search_preset_more_${props.presetId}`}
        accessibilityLabel="预设操作"
        onPress={() => menuOpen.set(!menuOpen())}
        style={{ padding: 5, cursor: "pointer" }}
      >
        <BoardGlyph kind="more" size={15} color={() => detailHexAlpha(fg(), 0.72)} />
      </View>

      <If when={menuOpen()}>
        <Overlay
          anchor={moreRef()}
          placement="bottom"
          align="end"
          offset={4}
          onPressOutside={() => menuOpen.set(false)}
          onCancel={() => menuOpen.set(false)}
        >
          <View
            testID={`search_preset_menu_${props.presetId}`}
            style={{
              width: 204,
              borderRadius: 16,
              paddingVertical: 4,
              backgroundColor: props.scheme().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.5),
            }}
          >
            <View
              role="button"
              testID={`search_preset_edit_${props.presetId}`}
              onPress={() => {
                menuOpen.set(false);
                props.onEdit();
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: props.scheme().onSurface }}>
                {"编辑预设"}
              </Text>
            </View>
            <If when={props.canOverwrite()}>
              <View
                role="button"
                testID={`search_preset_overwrite_${props.presetId}`}
                onPress={() => {
                  menuOpen.set(false);
                  props.onOverwrite();
                }}
                style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
              >
                <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: props.scheme().onSurface }}>
                  {"用当前搜索条件更新"}
                </Text>
              </View>
            </If>
            <View
              role="button"
              testID={`search_preset_inspect_${props.presetId}`}
              onPress={() => {
                menuOpen.set(false);
                props.onInspectTag?.();
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: props.scheme().onSurface }}>
                {"查看标签词典释义"}
              </Text>
            </View>
            <View
              role="button"
              testID={`search_preset_autocheck_${props.presetId}`}
              onPress={() => {
                menuOpen.set(false);
                props.onToggleAutoCheck();
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: props.scheme().onSurface }}>
                {props.preset().autoCheckEnabled ? "暂停自动监测" : "开启自动监测"}
              </Text>
            </View>
            <View
              style={{
                height: 1,
                marginVertical: 2,
                backgroundColor: detailHexAlpha(props.scheme().outlineVariant, 0.35),
              }}
            />
            <View
              role="button"
              testID={`search_preset_delete_${props.presetId}`}
              onPress={() => {
                menuOpen.set(false);
                props.onDelete();
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, fontWeight: "600", color: "#FF443B" }}>
                {"删除预设"}
              </Text>
            </View>
          </View>
        </Overlay>
      </If>
    </View>
  );
}

export interface PtiloSearchPresetCardAdapterProps {
  readonly testID?: string;
  readonly presets: () => readonly PtiloSearchPresetItem[];
  readonly activePresetId: () => string | null;
  readonly initialSiteId?: string;
  readonly siteLabelOf?: (siteId: string) => string;
  readonly isCompact?: () => boolean;
  readonly canOverwrite: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly now?: () => Date | undefined;
  readonly onApplyPreset: (preset: PtiloSearchPresetItem, siteId: string) => void;
  readonly onOverwritePreset: (preset: PtiloSearchPresetItem) => void;
  readonly onEditPreset: (preset: PtiloSearchPresetItem) => void;
  readonly onToggleAutoCheck: (presetId: string) => void;
  readonly onDeletePreset: (presetId: string) => void;
  readonly onInspectTag?: (term: string) => void;
}

const COMBINED_SITE = "__all__";

/**
 * 1:1 port of `PtiloSearchPresetWidgetCard` (`ptilo_search_board_widgets.dart:239-443`).
 * Composes site isolation picker + generated `PtiloSearchHeaderTogglePill`,
 * `PtiloSearchCategoryGroupedWrap`, and `PtiloSearchTimelineView`.
 */
export function PtiloSearchPresetCardAdapter(
  props: PtiloSearchPresetCardAdapterProps,
) {
  const selectedSite = signal(props.initialSiteId ?? "pixiv");
  const siteMenuOpen = signal(false);
  const siteTriggerRef = signal<ViewRef | null>(null);
  const groupByCategory = signal(true);
  const timelineMode = signal(false);

  const labelOfSite = (id: string) => {
    if (id === COMBINED_SITE) return "全部站点";
    if (props.siteLabelOf) return props.siteLabelOf(id);
    if (id === "pixiv") return "Pixiv";
    return id;
  };

  const availableSites = () => {
    const set = new Set<string>(["pixiv"]);
    for (const p of props.presets()) {
      for (const s of p.providerIds) set.add(s);
    }
    return [COMBINED_SITE, ...Array.from(set)];
  };

  const visiblePresets = () => {
    const site = selectedSite();
    if (site === COMBINED_SITE) return props.presets();
    return props.presets().filter((p) => p.providerIds.includes(site));
  };

  const updatesCount = () =>
    visiblePresets().filter((p) => p.unreadNewCount > 0).length;
  const isCompact = () => (props.isCompact ? props.isCompact() : false);
  const showSiteBadge = () => selectedSite() === COMBINED_SITE;

  const groups = () =>
    !timelineMode() && groupByCategory()
      ? ptiloGroupSearchItemsByCategory(visiblePresets(), (p) => p.categories ?? [])
      : [];

  const renderGrouped = () =>
    !timelineMode() &&
    groupByCategory() &&
    ptiloHasCategorizedSearchGroups(groups());

  const timelineBuckets = () =>
    timelineMode()
      ? ptiloGroupSearchItemsByTimeline(
          visiblePresets(),
          (p) => p.effectiveTimelineAt,
          props.now?.(),
        )
      : [];

  const renderPreset = (preset: PtiloSearchPresetItem, timeLabel?: string) => {
    const live = () =>
      props.presets().find((item) => item.id === preset.id) ?? preset;
    return (
      <PtiloSearchPresetChip
        presetId={preset.id}
        preset={live}
        isActive={() => props.activePresetId() === preset.id}
        canOverwrite={props.canOverwrite}
        siteBadge={() =>
          showSiteBadge() || live().providerIds.length > 1
            ? live().providerIds.map(labelOfSite).join(" · ")
            : null
        }
        timeLabel={timeLabel}
        scheme={props.scheme}
        onApply={() => props.onApplyPreset(live(), selectedSite())}
        onOverwrite={() => props.onOverwritePreset(live())}
        onEdit={() => props.onEditPreset(live())}
        onToggleAutoCheck={() => props.onToggleAutoCheck(preset.id)}
        onDelete={() => props.onDeletePreset(preset.id)}
        onInspectTag={() =>
          props.onInspectTag?.(live().query.trim() || live().name)
        }
      />
    );
  };

  return (
    <View
      testID={props.testID ?? "search_widget_search_preset_bar"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: props.scheme().secondaryContainer,
        rowGap: 8,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <BoardGlyph
            kind="bookmark"
            size={18}
            color={() => props.scheme().onSecondaryContainer}
          />
          <View>
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 14,
                lineHeight: 20,
                fontWeight: "700",
                color: props.scheme().onSecondaryContainer,
              }}
            >
              {"搜索预设"}
            </Text>
            <If when={!isCompact() && visiblePresets().length > 0}>
              <Text
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 11,
                  lineHeight: 16,
                  color: detailHexAlpha(props.scheme().onSecondaryContainer, 0.78),
                }}
              >
                {`共 ${visiblePresets().length} 个预设 · ${updatesCount()} 个更新`}
              </Text>
            </If>
          </View>
        </View>
        <If when={updatesCount() > 0 || visiblePresets().length > 0}>
          <View
            testID="search_preset_badge"
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: detailHexAlpha(props.scheme().onSecondaryContainer, 0.14),
            }}
          >
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 11,
                lineHeight: 14,
                fontWeight: "700",
                color: props.scheme().onSecondaryContainer,
              }}
            >
              {updatesCount() > 0
                ? `${updatesCount()} 更新`
                : `${visiblePresets().length} 个`}
            </Text>
          </View>
        </If>
      </View>

      {/* Site scope picker + Category / Timeline toggles */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 4 }}>
        <View
          ref={(el) => siteTriggerRef.set(el)}
          role="button"
          testID="search_preset_site_scope_toggle"
          onPress={() => siteMenuOpen.set(!siteMenuOpen())}
          style={{
            paddingHorizontal: 9,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: props.scheme().surfaceContainerHigh,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
            cursor: "pointer",
          }}
        >
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 11,
              lineHeight: 16,
              fontWeight: "600",
              color: props.scheme().onSurface,
            }}
          >
            {labelOfSite(selectedSite())}
          </Text>
          <Canvas
            style={{ width: 12, height: 12 }}
            draw={(cx, sz) => {
              drawSearchGlyph(
                cx,
                "chevronDown",
                sz.width * 0.5,
                sz.height * 0.5,
                12,
                props.scheme().onSurfaceVariant,
              );
            }}
          />
        </View>

        <If when={siteMenuOpen()}>
          <Overlay
            anchor={siteTriggerRef()}
            placement="bottom"
            align="start"
            offset={4}
            onPressOutside={() => siteMenuOpen.set(false)}
            onCancel={() => siteMenuOpen.set(false)}
          >
            <View
              testID="search_preset_site_scope_menu"
              style={{
                width: 168,
                borderRadius: 14,
                paddingVertical: 4,
                backgroundColor: props.scheme().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.5),
              }}
            >
              <Each of={availableSites()} key={(s) => s}>
                {(siteId) => (
                  <View
                    role="button"
                    testID={`search_preset_site_opt_${siteId()}`}
                    onPress={() => {
                      siteMenuOpen.set(false);
                      selectedSite.set(siteId());
                    }}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, cursor: "pointer" }}
                  >
                    <Text
                      style={{
                        fontFamily: "PingFang SC",
                        fontSize: 13,
                        fontWeight: selectedSite() === siteId() ? "700" : "500",
                        color: props.scheme().onSurface,
                      }}
                    >
                      {labelOfSite(siteId())}
                    </Text>
                  </View>
                )}
              </Each>
            </View>
          </Overlay>
        </If>

        <PtiloSearchHeaderTogglePill
          testID="search_preset_category_toggle"
          scheme={props.scheme}
          icon="category_outlined"
          label={() => (groupByCategory() && !timelineMode() ? "分类中" : "按分类")}
          active={() => groupByCategory() && !timelineMode()}
          onTap={() => {
            if (timelineMode()) {
              timelineMode.set(false);
              groupByCategory.set(true);
            } else {
              groupByCategory.set(!groupByCategory());
            }
          }}
        />
        <PtiloSearchHeaderTogglePill
          testID="search_preset_timeline_toggle"
          scheme={props.scheme}
          icon="timeline_rounded"
          label={() => "时间线"}
          active={timelineMode}
          onTap={() => timelineMode.set(!timelineMode())}
        />
      </View>

      <If when={visiblePresets().length === 0}>
        <View testID="search_preset_empty_state" style={{ paddingVertical: 8 }}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 12,
              lineHeight: 18,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {!showSiteBadge() && props.presets().length > 0
              ? "当前站点暂无搜索预设，可切换到全部站点查看。"
              : "暂无搜索预设。在上方输入关键词后点击「存为预设」即可保存条件并追踪更新。"}
          </Text>
        </View>
      </If>

      <If when={visiblePresets().length > 0 && timelineMode()}>
        <PtiloSearchTimelineView
          testID="search_preset_timeline_body"
          buckets={timelineBuckets}
          scheme={props.scheme}
          timestampOf={(p) => p.effectiveTimelineAt}
          itemKey={(p) => p.id}
          itemBuilder={(p, timeLabel) => renderPreset(p, timeLabel)}
          now={props.now}
        />
      </If>

      <If when={visiblePresets().length > 0 && !timelineMode() && renderGrouped()}>
        <PtiloSearchCategoryGroupedWrap
          testID="search_preset_grouped_body"
          groups={groups}
          scheme={props.scheme}
          itemKey={(p) => p.id}
          itemBuilder={(p) => renderPreset(p)}
        />
      </If>

      <If when={visiblePresets().length > 0 && !timelineMode() && !renderGrouped()}>
        <View
          testID="search_preset_flat_body"
          style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}
        >
          <Each of={visiblePresets()} key={(p) => p.id}>
            {(p) => renderPreset(p())}
          </Each>
        </View>
      </If>
    </View>
  );
}

export interface PtiloSearchFavoriteTagsCardAdapterProps {
  readonly testID?: string;
  readonly tags: () => readonly string[];
  readonly categoriesOf?: (tag: string) => readonly string[];
  readonly displayTermOf?: (tag: string) => string;
  readonly initialGroupByCategory?: boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onSearchTag: (tag: string) => void;
}

/**
 * 1:1 port of `PtiloSearchFavoriteTagsWidgetCard` (`ptilo_search_board_widgets.dart:890-979`).
 * Reuses generated `PtiloSearchHeaderTogglePill` and `PtiloSearchCategoryGroupedWrap`.
 */
export function PtiloSearchFavoriteTagsCardAdapter(
  props: PtiloSearchFavoriteTagsCardAdapterProps,
) {
  const groupByCategory = signal(props.initialGroupByCategory ?? true);

  const groups = () =>
    groupByCategory()
      ? ptiloGroupSearchItemsByCategory(props.tags(), (tag) =>
          props.categoriesOf ? props.categoriesOf(tag) : [],
        )
      : [];

  const renderGrouped = () =>
    groupByCategory() && ptiloHasCategorizedSearchGroups(groups());

  const renderTagPill = (tag: string) => (
    <View
      role="button"
      testID={`search_favorite_tag_pill_${tag}`}
      accessibilityLabel={props.displayTermOf ? props.displayTermOf(tag) : tag}
      onPress={() => props.onSearchTag(tag)}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: detailHexAlpha(props.scheme().tertiaryContainer, 0.78),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
    >
      <Canvas
        style={{ width: 13, height: 13 }}
        draw={(cx, sz) => {
          drawSearchGlyph(
            cx,
            "tag",
            sz.width * 0.5,
            sz.height * 0.5,
            13,
            props.scheme().onTertiaryContainer,
          );
        }}
      />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "500",
          color: props.scheme().onTertiaryContainer,
        }}
      >
        {props.displayTermOf ? props.displayTermOf(tag) : tag}
      </Text>
    </View>
  );

  return (
    <View
      testID={props.testID ?? "search_widget_search_favorite_tags"}
      style={{
        padding: 14,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerLow,
        rowGap: 8,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <BoardGlyph kind="heart" size={16} color={() => props.scheme().tertiary} />
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 14,
              lineHeight: 20,
              fontWeight: "700",
              color: props.scheme().onSurface,
            }}
          >
            {"收藏标签"}
          </Text>
          <If when={props.tags().length > 0}>
            <View
              testID="search_favorite_tags_badge"
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: props.scheme().tertiaryContainer,
              }}
            >
              <Text
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 11,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: props.scheme().onTertiaryContainer,
                }}
              >
                {String(props.tags().length)}
              </Text>
            </View>
          </If>
        </View>

        <PtiloSearchHeaderTogglePill
          testID="search_favorite_category_toggle"
          scheme={props.scheme}
          icon="category_outlined"
          label={() => (groupByCategory() ? "分类中" : "按分类")}
          active={groupByCategory}
          onTap={() => groupByCategory.set(!groupByCategory())}
        />
      </View>

      <If when={props.tags().length === 0}>
        <Text
          testID="search_favorite_tags_empty"
          style={{
            fontFamily: "PingFang SC",
            fontSize: 12,
            lineHeight: 18,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {"可从作品标签的菜单选择「收藏此标签」，加入快捷搜索。"}
        </Text>
      </If>

      <If when={props.tags().length > 0 && renderGrouped()}>
        <PtiloSearchCategoryGroupedWrap
          testID="search_favorite_tags_grouped"
          groups={groups}
          scheme={props.scheme}
          itemKey={(tag, idx) => `${tag}:${idx}`}
          itemBuilder={(tag) => renderTagPill(tag)}
        />
      </If>

      <If when={props.tags().length > 0 && !renderGrouped()}>
        <View
          testID="search_favorite_tags_flat"
          style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}
        >
          <Each of={props.tags()} key={(tag) => tag}>
            {(tag) => renderTagPill(tag())}
          </Each>
        </View>
      </If>
    </View>
  );
}

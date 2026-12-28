/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_selector.dart`.
 *
 * Local ranking preset selector with site tabs, preset rows, unread counters,
 * and quick management actions.
 */

import { Each, Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloRankingPresetOption {
  readonly id: string;
  readonly name: string;
  readonly siteId: string;
  readonly siteLabel?: string | null;
  readonly count?: number;
  readonly unreadNewCount?: number;
  readonly description?: string | null;
}

export interface PtiloRankingPresetRowProps {
  readonly preset: PtiloRankingPresetOption;
  readonly selected: boolean;
  readonly onSelect: (preset: PtiloRankingPresetOption) => void;
  readonly onEdit?: (preset: PtiloRankingPresetOption) => void;
  readonly testID?: string;
}

export interface PtiloRankingPresetActionsProps {
  readonly onCreatePreset?: () => void;
  readonly onManagePresets?: () => void;
  readonly onRefresh?: () => void;
  readonly testID?: string;
}

export interface PtiloRankingPresetListProps {
  readonly presets: readonly PtiloRankingPresetOption[];
  readonly selectedPresetId: string | null;
  readonly onSelect: (preset: PtiloRankingPresetOption) => void;
  readonly onEdit?: (preset: PtiloRankingPresetOption) => void;
  readonly testID?: string;
}

export interface PtiloLocalRankingPresetSelectorProps
  extends PtiloRankingPresetActionsProps {
  readonly presets: readonly PtiloRankingPresetOption[];
  readonly selectedPresetId: string | null;
  readonly initialSite?: string | null;
  readonly onSelect: (preset: PtiloRankingPresetOption) => void;
  readonly onEdit?: (preset: PtiloRankingPresetOption) => void;
  readonly testID?: string;
}

/** Single selectable preset row matching `_PtiloLocalRankingPresetSelectorState._row`. */
export function Tree__PtiloLocalRankingPresetSelectorState__row(
  props: PtiloRankingPresetRowProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_ranking_preset_row_${props.preset.id}`}
      accessibilityLabel={props.preset.name}
      accessibilityState={{ selected: props.selected }}
      onPress={() => props.onSelect(props.preset)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: props.selected
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        columnGap: 10,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: props.selected
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {props.preset.name}
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: props.selected
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurfaceVariant,
          }}
        >
          {[
            props.preset.siteLabel ?? props.preset.siteId,
            props.preset.count != null ? `${props.preset.count} 项` : null,
            (props.preset.unreadNewCount ?? 0) > 0
              ? `+${props.preset.unreadNewCount} 新`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>

      {props.onEdit ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel={`编辑预设 ${props.preset.name}`}
          onPress={() => props.onEdit?.(props.preset)}
        >
          编辑
        </Button>
      ) : null}
    </View>
  );
}

/** Action bar matching `_PtiloLocalRankingPresetSelectorState._actions`. */
export function Tree__PtiloLocalRankingPresetSelectorState__actions(
  props: PtiloRankingPresetActionsProps,
): JSX.Element {
  return (
    <View
      testID={props.testID ?? "ptilo_ranking_preset_actions"}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}
    >
      {props.onCreatePreset ? (
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="新建榜单预设"
          onPress={() => props.onCreatePreset?.()}
        >
          + 新建
        </Button>
      ) : null}
      {props.onManagePresets ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="管理榜单预设"
          onPress={() => props.onManagePresets?.()}
        >
          管理
        </Button>
      ) : null}
      {props.onRefresh ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="刷新预设列表"
          onPress={() => props.onRefresh?.()}
        >
          刷新
        </Button>
      ) : null}
    </View>
  );
}

/** List of preset rows matching `_PtiloLocalRankingPresetSelectorState._buildPresets`. */
export function Tree__PtiloLocalRankingPresetSelectorState__buildPresets(
  props: PtiloRankingPresetListProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  if (props.presets.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        当前站点暂无榜单预设
      </Text>
    );
  }

  return (
    <View testID={props.testID ?? "ptilo_ranking_preset_list"} style={{ rowGap: 6 }}>
      <Each
        items={props.presets}
        key={(preset, idx) => `rank_preset_${preset.id}_${idx}`}
      >
        {(preset) => (
          <Tree__PtiloLocalRankingPresetSelectorState__row
            preset={preset}
            selected={props.selectedPresetId === preset.id}
            onSelect={props.onSelect}
            onEdit={props.onEdit}
          />
        )}
      </Each>
    </View>
  );
}

/** Complete local ranking preset selector with site filter tabs and actions. */
export function Tree__PtiloLocalRankingPresetSelectorState_build(
  props: PtiloLocalRankingPresetSelectorProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [activeSite, setActiveSite] = signal<string>(props.initialSite ?? "all");

  const sites = () => {
    const map = new Map<string, string>();
    for (const p of props.presets) {
      if (!map.has(p.siteId)) {
        map.set(p.siteId, p.siteLabel ?? p.siteId);
      }
    }
    return [{ id: "all", label: "全部站点" }, ...Array.from(map.entries()).map(([id, label]) => ({ id, label }))];
  };

  const filteredPresets = () => {
    const site = activeSite();
    if (site === "all") return props.presets;
    return props.presets.filter((p) => p.siteId === site);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_local_ranking_preset_selector"}
      style={{ rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          榜单预设
        </Text>
        <Tree__PtiloLocalRankingPresetSelectorState__actions
          onCreatePreset={props.onCreatePreset}
          onManagePresets={props.onManagePresets}
          onRefresh={props.onRefresh}
        />
      </View>

      {sites().length > 2 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each
            items={sites()}
            key={(site, idx) => `site_tab_${site.id}_${idx}`}
          >
            {(site) => (
              <Button
                variant={activeSite() === site.id ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`筛选站点：${site.label}`}
                onPress={() => setActiveSite(site.id)}
              >
                {site.label}
              </Button>
            )}
          </Each>
        </View>
      ) : null}

      <Divider />

      <Tree__PtiloLocalRankingPresetSelectorState__buildPresets
        presets={filteredPresets()}
        selectedPresetId={props.selectedPresetId}
        onSelect={props.onSelect}
        onEdit={props.onEdit}
      />
    </View>
  );
}

// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_toolbar.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloLocalRankingToolbarProps {
  readonly presetName?: string;
  readonly workCount?: number;
  readonly sortLabel?: string;
  readonly rulesCount?: number;
  readonly filterActive?: boolean;
  readonly onEditRules?: () => void;
  readonly onOpenConfig?: () => void;
  readonly onCycleSort?: () => void;
  readonly onToggleFilter?: () => void;
}

/**
 * Rule editor trigger label helper matching `_PtiloLocalRankingToolbarState.build.menuLabel`.
 */
export function Tree__PtiloLocalRankingToolbarState_build_menuLabel(
  props: { readonly label?: string; readonly count?: number } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const text = props.count && props.count > 0
    ? `${props.label ?? "规则"} (${props.count})`
    : props.label ?? "规则";

  return (
    <Text style={{ fontSize: 12.5, fontWeight: "600", color: scheme().onSurface }}>
      {text}
    </Text>
  );
}

/**
 * Inline rule editor summary card matching `_PtiloLocalRankingToolbarState._editRules`.
 */
export function Tree__PtiloLocalRankingToolbarState__editRules(
  props: PtiloLocalRankingToolbarProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <Card
      testID="local_ranking_edit_rules_card"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="编辑榜单筛选规则"
      style={{ padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}
    >
      <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
        {`当前规则数：${props.rulesCount ?? 0}`}
      </Text>
      <Button
        variant="tonal"
        size="extraSmall"
        label="编辑规则"
        accessibilityLabel="打开榜单规则编辑器"
        onPress={() => props.onEditRules?.()}
      />
    </Card>
  );
}

/**
 * Toolbar for local ranking view matching `_PtiloLocalRankingToolbarState.build`.
 */
export function Tree__PtiloLocalRankingToolbarState_build(
  props: PtiloLocalRankingToolbarProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const localFilter = signal(props.filterActive ?? false);
  const filterOn = () => props.filterActive ?? localFilter();

  return (
    <View
      testID="ptilo_local_ranking_toolbar"
      accessibilityLabel={`本地榜单工具栏：${props.presetName ?? "默认预设"}`}
      style={{
        width: "100%",
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 8,
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <Text style={{ fontSize: 14.5, fontWeight: "700", color: scheme().onSurface }}>
          {props.presetName ?? "本地榜单"}
        </Text>
        <Badge
          inline
          label={`${props.workCount ?? 0} 作`}
          accessibilityLabel={`共 ${props.workCount ?? 0} 件作品`}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
        <Chip
          variant="filter"
          selected={filterOn()}
          label="筛选"
          accessibilityLabel={filterOn() ? "关闭榜单筛选" : "开启榜单筛选"}
          onPress={() => {
            localFilter.set(!filterOn());
            props.onToggleFilter?.();
          }}
        />
        <Button
          variant="outlined"
          size="extraSmall"
          label={props.sortLabel ?? "按热度"}
          accessibilityLabel="切换本地榜单排序方式"
          onPress={() => props.onCycleSort?.()}
        />
        <Button
          variant="tonal"
          size="extraSmall"
          label={props.rulesCount ? `规则 (${props.rulesCount})` : "规则"}
          accessibilityLabel="编辑本地榜单规则"
          onPress={() => props.onEditRules?.()}
        />
        <Button
          variant="text"
          size="extraSmall"
          label="设置"
          accessibilityLabel="打开采集设置"
          onPress={() => props.onOpenConfig?.()}
        />
      </View>
    </View>
  );
}

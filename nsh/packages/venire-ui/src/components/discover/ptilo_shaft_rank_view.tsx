// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_view.dart
import { Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloShaftRankViewProps {
  readonly category?: string;
  readonly window?: string;
  readonly selectedYear?: string;
  readonly selectedTag?: string;
  readonly availableTags?: readonly string[];
  readonly bodySlot?: VNode;
  readonly loading?: boolean;
  readonly onCategoryChange?: (category: string) => void;
  readonly onWindowChange?: (window: string) => void;
  readonly onSelectYear?: (year: string) => void;
  readonly onSelectTag?: (tag: string) => void;
}

export function Tree__PtiloShaftRankViewState__openEraPicker(
  props: {
    readonly selectedYear?: string;
    readonly years?: readonly string[];
    readonly onSelectYear?: (year: string) => void;
    readonly onClose?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const years = props.years ?? ["全部年份", "2026", "2025", "2024", "2023"];
  const localYear = signal(props.selectedYear ?? "全部年份");
  return (
    <Card testID="shaft_era_picker" variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="选择年代与月份" style={{ padding: 14, rowGap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>选择年代与月份</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        {years.map((y) => (
            <Chip
              variant="filter"
              selected={(props.selectedYear ?? localYear()) === y}
              label={y}
              accessibilityLabel={`选择年份 ${y}`}
              onPress={() => {
                localYear.set(y);
                props.onSelectYear?.(y);
              }}
            />
          ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        {props.onClose ? <Button variant="text" size="extraSmall" label="取消" accessibilityLabel="取消选择年代" onPress={props.onClose} /> : null}
        <Button variant="filled" size="extraSmall" label="应用" accessibilityLabel="应用年代筛选" onPress={() => props.onClose?.()} />
      </View>
    </Card>
  );
}

export function Tree__PtiloShaftRankViewState__openTagPicker(
  props: {
    readonly tags?: readonly string[];
    readonly selectedTag?: string;
    readonly onSelectTag?: (tag: string) => void;
    readonly onClose?: () => void;
  } = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const query = signal("");
  const allTags = props.tags ?? [];
  const filtered = () => {
    const q = query().trim().toLowerCase();
    return q ? allTags.filter((t) => t.toLowerCase().includes(q)) : allTags;
  };
  return (
    <Card testID="shaft_tag_picker" variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="选择标签榜标签" style={{ padding: 14, rowGap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>选择标签榜标签</Text>
      <Input
        value={query()}
        placeholder="搜索标签..."
        accessibilityLabel="搜索标签榜标签"
        onChange={(v) => query.set(v)}
        style={{ borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: scheme().surfaceContainerHigh, color: scheme().onSurface }}
      />
      {filtered().length === 0 ? (
        <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>未找到匹配标签</Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {filtered().map((tag) => (
              <Chip
                variant="filter"
                selected={props.selectedTag === tag}
                label={tag}
                accessibilityLabel={`选择标签 ${tag}`}
                onPress={() => props.onSelectTag?.(tag)}
              />
            ))}
        </View>
      )}
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        <Button variant="text" size="extraSmall" label="清除标签" accessibilityLabel="清除当前标签" onPress={() => props.onSelectTag?.("")} />
        {props.onClose ? <Button variant="filled" size="extraSmall" label="应用" accessibilityLabel="应用标签筛选" onPress={props.onClose} /> : null}
      </View>
    </Card>
  );
}

export function Tree__PtiloShaftRankViewState__buildFilterRow(
  props: PtiloShaftRankViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const categories = ["插画", "漫画", "小说", "漫画系列", "小说系列"];
  const windows = ["24小时", "本周", "本月"];
  const localCat = signal(props.category ?? "插画");
  const localWin = signal(props.window ?? "24小时");

  return (
    <View style={{ rowGap: 6 }}>
      <Scroll horizontal style={{ width: "100%" }}>
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="榜单分类">
          {categories.map((cat) => (
            <ButtonGroupItem
              selected={(props.category ?? localCat()) === cat}
              label={cat}
              accessibilityLabel={`榜单分类：${cat}`}
              onPress={() => {
                localCat.set(cat);
                props.onCategoryChange?.(cat);
              }}
            />
          ))}
        </ButtonGroup>
      </Scroll>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="时间窗口">
          {windows.map((win) => (
            <ButtonGroupItem
              selected={(props.window ?? localWin()) === win}
              label={win}
              accessibilityLabel={`时间窗口：${win}`}
              onPress={() => {
                localWin.set(win);
                props.onWindowChange?.(win);
              }}
            />
          ))}
        </ButtonGroup>
        {props.selectedYear ? (
          <Badge inline label={props.selectedYear} accessibilityLabel={`年份 ${props.selectedYear}`} containerColor={scheme().secondaryContainer} contentColor={scheme().onSecondaryContainer} />
        ) : null}
        {props.selectedTag ? (
          <Badge inline label={`#${props.selectedTag}`} accessibilityLabel={`标签 ${props.selectedTag}`} containerColor={scheme().primaryContainer} contentColor={scheme().onPrimaryContainer} />
        ) : null}
      </View>
    </View>
  );
}

export function Tree__PtiloShaftRankViewState__buildBodySliver(
  props: PtiloShaftRankViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  if (props.loading) {
    return (
      <View style={{ padding: 24, alignItems: "center" }}>
        <Badge inline label="加载中" accessibilityLabel="Shaft 榜单加载中" containerColor={scheme().secondaryContainer} contentColor={scheme().onSecondaryContainer} />
      </View>
    );
  }
  if (props.bodySlot) return props.bodySlot;
  return (
    <Card variant="outlined" shape="large" containerColor={scheme().surfaceContainerLow} accessibilityLabel="暂无榜单结果" style={{ padding: 20, alignItems: "center" }}>
      <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>暂无 Shaft 榜单结果。</Text>
    </Card>
  );
}

export function Tree__PtiloShaftRankViewState_build(
  props: PtiloShaftRankViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View testID="ptilo_shaft_rank_view" style={{ padding: 14, rowGap: 12, paddingBottom: 24 }}>
        <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>Shaft 榜单</Text>
        <Tree__PtiloShaftRankViewState__buildFilterRow {...props} />
        <Tree__PtiloShaftRankViewState__buildBodySliver {...props} />
      </View>
    </Scroll>
  );
}

/**
 * Real NSH TSX port of `ptilo_following_filter_sheet.dart`.
 * Following feed filter sheet, restrict selector, quick-bar customizer, and artist filter list.
 */

import { Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type FollowingQuickBarMode =
  | "groupAndArtists"
  | "artistsOnly"
  | "restrictTabs"
  | "quickToggles"
  | "none";

export interface FollowingActiveArtist {
  readonly id: string;
  readonly name: string;
  readonly count: number;
}

const QUICK_BAR_MODES: readonly {
  id: FollowingQuickBarMode;
  label: string;
  desc: string;
}[] = [
  { id: "groupAndArtists", label: "分组 + 画师", desc: "按画师分组与活跃画师头像快捷条" },
  { id: "artistsOnly", label: "仅画师头像", desc: "横向展示更多活跃画师头像" },
  { id: "restrictTabs", label: "关注范围", desc: "全部 / 公开 / 悄悄关注一键切换" },
  { id: "quickToggles", label: "快捷开关", desc: "分组、仅看未收藏、隐藏 AI 一键切换" },
  { id: "none", label: "留空极简", desc: "隐藏中段快捷栏，仅保留筛选与布局切换" },
];

export function Tree__FollowingQuickBarModeBentoGrid__buildTile(props: {
  readonly mode: FollowingQuickBarMode;
  readonly label: string;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      testID={`following_sheet_quick_mode_${props.mode}`}
      variant="outlined"
      onPress={props.onSelect}
      accessibilityLabel={`快捷栏模式 ${props.label}`}
      style={{
        flex: 1,
        minWidth: 120,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: props.selected ? 20 : 14,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
        borderColor: props.selected
          ? theme().colors.primary
          : theme().colors.outlineVariant,
      }}
    >
      <Text
        style={{
          fontSize: 12.5,
          fontWeight: props.selected ? "700" : "600",
          color: props.selected
            ? theme().colors.onPrimaryContainer
            : theme().colors.onSurface,
        }}
      >
        {props.selected ? `✓ ${props.label}` : props.label}
      </Text>
    </Card>
  );
}

export function Tree__FollowingQuickBarModeBentoGrid_build(props: {
  readonly selected: FollowingQuickBarMode;
  readonly onSelect: (mode: FollowingQuickBarMode) => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {QUICK_BAR_MODES.map((m) => (
        <Tree__FollowingQuickBarModeBentoGrid__buildTile
          key={m.id}
          mode={m.id}
          label={m.label}
          selected={props.selected === m.id}
          onSelect={() => props.onSelect(m.id)}
        />
      ))}
    </View>
  );
}

export function Tree_showFollowingQuickBarCustomizer(props: {
  readonly current: FollowingQuickBarMode;
  readonly onSelect: (mode: FollowingQuickBarMode) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ padding: 14, rowGap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
        自定义快捷栏
      </Text>
      <Tree__FollowingQuickBarModeBentoGrid_build
        selected={props.current}
        onSelect={props.onSelect}
      />
    </View>
  );
}

export interface FollowingFilterSheetProps {
  readonly restrict: "all" | "public" | "private";
  readonly selectedArtistId: string | null;
  readonly groupByArtist: boolean;
  readonly hideBookmarked?: boolean;
  readonly hideAi?: boolean;
  readonly quickBarMode?: FollowingQuickBarMode;
  readonly artistQuery?: string;
  readonly artists: readonly FollowingActiveArtist[];
  readonly onSelectRestrict?: (v: "all" | "public" | "private") => void;
  readonly onSelectArtist?: (artistId: string | null) => void;
  readonly onToggleGroupByArtist?: () => void;
  readonly onToggleHideBookmarked?: () => void;
  readonly onToggleHideAi?: () => void;
  readonly onSelectQuickBarMode?: (mode: FollowingQuickBarMode) => void;
  readonly onArtistQueryChange?: (q: string) => void;
  readonly onReset?: () => void;
}

export function Tree__FollowingFilterSheetBodyState_build(
  props: FollowingFilterSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const q = (props.artistQuery ?? "").trim().toLowerCase();
  const shown = q
    ? props.artists.filter((a) => a.name.toLowerCase().includes(q))
    : props.artists;
  const hasActive =
    props.restrict !== "all" ||
    props.selectedArtistId !== null ||
    props.groupByArtist ||
    Boolean(props.hideBookmarked) ||
    Boolean(props.hideAi);

  return (
    <View style={{ padding: 16, rowGap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 14, fontWeight: "800", color: theme().colors.onSurface }}>
          关注范围
        </Text>
        {hasActive && props.onReset ? (
          <Button
            testID="following_filter_reset_btn"
            variant="tonal"
            size="extraSmall"
            label="重置"
            accessibilityLabel="重置关注动态筛选"
            onPress={props.onReset}
          />
        ) : null}
      </View>

      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="关注范围">
        <ButtonGroupItem
          label="全部"
          selected={props.restrict === "all"}
          onPress={() => props.onSelectRestrict?.("all")}
        />
        <ButtonGroupItem
          label="公开"
          selected={props.restrict === "public"}
          onPress={() => props.onSelectRestrict?.("public")}
        />
        <ButtonGroupItem
          label="悄悄"
          selected={props.restrict === "private"}
          onPress={() => props.onSelectRestrict?.("private")}
        />
      </ButtonGroup>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Chip
          variant="filter"
          selected={props.groupByArtist}
          label="按画师分组"
          onPress={() => props.onToggleGroupByArtist?.()}
        />
        {props.onToggleHideBookmarked ? (
          <Chip
            variant="filter"
            selected={Boolean(props.hideBookmarked)}
            label="仅看未收藏"
            onPress={props.onToggleHideBookmarked}
          />
        ) : null}
        {props.onToggleHideAi ? (
          <Chip
            variant="filter"
            selected={Boolean(props.hideAi)}
            label="隐藏 AI"
            onPress={props.onToggleHideAi}
          />
        ) : null}
      </View>

      {props.onSelectQuickBarMode ? (
        <View style={{ rowGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            快捷栏内容
          </Text>
          <Tree__FollowingQuickBarModeBentoGrid_build
            selected={props.quickBarMode ?? "groupAndArtists"}
            onSelect={props.onSelectQuickBarMode}
          />
        </View>
      ) : null}

      {props.artists.length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <SearchBar
            value={props.artistQuery ?? ""}
            size="compact"
            placeholder={`搜索画师（共 ${props.artists.length} 位）`}
            clearable={true}
            onChange={(e) => props.onArtistQueryChange?.(e.value)}
            onClear={() => props.onArtistQueryChange?.("")}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip
              testID="following_rail_all_artists"
              variant="filter"
              selected={props.selectedArtistId === null}
              label={`全部 (${props.artists.length})`}
              onPress={() => props.onSelectArtist?.(null)}
            />
            {shown.map((a) => (
              <Chip
                key={a.id}
                testID={`following_rail_artist_${a.id}`}
                variant="filter"
                selected={props.selectedArtistId === a.id}
                label={`${a.name} (${a.count})`}
                onPress={() =>
                  props.onSelectArtist?.(props.selectedArtistId === a.id ? null : a.id)
                }
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Tree_PtiloFollowingFilterButton_build(props: {
  readonly label: string;
  readonly active: boolean;
  readonly onPress: () => void;
}) {
  return (
    <Chip
      testID="following_filter_button"
      variant="filter"
      selected={props.active}
      label={props.label}
      accessibilityLabel={`筛选关注动态：${props.label}`}
      onPress={props.onPress}
    />
  );
}

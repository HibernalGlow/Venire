// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_action_controls.dart
import { Image, Text, View, type ImageAsset } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, IconButton } from "nsh-m3";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors, type VenireDetailScheme } from "./detail_tokens";

export interface PtiloActionControlsProps {
  readonly scheme?: VenireDetailScheme;
  readonly children?: unknown;
}

export interface PtiloStandaloneActionPillProps {
  readonly label?: string;
  readonly icon?: DetailGlyphName;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export interface PtiloStandaloneIconSquareProps {
  readonly icon?: DetailGlyphName;
  readonly tonal?: boolean;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly size?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export interface PtiloDiscoverSegmentItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: DetailGlyphName;
}

export interface PtiloDiscoverSegmentsProps {
  readonly items?: readonly PtiloDiscoverSegmentItem[];
  readonly selectedId?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onSelect?: (id: string) => void;
}

export interface PtiloMobileRankMiniCardProps {
  readonly rank?: number | string;
  readonly title?: string;
  readonly artist?: string;
  readonly image?: string | ImageAsset;
  readonly testID?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

const ACTION_ICON_LABELS: Record<DetailGlyphName, string> = {
  back: "返回",
  check: "确认",
  chevronUp: "向上收起",
  chevronDown: "向下展开",
  chevronRight: "前往",
  download: "下载",
  maximize: "放大",
  heart: "喜欢",
  heartFilled: "已喜欢",
  layers: "图层",
  sparkle: "精选",
  translate: "翻译",
  openExternal: "打开外链",
  book: "作品集",
  openBook: "阅读",
  clock: "历史",
  bookmark: "收藏",
  bookmarkFilled: "已收藏",
  refresh: "刷新",
  close: "关闭",
};

function formatActionA11yLabel(base: string, selected?: boolean, disabled?: boolean): string {
  const states: string[] = [];
  if (selected) states.push("已选中");
  if (disabled) states.push("已禁用");
  return states.length > 0 ? `${base}（${states.join("，")}）` : base;
}

export function Tree_ptiloConnectedTabScope(props: PtiloActionControlsProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  return (
    <View
      testID="ptilo_connected_tab_scope"
      accessibilityLabel="操作分段组"
      class="flex-row items-center rounded-full"
      style={{
        paddingHorizontal: 4,
        paddingVertical: 4,
        columnGap: 4,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, s().isDark ? 0.78 : 0.86),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.30 : 0.22),
      }}
    >
      {props.children}
    </View>
  );
}

export function Tree_PtiloStandaloneActionPill_build(props: PtiloStandaloneActionPillProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  const baseLabel = () => props.accessibilityLabel ?? props.label ?? "操作";
  const iconColor = () => {
    if (props.disabled) return detailHexAlpha(s().onSurface, s().isDark ? 0.38 : 0.42);
    return props.selected ? s().onPrimary : s().onSecondaryContainer;
  };
  return (
    <View
      accessibilityState={{
        selected: Boolean(props.selected),
        disabled: Boolean(props.disabled),
      }}
    >
      <Button
        testID={props.testID ?? "ptilo_standalone_action_pill"}
        variant={props.selected ? "filled" : "tonal"}
        size="small"
        disabled={props.disabled}
        accessibilityLabel={formatActionA11yLabel(baseLabel(), props.selected, props.disabled)}
        label={props.label ?? "操作"}
        leadingIcon={
          props.icon ? (
            <DetailGlyph
              name={props.icon}
              size={16}
              color={iconColor}
            />
          ) : undefined
        }
        onPress={props.onPress}
      />
    </View>
  );
}

export function Tree_PtiloStandaloneIconSquare_build(props: PtiloStandaloneIconSquareProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  const iconName = props.icon ?? "sparkle";
  const boxSize = Math.max(32, Math.min(56, props.size ?? 40));
  const baseLabel = () => props.accessibilityLabel ?? ACTION_ICON_LABELS[iconName] ?? "操作";
  const iconColor = () => {
    if (props.disabled) return detailHexAlpha(s().onSurface, s().isDark ? 0.38 : 0.42);
    if (props.selected) return s().onPrimary;
    return props.tonal ? s().onSecondaryContainer : s().onSurface;
  };

  return (
    <View
      accessibilityState={{
        selected: Boolean(props.selected),
        disabled: Boolean(props.disabled),
      }}
    >
      <IconButton
        testID={props.testID ?? "ptilo_standalone_icon_square"}
        variant={props.selected ? "filled" : props.tonal ? "tonal" : "standard"}
        size="medium"
        disabled={props.disabled}
        accessibilityLabel={formatActionA11yLabel(baseLabel(), props.selected, props.disabled)}
        onPress={props.onPress}
        style={{ width: boxSize, height: boxSize, borderRadius: 14 }}
      >
        <DetailGlyph
          name={iconName}
          size={18}
          color={iconColor}
        />
      </IconButton>
    </View>
  );
}

export function Tree_PtiloDiscoverSegments_build(props: PtiloDiscoverSegmentsProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  const items = props.items ?? [];

  if (items.length === 0) {
    return (
      <View
        testID="ptilo_discover_segments_empty"
        accessibilityLabel="暂无分段"
        class="rounded-full px-[12px] py-[6px]"
        style={{
          backgroundColor: s().surfaceContainer,
          borderWidth: 1,
          borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.28 : 0.22),
        }}
      >
        <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>暂无分段</Text>
      </View>
    );
  }

  return (
    <ButtonGroup testID="ptilo_discover_segments" variant="connected" size="small">
      {items.map((item) => {
        const selected = props.selectedId === item.id;
        const label = item.label || "分段";
        return (
          <ButtonGroupItem
            label={label}
            selected={selected}
            accessibilityLabel={formatActionA11yLabel(label, selected, false)}
            leadingIcon={
              item.icon ? (
                <DetailGlyph
                  name={item.icon}
                  size={14}
                  color={() => (selected ? s().onPrimaryContainer : s().onSurfaceVariant)}
                />
              ) : undefined
            }
            onPress={() => props.onSelect?.(item.id)}
          />
        );
      })}
    </ButtonGroup>
  );
}

export function Tree_PtiloMobileRankMiniCard_build(props: PtiloMobileRankMiniCardProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  const rankText = props.rank !== undefined ? `#${props.rank}` : "#1";
  const titleText = props.title?.trim() || "未命名作品";
  const artistText = props.artist?.trim() || "";
  const a11yLabel = artistText
    ? `排名 ${rankText}，${titleText}，作者 ${artistText}`
    : `排名 ${rankText}，${titleText}`;

  return (
    <Card
      testID={props.testID ?? "ptilo_mobile_rank_mini_card"}
      variant="filled"
      class="overflow-hidden"
      style={{
        width: 148,
        height: 196,
        borderRadius: 18,
        backgroundColor: s().surfaceContainer,
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.28 : 0.22),
      }}
    >
      <View
        role="button"
        accessibilityLabel={a11yLabel}
        accessibilityState={{
          selected: false,
          disabled: !props.onPress,
        }}
        class="flex-1 w-full h-full relative"
        onPress={props.onPress}
      >
        <If
          when={props.image}
          else={
            <View
              class="w-full h-full items-center justify-center"
              style={{ backgroundColor: s().surfaceContainerHigh }}
            >
              <DetailGlyph name="layers" size={24} color={() => s().onSurfaceVariant} />
            </View>
          }
        >
          {(src) => <Image src={src()} class="w-full h-full object-cover" />}
        </If>

        <View
          class="absolute"
          style={{
            top: 8,
            left: 8,
            paddingHorizontal: 7,
            paddingVertical: 2.5,
            borderRadius: 999,
            backgroundColor: detailHexAlpha(s().surfaceContainerLowest, s().isDark ? 0.84 : 0.90),
            borderWidth: 1,
            borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.34 : 0.26),
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "bold", color: s().onSurface }}>
            {rankText}
          </Text>
        </View>

        <View
          class="absolute left-0 right-0 bottom-0"
          style={{
            paddingHorizontal: 8,
            paddingVertical: 8,
            backgroundColor: detailHexAlpha(s().surfaceContainerLowest, s().isDark ? 0.80 : 0.88),
            rowGap: 2,
          }}
        >
          <Text
            class="overflow-hidden"
            style={{ fontSize: 12, fontWeight: "bold", lineHeight: 16, color: s().onSurface }}
          >
            {titleText}
          </Text>
          <If when={artistText.length > 0}>
            <Text
              class="overflow-hidden"
              style={{ fontSize: 11, lineHeight: 14, color: s().onSurfaceVariant }}
            >
              {artistText}
            </Text>
          </If>
        </View>
      </View>
    </Card>
  );
}

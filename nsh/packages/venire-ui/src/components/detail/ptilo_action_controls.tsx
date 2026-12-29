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

export function Tree_ptiloConnectedTabScope(props: PtiloActionControlsProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="ptilo_connected_tab_scope"
      class="flex-row items-center rounded-full"
      style={{
        paddingHorizontal: 4,
        paddingVertical: 4,
        columnGap: 4,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.72),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.24),
      }}
    >
      {props.children}
    </View>
  );
}

export function Tree_PtiloStandaloneActionPill_build(props: PtiloStandaloneActionPillProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <Button
      testID={props.testID ?? "ptilo_standalone_action_pill"}
      variant={props.selected ? "filled" : "tonal"}
      size="small"
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.label ?? "操作"}
      label={props.label ?? "操作"}
      leadingIcon={
        props.icon ? (
          <DetailGlyph
            name={props.icon}
            size={16}
            color={props.selected ? s().onPrimary : s().onSurface}
          />
        ) : undefined
      }
      onPress={props.onPress}
    />
  );
}

export function Tree_PtiloStandaloneIconSquare_build(props: PtiloStandaloneIconSquareProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const iconName = props.icon ?? "sparkle";
  const boxSize = Math.max(32, Math.min(56, props.size ?? 40));

  return (
    <IconButton
      testID={props.testID ?? "ptilo_standalone_icon_square"}
      variant={props.selected ? "filled" : props.tonal ? "tonal" : "standard"}
      size="medium"
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? iconName}
      onPress={props.onPress}
      style={{ width: boxSize, height: boxSize, borderRadius: 14 }}
    >
      <DetailGlyph
        name={iconName}
        size={18}
        color={props.selected ? s().onPrimary : s().onSurface}
      />
    </IconButton>
  );
}

export function Tree_PtiloDiscoverSegments_build(props: PtiloDiscoverSegmentsProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const items = props.items ?? [];

  if (items.length === 0) {
    return (
      <View
        testID="ptilo_discover_segments_empty"
        class="rounded-full px-[12px] py-[6px]"
        style={{ backgroundColor: s().surfaceContainer }}
      >
        <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>暂无分段</Text>
      </View>
    );
  }

  return (
    <ButtonGroup testID="ptilo_discover_segments" variant="connected" size="small">
      {items.map((item) => {
        const selected = props.selectedId === item.id;
        return (
          <ButtonGroupItem
            label={item.label}
            selected={selected}
            accessibilityLabel={item.label}
            leadingIcon={
              item.icon ? (
                <DetailGlyph
                  name={item.icon}
                  size={14}
                  color={selected ? s().onPrimaryContainer : s().onSurfaceVariant}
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
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const rankText = props.rank !== undefined ? `#${props.rank}` : "#1";
  const titleText = props.title?.trim() || "未命名作品";
  const artistText = props.artist?.trim() || "";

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
        borderColor: detailHexAlpha(s().outlineVariant, 0.22),
      }}
    >
      <View
        role="button"
        accessibilityLabel={`${rankText} ${titleText}`}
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
              <DetailGlyph name="layers" size={24} color={s().onSurfaceVariant} />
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
            backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.82),
            borderWidth: 1,
            borderColor: detailHexAlpha(s().outlineVariant, 0.3),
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
            backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.78),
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

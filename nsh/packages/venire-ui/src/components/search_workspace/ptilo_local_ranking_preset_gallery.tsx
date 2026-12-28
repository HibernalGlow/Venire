/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_gallery.dart`.
 *
 * Local ranking preset gallery components: cover thumb, site metadata row,
 * gallery header, carousel slide, preset tile, and responsive grid container.
 */

import { Each, Image, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPresetGalleryItem {
  readonly id: string;
  readonly name: string;
  readonly siteLabel: string;
  readonly coverUrl?: string | null;
  readonly count?: number;
  readonly unreadNewCount?: number;
  readonly subtitle?: string | null;
}

export interface PtiloPresetCoverThumbProps {
  readonly coverUrl?: string | null;
  readonly size?: number;
  readonly label?: string;
  readonly testID?: string;
}

export interface PtiloPresetSiteMetaRowProps {
  readonly siteLabel: string;
  readonly count?: number;
  readonly unreadNewCount?: number;
  readonly testID?: string;
}

export interface PtiloPresetGalleryHeaderProps {
  readonly title: string;
  readonly subtitle?: string | null;
  readonly onSeeAll?: () => void;
  readonly testID?: string;
}

export interface PtiloPresetCarouselSlideProps {
  readonly item: PtiloPresetGalleryItem;
  readonly selected?: boolean;
  readonly onPress: (item: PtiloPresetGalleryItem) => void;
  readonly testID?: string;
}

export interface PtiloPresetGalleryGridProps {
  readonly items: readonly PtiloPresetGalleryItem[];
  readonly selectedId?: string | null;
  readonly columns?: number;
  readonly onSelect: (item: PtiloPresetGalleryItem) => void;
  readonly testID?: string;
}

/** Cover thumbnail with semantic fallback when image URL is absent. */
export function Tree_PtiloPresetCoverThumb_build(
  props: PtiloPresetCoverThumbProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const size = () => Math.max(24, props.size ?? 64);
  const src = () => (props.coverUrl ?? "").trim();

  return (
    <View
      testID={props.testID ?? "ptilo_preset_cover_thumb"}
      style={{
        width: size(),
        height: size(),
        borderRadius: 12,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme().colors.surfaceContainerHighest,
      }}
    >
      {src().length > 0 ? (
        <Image src={src()} style={{ width: size(), height: size() }} />
      ) : (
        <Text
          style={{
            fontSize: Math.max(12, Math.round(size() * 0.28)),
            fontWeight: "700",
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {(props.label ?? "榜").slice(0, 1)}
        </Text>
      )}
    </View>
  );
}

/** Site name, count, and unread delta metadata row. */
export function Tree_PtiloPresetSiteMetaRow_build(
  props: PtiloPresetSiteMetaRowProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_preset_site_meta_row"}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
        {props.siteLabel}
      </Text>
      {props.count != null ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {`· ${props.count} 项`}
        </Text>
      ) : null}
      {(props.unreadNewCount ?? 0) > 0 ? (
        <View
          style={{
            paddingHorizontal: 6,
            paddingVertical: 1,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: theme().colors.onPrimaryContainer,
            }}
          >
            {`+${props.unreadNewCount}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Section header for the ranking preset gallery. */
export function Tree_PtiloPresetGalleryHeader_build(
  props: PtiloPresetGalleryHeaderProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_preset_gallery_header"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>

      {props.onSeeAll ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="查看全部榜单预设"
          onPress={() => props.onSeeAll?.()}
        >
          查看全部
        </Button>
      ) : null}
    </View>
  );
}

/** Horizontal carousel card slide for a ranking preset. */
export function Tree__CarouselSlide_build(
  props: PtiloPresetCarouselSlideProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_preset_slide_${props.item.id}`}
      accessibilityLabel={props.item.name}
      accessibilityState={{ selected: Boolean(props.selected) }}
      onPress={() => props.onPress(props.item)}
      style={{
        width: 240,
        padding: 12,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: props.selected
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
      }}
    >
      <Tree_PtiloPresetCoverThumb_build
        coverUrl={props.item.coverUrl}
        size={56}
        label={props.item.name}
      />
      <View style={{ flexShrink: 1, rowGap: 4 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: props.selected
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurface,
          }}
        >
          {props.item.name}
        </Text>
        <Tree_PtiloPresetSiteMetaRow_build
          siteLabel={props.item.siteLabel}
          count={props.item.count}
          unreadNewCount={props.item.unreadNewCount}
        />
      </View>
    </View>
  );
}

/** Single grid tile for a ranking preset item. */
export function Tree__PtiloPresetGalleryGridState__tile(
  props: PtiloPresetCarouselSlideProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_preset_tile_${props.item.id}`}
      accessibilityLabel={props.item.name}
      accessibilityState={{ selected: Boolean(props.selected) }}
      onPress={() => props.onPress(props.item)}
      style={{
        padding: 10,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: props.selected
          ? theme().colors.primary
          : theme().colors.outlineVariant,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerLow,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
        minWidth: 180,
        flexGrow: 1,
      }}
    >
      <Tree_PtiloPresetCoverThumb_build
        coverUrl={props.item.coverUrl}
        size={48}
        label={props.item.name}
      />
      <View style={{ flexShrink: 1, rowGap: 3 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.item.name}
        </Text>
        <Tree_PtiloPresetSiteMetaRow_build
          siteLabel={props.item.siteLabel}
          count={props.item.count}
          unreadNewCount={props.item.unreadNewCount}
        />
      </View>
    </View>
  );
}

/** Complete gallery grid container rendering carousel or wrapped tiles. */
export function Tree__PtiloPresetGalleryGridState_build(
  props: PtiloPresetGalleryGridProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  if (props.items.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        暂无榜单预设
      </Text>
    );
  }

  return (
    <View
      testID={props.testID ?? "ptilo_preset_gallery_grid"}
      style={{ rowGap: 10 }}
    >
      <Scroll horizontal>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Each
            items={props.items}
            key={(item, idx) => `slide_${item.id}_${idx}`}
          >
            {(item) => (
              <Tree__CarouselSlide_build
                item={item}
                selected={props.selectedId === item.id}
                onPress={props.onSelect}
              />
            )}
          </Each>
        </View>
      </Scroll>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Each
          items={props.items}
          key={(item, idx) => `tile_${item.id}_${idx}`}
        >
          {(item) => (
            <Tree__PtiloPresetGalleryGridState__tile
              item={item}
              selected={props.selectedId === item.id}
              onPress={props.onSelect}
            />
          )}
        </Each>
      </View>
    </View>
  );
}

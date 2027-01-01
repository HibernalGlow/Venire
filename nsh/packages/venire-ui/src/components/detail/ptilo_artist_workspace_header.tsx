// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_header.dart

import { Image, Scroll, Text, View, type ImageAsset } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  detailSchemeFromExpressiveColors,
  type VenireDetailScheme,
} from "./detail_tokens";

export type ArtistLayoutMode = "masonry" | "grid" | "stream";

export interface ArtistWorkspaceTabOption {
  readonly id: string;
  readonly label: string;
  readonly icon?: VenireGlyphName;
  readonly count?: number;
}

export interface PtiloArtistWorkspaceHeaderProps {
  readonly artistName?: string;
  readonly artistSubtitle?: string;
  readonly avatar?: string | ImageAsset;
  readonly tabs?: readonly ArtistWorkspaceTabOption[];
  readonly activeTabId?: string;
  readonly wide?: boolean;
  readonly isFollowing?: boolean;
  readonly showBack?: boolean;
  readonly layoutMode?: ArtistLayoutMode;
  readonly filterActive?: boolean;
  readonly selecting?: boolean;
  readonly hasWorks?: boolean;
  readonly showScopedSearch?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onBack?: () => void;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onToggleFollow?: () => void;
  readonly onCycleLayout?: () => void;
  readonly onToggleFilter?: () => void;
  readonly onQuickReview?: () => void;
  readonly onToggleSelect?: () => void;
  readonly onScopedSearch?: () => void;
  readonly onOpenRelated?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenExternal?: () => void;
}

const DEFAULT_TAB_ICONS: Record<string, VenireGlyphName> = {
  all: "gridView",
  illustrations: "photos",
  manga: "book",
  novels: "openBook",
  bookmarks: "heart",
  info: "person",
  tags: "tag",
  links: "openExternal",
  announcements: "sparkle",
};

export function PtiloArtistWorkspaceHeader(
  props: PtiloArtistWorkspaceHeaderProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );

  const name = () => props.artistName?.trim() || "画师空间";
  const tabs = () => props.tabs ?? [];
  const wide = () => props.wide ?? true;

  const layoutIcon = (): VenireGlyphName => {
    const mode = props.layoutMode ?? "masonry";
    if (mode === "grid") return "gridView";
    if (mode === "stream") return "layers";
    return "dashboard";
  };

  const renderLeading = () => (
    <View
      style={{
        maxWidth: props.showBack && props.onBack ? 182 : 142,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        flexShrink: 0,
        minWidth: 0,
      }}
    >
      {props.showBack && props.onBack ? (
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          <VenireSuperellipseConnectedItem
            testID="ptilo_artist_header_back"
            index={0}
            count={1}
            size={32}
            outerRadius={16}
            label=""
            leadingIcon={
              <VenireGlyph name="arrowBack" size={15} color={() => s().onSurface} />
            }
            accessibilityLabel="返回"
            onPress={props.onBack}
          />
        </VenireSuperellipseConnectedGroup>
      ) : null}
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 999,
          overflow: "hidden",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: s().primaryContainer,
        }}
      >
        {props.avatar ? (
          <Image
            src={props.avatar}
            class="w-full h-full"
            style={{ objectFit: "cover" }}
          />
        ) : (
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: s().onPrimaryContainer,
            }}
          >
            {(name()[0] ?? "A").toUpperCase()}
          </Text>
        )}
      </View>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          lineHeight: 20,
          color: s().onSurface,
          numberOfLines: 1,
          textOverflow: "ellipsis",
          flexShrink: 1,
        }}
      >
        {name()}
      </Text>
    </View>
  );

  const renderTabs = () =>
    tabs().length > 0 ? (
      <Scroll horizontal scrollbar={false}>
        <ButtonGroup
          variant="connected"
          size={wide() ? "small" : "extraSmall"}
          spacing={2}
        >
          {tabs().map((tab: ArtistWorkspaceTabOption) => {
            const selected = props.activeTabId === tab.id;
            const iconName = tab.icon ?? DEFAULT_TAB_ICONS[tab.id] ?? "gridView";
            const labelText =
              wide() && tab.count !== undefined && tab.count > 0
                ? `${tab.label} ${tab.count}`
                : tab.label;
            return (
              <ButtonGroupItem
                testID={`ptilo_artist_tab_${tab.id}`}
                label={labelText}
                leadingIcon={
                  <VenireGlyph
                    name={iconName}
                    size={wide() ? 15 : 14}
                    color={() =>
                      selected ? s().onSecondaryContainer : s().onSurfaceVariant
                    }
                  />
                }
                selected={selected}
                accessibilityLabel={labelText}
                accessibilityState={{ selected }}
                onPress={() => props.onSelectTab?.(tab.id)}
              />
            );
          })}
        </ButtonGroup>
      </Scroll>
    ) : null;

  const actionItems = () => {
    const list: Array<{
      id: string;
      icon: VenireGlyphName;
      label: string;
      selected?: boolean;
      onPress: () => void;
    }> = [];
    if (props.onCycleLayout) {
      list.push({
        id: "layout",
        icon: layoutIcon(),
        label: "切换作品布局",
        onPress: props.onCycleLayout,
      });
    }
    if (props.onToggleFilter) {
      list.push({
        id: "filter",
        icon: "filter",
        label: "筛选作品",
        selected: Boolean(props.filterActive),
        onPress: props.onToggleFilter,
      });
    }
    if (props.hasWorks && props.onQuickReview) {
      list.push({
        id: "review",
        icon: "play",
        label: "快速回顾",
        onPress: props.onQuickReview,
      });
    }
    if (props.onToggleSelect) {
      list.push({
        id: "select",
        icon: "check",
        label: "多选管理",
        selected: Boolean(props.selecting),
        onPress: props.onToggleSelect,
      });
    }
    if (props.showScopedSearch && props.onScopedSearch) {
      list.push({
        id: "search",
        icon: "search",
        label: "画师内搜索",
        onPress: props.onScopedSearch,
      });
    }
    if (props.onOpenRelated) {
      list.push({
        id: "related",
        icon: "sparkle",
        label: "相关画师",
        onPress: props.onOpenRelated,
      });
    }
    if (props.onOpenExternal) {
      list.push({
        id: "external",
        icon: "openExternal",
        label: "在浏览器中打开",
        onPress: props.onOpenExternal,
      });
    }
    if (props.onToggleFollow) {
      list.push({
        id: "follow",
        icon: props.isFollowing ? "check" : "person",
        label: props.isFollowing ? "取消关注" : "关注画师",
        selected: Boolean(props.isFollowing),
        onPress: props.onToggleFollow,
      });
    }
    return list;
  };

  const renderActions = () => {
    const items = actionItems();
    if (items.length === 0) return null;
    return (
      <View style={{ flexShrink: 0 }}>
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          {items.map((item, idx) => (
            <VenireSuperellipseConnectedItem
              index={idx}
              count={items.length}
              size={32}
              outerRadius={16}
              selected={item.selected}
              label=""
              accessibilityLabel={item.label}
              leadingIcon={
                <VenireGlyph
                  name={item.icon}
                  size={15}
                  color={() =>
                    item.selected
                      ? s().onSecondaryContainer
                      : s().onSurfaceVariant
                  }
                />
              }
              onPress={item.onPress}
            />
          ))}
        </VenireSuperellipseConnectedGroup>
      </View>
    );
  };

  // Adaptive merge bar: single-row on wide (>= 920), 2-row compact layout on narrow
  return (
    <View
      testID="ptilo_artist_workspace_header"
      style={{
        width: "100%",
        paddingLeft: 12,
        paddingTop: 8,
        paddingRight: 12,
        paddingBottom: 5,
        backgroundColor: s().surface,
      }}
    >
      {wide() ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            minWidth: 0,
          }}
        >
          {renderLeading()}
          <View style={{ flex: 1, minWidth: 0 }}>{renderTabs()}</View>
          {renderActions()}
        </View>
      ) : (
        <View style={{ flexDirection: "column", gap: 6, minWidth: 0 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              minWidth: 0,
            }}
          >
            {renderLeading()}
            {renderActions()}
          </View>
          <View style={{ width: "100%", minWidth: 0 }}>{renderTabs()}</View>
        </View>
      )}
    </View>
  );
}

export function Tree__PtiloArtistWorkspaceHeaderExt__header(
  props: PtiloArtistWorkspaceHeaderProps,
) {
  return <PtiloArtistWorkspaceHeader {...props} />;
}

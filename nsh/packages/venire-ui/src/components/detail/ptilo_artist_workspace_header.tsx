// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_header.dart

import { Image, Scroll, Text, View, type ImageAsset } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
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
  all: "grid",
  illustrations: "image",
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
    if (mode === "grid") return "grid";
    if (mode === "stream") return "layers";
    return "masonry";
  };

  const renderLeading = () => (
    <View
      style={{
        maxWidth: 142,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        flexShrink: 0,
        minWidth: 0,
      }}
    >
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
          maxLines: 1,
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
            const iconName = tab.icon ?? DEFAULT_TAB_ICONS[tab.id] ?? "grid";
            const labelText =
              wide() && tab.count !== undefined && tab.count > 0
                ? `${tab.label} ${tab.count}`
                : tab.label;
            return (
              <ButtonGroupItem
                testID={`ptilo_artist_tab_${tab.id}`}
                selected={selected}
                accessibilityLabel={labelText}
                accessibilityState={{ selected }}
                onPress={() => props.onSelectTab?.(tab.id)}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <VenireGlyph
                    name={iconName}
                    size={wide() ? 15 : 14}
                    color={() =>
                      selected ? s().onSecondaryContainer : s().onSurfaceVariant
                    }
                  />
                  <Text
                    style={{
                      fontSize: wide() ? 13 : 12,
                      fontWeight: selected ? "700" : "500",
                      color: selected
                        ? s().onSecondaryContainer
                        : s().onSurface,
                    }}
                  >
                    {labelText}
                  </Text>
                </View>
              </ButtonGroupItem>
            );
          })}
        </ButtonGroup>
      </Scroll>
    ) : null;

  const renderActions = () => (
    <View style={{ flexShrink: 0 }}>
      <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
        {props.onCycleLayout ? (
          <ButtonGroupItem
            accessibilityLabel="切换作品布局"
            onPress={props.onCycleLayout}
          >
            <VenireGlyph
              name={layoutIcon()}
              size={15}
              color={() => s().onSurfaceVariant}
            />
          </ButtonGroupItem>
        ) : null}
        {props.onToggleFilter ? (
          <ButtonGroupItem
            selected={Boolean(props.filterActive)}
            accessibilityLabel="筛选作品"
            onPress={props.onToggleFilter}
          >
            <VenireGlyph
              name="filter"
              size={15}
              color={() =>
                props.filterActive
                  ? s().onSecondaryContainer
                  : s().onSurfaceVariant
              }
            />
          </ButtonGroupItem>
        ) : null}
        {props.hasWorks && props.onQuickReview ? (
          <ButtonGroupItem
            accessibilityLabel="快速回顾"
            onPress={props.onQuickReview}
          >
            <VenireGlyph
              name="play"
              size={15}
              color={() => s().onSurfaceVariant}
            />
          </ButtonGroupItem>
        ) : null}
        {props.onToggleSelect ? (
          <ButtonGroupItem
            selected={Boolean(props.selecting)}
            accessibilityLabel="多选管理"
            onPress={props.onToggleSelect}
          >
            <VenireGlyph
              name="check"
              size={15}
              color={() =>
                props.selecting
                  ? s().onSecondaryContainer
                  : s().onSurfaceVariant
              }
            />
          </ButtonGroupItem>
        ) : null}
        {props.showScopedSearch && props.onScopedSearch ? (
          <ButtonGroupItem
            accessibilityLabel="画师内搜索"
            onPress={props.onScopedSearch}
          >
            <VenireGlyph
              name="search"
              size={15}
              color={() => s().onSurfaceVariant}
            />
          </ButtonGroupItem>
        ) : null}
        {props.onOpenRelated ? (
          <ButtonGroupItem
            accessibilityLabel="相关画师"
            onPress={props.onOpenRelated}
          >
            <VenireGlyph
              name="sparkle"
              size={15}
              color={() => s().onSurfaceVariant}
            />
          </ButtonGroupItem>
        ) : null}
        {props.onOpenExternal ? (
          <ButtonGroupItem
            accessibilityLabel="在浏览器中打开"
            onPress={props.onOpenExternal}
          >
            <VenireGlyph
              name="openExternal"
              size={15}
              color={() => s().onSurfaceVariant}
            />
          </ButtonGroupItem>
        ) : null}
        {props.onToggleFollow ? (
          <ButtonGroupItem
            selected={Boolean(props.isFollowing)}
            accessibilityLabel={props.isFollowing ? "取消关注" : "关注画师"}
            onPress={props.onToggleFollow}
          >
            <VenireGlyph
              name={props.isFollowing ? "check" : "person"}
              size={15}
              color={() =>
                props.isFollowing
                  ? s().onSecondaryContainer
                  : s().onSurfaceVariant
              }
            />
          </ButtonGroupItem>
        ) : null}
      </ButtonGroup>
    </View>
  );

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

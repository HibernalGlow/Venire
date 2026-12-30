// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_header.dart
import { Each, Image, Scroll, Text, View, type ImageAsset } from "nsh";
import { Button, Chip, IconButton } from "nsh-m3";
import { DetailGlyph } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors, type VenireDetailScheme } from "./detail_tokens";

export interface ArtistWorkspaceTabOption {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

export interface PtiloArtistWorkspaceHeaderProps {
  readonly artistName?: string;
  readonly artistSubtitle?: string;
  readonly avatar?: string | ImageAsset;
  readonly tabs?: readonly ArtistWorkspaceTabOption[];
  readonly activeTabId?: string;
  readonly isFollowing?: boolean;
  readonly showBack?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onBack?: () => void;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onToggleFollow?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenExternal?: () => void;
}

export function Tree__PtiloArtistWorkspaceHeaderExt__header(
  props: PtiloArtistWorkspaceHeaderProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const name = () => props.artistName?.trim() || "画师空间";
  const tabs = () => props.tabs ?? [];

  return (
    <View
      testID="ptilo_artist_workspace_header"
      class="flex-col w-full"
      style={{
        paddingHorizontal: 12,
        paddingVertical: 10,
        rowGap: 10,
        backgroundColor: detailHexAlpha(s().surfaceContainer, 0.9),
        borderBottomWidth: 1,
        borderBottomColor: detailHexAlpha(s().outlineVariant, 0.22),
      }}
    >
      {/* Top Row: Back + Avatar + Artist Name + Actions */}
      <View class="flex-row items-center justify-between" style={{ columnGap: 10 }}>
        <View class="flex-row items-center flex-1" style={{ columnGap: 8, minWidth: 0 }}>
          <If when={props.showBack !== false && props.onBack}>
            <IconButton
              accessibilityLabel="返回"
              variant="text"
              size="small"
              onPress={props.onBack}
            >
              <DetailGlyph name="back" size={18} color={s().onSurface} />
            </IconButton>
          </If>
          <View
            class="items-center justify-center rounded-full overflow-hidden"
            style={{
              width: 34,
              height: 34,
              flexShrink: 0,
              backgroundColor: s().primaryContainer,
              borderWidth: 1,
              borderColor: detailHexAlpha(s().primary, 0.28),
            }}
          >
            <If
              when={props.avatar}
              else={
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "bold",
                    color: s().onPrimaryContainer,
                  }}
                >
                  {(name()[0] ?? "A").toUpperCase()}
                </Text>
              }
            >
              {(src) => <Image src={src()} class="w-full h-full object-cover" />}
            </If>
          </View>
          <View class="flex-1" style={{ minWidth: 0, flexShrink: 1 }}>
            <Text
              numberOfLines={1}
              class="overflow-hidden"
              style={{
                fontSize: 15,
                fontWeight: "bold",
                lineHeight: 20,
                flexShrink: 1,
                color: s().onSurface,
              }}
            >
              {name()}
            </Text>
            <If when={props.artistSubtitle}>
              <Text
                numberOfLines={1}
                class="overflow-hidden"
                style={{
                  fontSize: 11,
                  lineHeight: 15,
                  flexShrink: 1,
                  color: s().onSurfaceVariant,
                }}
              >
                {props.artistSubtitle}
              </Text>
            </If>
          </View>
        </View>

        <View class="flex-row items-center" style={{ columnGap: 6, flexShrink: 0 }}>
          <If when={props.onRefresh}>
            <IconButton
              accessibilityLabel="刷新画师空间"
              variant="tonal"
              size="small"
              onPress={props.onRefresh}
            >
              <DetailGlyph name="refresh" size={16} color={s().onSurface} />
            </IconButton>
          </If>
          <If when={props.onOpenExternal}>
            <IconButton
              accessibilityLabel="打开外部主页"
              variant="tonal"
              size="small"
              onPress={props.onOpenExternal}
            >
              <DetailGlyph name="openExternal" size={16} color={s().onSurface} />
            </IconButton>
          </If>
          <If when={props.onToggleFollow}>
            <Button
              variant={props.isFollowing ? "tonal" : "filled"}
              size="small"
              accessibilityLabel={props.isFollowing ? "已关注" : "关注"}
              accessibilityState={{ selected: Boolean(props.isFollowing) }}
              label={props.isFollowing ? "已关注" : "关注"}
              onPress={props.onToggleFollow}
            />
          </If>
        </View>
      </View>

      {/* Tabs Strip */}
      <If when={tabs().length > 0}>
        <Scroll horizontal scrollbar={false}>
          <View class="flex-row items-center" style={{ columnGap: 6 }}>
            <Each
              of={tabs()}
              key={(item: ArtistWorkspaceTabOption, idx: number) => item.id || `tab_${idx}`}
            >
              {(tab) => {
                const labelText = () =>
                  tab().count !== undefined ? `${tab().label} ${tab().count}` : tab().label;
                return (
                  <Chip
                    variant="filter"
                    label={labelText()}
                    selected={props.activeTabId === tab().id}
                    accessibilityLabel={labelText()}
                    accessibilityState={{ selected: props.activeTabId === tab().id }}
                    onPress={() => props.onSelectTab?.(tab().id)}
                  />
                );
              }}
            </Each>
          </View>
        </Scroll>
      </If>
    </View>
  );
}

// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_platform_identities.dart

import { Each, Pressable, ScrollView, Show, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

const PLATFORM_DISPLAY_LABELS: Record<string, string> = {
  pixiv: "Pixiv",
  fanbox: "FANBOX",
  twitter: "X",
  x: "X",
  patreon: "Patreon",
  fantia: "Fantia",
  gumroad: "Gumroad",
  subscribestar: "SubscribeStar",
  kemono: "Kemono",
  coomer: "Coomer",
  danbooru: "Danbooru",
  gelbooru: "Gelbooru",
  yandere: "yande.re",
  konachan: "Konachan",
  booru: "Booru",
  bluesky: "Bluesky",
  misskey: "Misskey",
  mastodon: "Mastodon",
  skeb: "Skeb",
  booth: "BOOTH",
  dlsite: "DLsite",
  youtube: "YouTube",
  twitch: "Twitch",
  instagram: "Instagram",
  weibo: "微博",
  bilibili: "哔哩哔哩",
  lofter: "LOFTER",
  plurk: "Plurk",
  discord: "Discord",
  github: "GitHub",
  carrd: "Carrd",
  litlink: "lit.link",
  linktree: "Linktree",
  other: "其他平台",
};

function formatPlatformName(raw?: string): string {
  const value = (raw ?? "").trim();
  if (!value) return "未知平台";
  return PLATFORM_DISPLAY_LABELS[value.toLowerCase()] ?? value;
}

export interface PtiloArtistPlatformIdItem {
  readonly platform: string;
  readonly service?: string;
  readonly nativeId: string;
  readonly displayLabel?: string;
  readonly url?: string;
  readonly isActive?: boolean;
}

export interface PtiloArtistIdentitySnapshot {
  readonly bio?: string;
  readonly bioMarkdown?: string;
  readonly aliases?: readonly string[];
  readonly platformIds?: readonly PtiloArtistPlatformIdItem[];
}

export interface PtiloPixivJumpButtonProps {
  readonly pixivUserId?: string;
  readonly compact?: boolean;
  readonly onPress?: () => void;
}

export function PtiloPixivJumpButton(props: PtiloPixivJumpButtonProps) {
  const theme = useVenireExpressiveTheme();
  const uid = () => (props.pixivUserId ?? "").trim();
  const hasUid = () => /^\d+$/.test(uid());
  const label = () =>
    hasUid() ? `在 Pixiv 打开 (${uid()})` : "在 Pixiv 打开";

  return (
    <Show
      when={() => Boolean(props.compact)}
      fallback={
        <Pressable
          accessibilityLabel={label()}
          accessibilityState={{ disabled: !props.onPress }}
          onPress={() => props.onPress?.()}
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            maxWidth: "100%",
            flexShrink: 1,
            backgroundColor: hasUid()
              ? theme().scheme.primaryContainer
              : theme().scheme.surfaceContainerHigh,
          })}
        >
          <DetailGlyph
            name="openExternal"
            size={15}
            color={() =>
              hasUid()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
          <Text
            numberOfLines={1}
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              flexShrink: 1,
              color: hasUid()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant,
            })}
          >
            {label()}
          </Text>
        </Pressable>
      }
    >
      <Pressable
        accessibilityLabel={label()}
        accessibilityState={{ disabled: !props.onPress }}
        onPress={() => props.onPress?.()}
        style={() => ({
          width: 34,
          height: 34,
          borderRadius: 999,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: hasUid()
            ? theme().scheme.primaryContainer
            : theme().scheme.surfaceContainerHigh,
        })}
      >
        <DetailGlyph
          name="openExternal"
          size={16}
          color={() =>
            hasUid()
              ? theme().scheme.onPrimaryContainer
              : theme().scheme.onSurfaceVariant
          }
        />
      </Pressable>
    </Show>
  );
}

export interface PlatformIdentityChipProps {
  readonly item: PtiloArtistPlatformIdItem;
  readonly dense?: boolean;
  readonly onPress?: (item: PtiloArtistPlatformIdItem) => void;
  readonly onCopyId?: (item: PtiloArtistPlatformIdItem) => void;
}

export function PlatformIdentityChip(props: PlatformIdentityChipProps) {
  const theme = useVenireExpressiveTheme();
  const isActive = () => props.item.isActive !== false;
  const platformLabel = () => {
    const base = formatPlatformName(props.item.platform);
    if (props.item.service && props.item.service !== props.item.platform) {
      return `${base}/${formatPlatformName(props.item.service)}`;
    }
    return base;
  };
  const displayText = () => {
    const primary =
      props.item.displayLabel && props.item.displayLabel.length > 0
        ? props.item.displayLabel
        : props.item.nativeId;
    if (props.dense) {
      return `${platformLabel()} · ${primary}`;
    }
    const suffix = isActive() ? "" : "（已停用）";
    return `${platformLabel()} · ${props.item.nativeId}${suffix}`;
  };

  return (
    <View
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 999,
        maxWidth: "100%",
        flexShrink: 1,
        paddingHorizontal: props.dense ? 9 : 11,
        paddingVertical: props.dense ? 4 : 6,
        gap: 6,
        backgroundColor: isActive()
          ? theme().scheme.secondaryContainer
          : theme().scheme.surfaceContainerHigh,
      })}
    >
      <Pressable
        accessibilityLabel={`打开 ${displayText()}`}
        accessibilityState={{ disabled: !props.onPress }}
        onPress={() => props.onPress?.(props.item)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          minWidth: 0,
          flexShrink: 1,
        }}
      >
        <DetailGlyph
          name="openExternal"
          size={props.dense ? 12 : 14}
          color={() =>
            isActive()
              ? theme().scheme.onSecondaryContainer
              : theme().scheme.onSurfaceVariant
          }
        />
        <Text
          numberOfLines={1}
          style={() => ({
            fontSize: props.dense ? 11 : 12,
            fontWeight: "600",
            flexShrink: 1,
            color: isActive()
              ? theme().scheme.onSecondaryContainer
              : theme().scheme.onSurfaceVariant,
          })}
        >
          {displayText()}
        </Text>
      </Pressable>
      <Show when={() => !props.dense && Boolean(props.onCopyId)}>
        <Pressable
          accessibilityLabel={`复制 ${platformLabel()} ID ${props.item.nativeId}`}
          onPress={() => props.onCopyId?.(props.item)}
          style={{ padding: 2, borderRadius: 999, flexShrink: 0 }}
        >
          <DetailGlyph
            name="layers"
            size={13}
            color={() =>
              isActive()
                ? theme().scheme.onSecondaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
        </Pressable>
      </Show>
    </View>
  );
}

export interface PtiloArtistPlatformIdentityStripProps {
  readonly platformIds?: readonly PtiloArtistPlatformIdItem[];
  readonly onOpenIdentity?: (item: PtiloArtistPlatformIdItem) => void;
}

export function PtiloArtistPlatformIdentityStrip(
  props: PtiloArtistPlatformIdentityStripProps,
) {
  const preview = () => (props.platformIds ?? []).slice(0, 6);

  return (
    <Show when={() => preview().length > 0}>
      <ScrollView direction="horizontal">
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Each
            of={preview}
            key={(item, idx) => `${item.platform}:${item.nativeId}:${idx}`}
          >
            {(item) => (
              <PlatformIdentityChip
                item={item}
                dense={true}
                onPress={props.onOpenIdentity}
              />
            )}
          </Each>
        </View>
      </ScrollView>
    </Show>
  );
}

export interface PtiloArtistPlatformIdentitiesCardProps {
  readonly platformIds?: readonly PtiloArtistPlatformIdItem[];
  readonly resolvedPixivUserId?: string;
  readonly loading?: boolean;
  readonly showEmptyHint?: boolean;
  readonly onOpenPixiv?: () => void;
  readonly onOpenIdentity?: (item: PtiloArtistPlatformIdItem) => void;
  readonly onCopyId?: (item: PtiloArtistPlatformIdItem) => void;
}

export function PtiloArtistPlatformIdentitiesCard(
  props: PtiloArtistPlatformIdentitiesCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.platformIds ?? [];
  const shouldShow = () =>
    list().length > 0 || props.showEmptyHint !== false || Boolean(props.onOpenPixiv);

  return (
    <Show when={shouldShow}>
      <Card variant="outlined">
        <View style={{ padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text
              numberOfLines={1}
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 14,
                fontWeight: "800",
                color: theme().scheme.onSurface,
              })}
            >
              跨平台身份
            </Text>
            <Show when={() => Boolean(props.loading)}>
              <Badge count="加载中" />
            </Show>
            <Show when={() => Boolean(props.onOpenPixiv)}>
              <PtiloPixivJumpButton
                pixivUserId={props.resolvedPixivUserId}
                compact={true}
                onPress={props.onOpenPixiv}
              />
            </Show>
          </View>

          <Show
            when={() => list().length > 0}
            fallback={
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {props.loading ? "正在加载跨平台身份…" : "暂无已收集的跨平台身份 ID"}
              </Text>
            }
          >
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Each
                of={list}
                key={(item, idx) => `${item.platform}:${item.nativeId}:${idx}`}
              >
                {(item) => (
                  <PlatformIdentityChip
                    item={item}
                    dense={false}
                    onPress={props.onOpenIdentity}
                    onCopyId={props.onCopyId}
                  />
                )}
              </Each>
            </View>
          </Show>
        </View>
      </Card>
    </Show>
  );
}

export interface PtiloExternalArtistBioDetailProps {
  readonly artistId?: string;
  readonly displayName?: string;
  readonly identity?: PtiloArtistIdentitySnapshot | null;
  readonly loading?: boolean;
  readonly resolvedPixivUserId?: string;
  readonly onOpenPixiv?: () => void;
  readonly onOpenIdentity?: (item: PtiloArtistPlatformIdItem) => void;
  readonly onCopyId?: (item: PtiloArtistPlatformIdItem) => void;
}

export function PtiloExternalArtistBioDetail(
  props: PtiloExternalArtistBioDetailProps,
) {
  const theme = useVenireExpressiveTheme();
  const bio = () => {
    const md = (props.identity?.bioMarkdown ?? "").trim();
    if (md.length > 0) return md;
    return (props.identity?.bio ?? "").trim();
  };
  const aliases = () => props.identity?.aliases ?? [];

  return (
    <View style={{ width: "100%", maxWidth: 880, alignSelf: "center", gap: 10 }}>
      <Show when={() => bio().length > 0}>
        <Card variant="outlined">
          <View style={{ padding: 12, gap: 8 }}>
            <Text
              style={() => ({
                fontSize: 14,
                fontWeight: "800",
                color: theme().scheme.onSurface,
              })}
            >
              简介
            </Text>
            <Text
              style={() => ({
                fontSize: 13,
                lineHeight: 20,
                color: theme().scheme.onSurface,
              })}
            >
              {bio()}
            </Text>
          </View>
        </Card>
      </Show>

      <Show when={() => aliases().length > 0}>
        <Card variant="outlined">
          <View style={{ padding: 12, gap: 8 }}>
            <Text
              style={() => ({
                fontSize: 14,
                fontWeight: "800",
                color: theme().scheme.onSurface,
              })}
            >
              别名
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Each of={aliases} key={(alias, idx) => `${alias}:${idx}`}>
                {(alias) => (
                  <View
                    style={() => ({
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                      maxWidth: "100%",
                      backgroundColor: theme().scheme.secondaryContainer,
                    })}
                  >
                    <Text
                      numberOfLines={1}
                      style={() => ({
                        fontSize: 12,
                        fontWeight: "600",
                        flexShrink: 1,
                        color: theme().scheme.onSecondaryContainer,
                      })}
                    >
                      {alias}
                    </Text>
                  </View>
                )}
              </Each>
            </View>
          </View>
        </Card>
      </Show>

      <PtiloArtistPlatformIdentitiesCard
        platformIds={props.identity?.platformIds}
        resolvedPixivUserId={props.resolvedPixivUserId}
        loading={props.loading}
        onOpenPixiv={props.onOpenPixiv}
        onOpenIdentity={props.onOpenIdentity}
        onCopyId={props.onCopyId}
      />
    </View>
  );
}

export function Tree_PtiloPixivJumpButton_build(
  props: PtiloPixivJumpButtonProps,
) {
  return <PtiloPixivJumpButton {...props} />;
}

export function Tree_PtiloArtistPlatformIdentityStrip_build(
  props: PtiloArtistPlatformIdentityStripProps,
) {
  return <PtiloArtistPlatformIdentityStrip {...props} />;
}

export function Tree_PtiloArtistPlatformIdentitiesCard_build(
  props: PtiloArtistPlatformIdentitiesCardProps,
) {
  return <PtiloArtistPlatformIdentitiesCard {...props} />;
}

export function Tree_PtiloArtistPlatformIdentitiesCard__copyPlatformId(
  props: PlatformIdentityChipProps,
) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      accessibilityLabel={`复制 ${formatPlatformName(props.item.platform)} ID ${props.item.nativeId}`}
      onPress={() => props.onCopyId?.(props.item)}
      style={() => ({
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        maxWidth: "100%",
        flexShrink: 1,
        backgroundColor: theme().scheme.secondaryContainer,
      })}
    >
      <Text
        numberOfLines={1}
        style={() => ({
          fontSize: 12,
          fontWeight: "600",
          flexShrink: 1,
          color: theme().scheme.onSecondaryContainer,
        })}
      >
        {`复制 ${props.item.nativeId}`}
      </Text>
    </Pressable>
  );
}

export function Tree_PtiloExternalArtistBioDetail_build(
  props: PtiloExternalArtistBioDetailProps,
) {
  return <PtiloExternalArtistBioDetail {...props} />;
}

export function Tree__PlatformIdentityChip_build(
  props: PlatformIdentityChipProps,
) {
  return <PlatformIdentityChip {...props} />;
}

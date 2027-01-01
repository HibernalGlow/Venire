// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_profile.dart

import { Text, View, signal } from "nsh";
import { Badge, Card, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { detailHexAlpha } from "./detail_tokens";
import {
  PtiloArtistPlatformIdentitiesCard,
  PtiloExternalArtistBioDetail,
  type PtiloArtistIdentitySnapshot,
  type PtiloArtistPlatformIdItem,
} from "./ptilo_artist_platform_identities";

export interface PtiloArtistProfileData {
  readonly id: number;
  readonly name: string;
  readonly account?: string;
  readonly region?: string;
  readonly twitterAccount?: string;
  readonly webpage?: string;
  readonly comment?: string;
  readonly isPremium?: boolean;
  readonly totalIllusts?: number;
  readonly totalManga?: number;
  readonly totalNovels?: number;
  readonly totalFollowUsers?: number;
  readonly totalIllustBookmarksPublic?: number;
}

export interface PtiloArtistWorkspaceProfileProps {
  readonly profile?: PtiloArtistProfileData | null;
  readonly artistId?: string;
  readonly displayName?: string;
  readonly identity?: PtiloArtistIdentitySnapshot | null;
  readonly identityLoading?: boolean;
  readonly resolvedPixivUserId?: string;
  readonly showHeaderCard?: boolean;
  readonly isMuted?: boolean;
  readonly onOpenPixiv?: () => void;
  readonly onOpenIdentity?: (item: PtiloArtistPlatformIdItem) => void;
  readonly onCopyId?: (item: PtiloArtistPlatformIdItem) => void;
  readonly onToggleMute?: (nextMuted: boolean) => void;
}

export function PtiloArtistWorkspaceProfile(
  props: PtiloArtistWorkspaceProfileProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const bioExpanded = signal(false);

  const fields = () => {
    const p = props.profile;
    if (!p) return [];
    const list: { label: string; value: string }[] = [
      { label: "UID", value: String(p.id) },
    ];
    if (p.account && p.account.trim().length > 0) {
      list.push({ label: "账号", value: `@${p.account.trim()}` });
    }
    if (p.region && p.region.trim().length > 0) {
      list.push({ label: "地区", value: p.region.trim() });
    }
    if (p.twitterAccount && p.twitterAccount.trim().length > 0) {
      list.push({
        label: "X",
        value: `@${p.twitterAccount.trim().replace(/^@/, "")}`,
      });
    }
    if (p.webpage && p.webpage.trim().length > 0) {
      list.push({ label: "网站", value: p.webpage.trim() });
    }
    return list;
  };

  const metrics = () => {
    const p = props.profile;
    if (!p) return [];
    const list: { label: string; count: number; highlighted?: boolean }[] = [
      { label: "插画", count: p.totalIllusts ?? 0, highlighted: true },
    ];
    if ((p.totalManga ?? 0) > 0) {
      list.push({ label: "漫画", count: p.totalManga ?? 0 });
    }
    if ((p.totalNovels ?? 0) > 0) {
      list.push({ label: "小说", count: p.totalNovels ?? 0 });
    }
    list.push({ label: "关注", count: p.totalFollowUsers ?? 0 });
    list.push({ label: "收藏", count: p.totalIllustBookmarksPublic ?? 0 });
    return list;
  };

  if (!props.profile) {
    return (
      <PtiloExternalArtistBioDetail
        artistId={props.artistId}
        displayName={props.displayName}
        identity={props.identity}
        loading={props.identityLoading}
        resolvedPixivUserId={props.resolvedPixivUserId}
        onOpenPixiv={props.onOpenPixiv}
        onOpenIdentity={props.onOpenIdentity}
        onCopyId={props.onCopyId}
      />
    );
  }

  const bioText = () => (props.profile?.comment ?? "").trim();

  return (
    <View
      style={{
        width: "100%",
        maxWidth: 880,
        alignSelf: "center",
        paddingHorizontal: 12,
        paddingVertical: 6,
        gap: 10,
      }}
    >
      {props.showHeaderCard !== false ? (
        <Card variant="elevated" radius={20}>
          <View style={{ padding: 14, gap: 10 }}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 17,
                  fontWeight: "800",
                  color: c().onSurface,
                }}
              >
                {props.profile.name}
              </Text>
              {props.profile.isPremium ? <Badge label="Premium" /> : null}
            </View>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {props.profile.account
                ? `UID ${props.profile.id} · @${props.profile.account}`
                : `UID ${props.profile.id}`}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {metrics().map((m) => (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: m.highlighted
                      ? c().primaryContainer
                      : c().surfaceContainerHigh,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      color: m.highlighted
                        ? c().onPrimaryContainer
                        : c().onSurfaceVariant,
                    }}
                  >
                    {`${m.label} ${m.count}`}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </Card>
      ) : null}

      {/* Bio Bento Card */}
      {bioText().length > 0 ? (
        <View
          style={{
            borderRadius: 18,
            borderCurve: "continuous",
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: detailHexAlpha(c().outlineVariant, 0.35),
            padding: 14,
            gap: 8,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            简介
          </Text>
          <Text
            style={{
              ...(bioExpanded()
                ? {}
                : { numberOfLines: 6, textOverflow: "ellipsis" }),
              fontSize: 13,
              lineHeight: 20,
              color: c().onSurface,
            }}
          >
            {bioText()}
          </Text>
          {bioText().length > 180 || bioExpanded() ? (
            <View
              onPress={() => bioExpanded.set(!bioExpanded())}
              style={{ alignSelf: "flex-start", paddingVertical: 4 }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: c().primary,
                }}
              >
                {bioExpanded() ? "收起" : "展开全部"}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Basics Bento Card */}
      <View
        style={{
          borderRadius: 18,
          borderCurve: "continuous",
          backgroundColor: c().surfaceContainerLow,
          borderWidth: 1,
          borderColor: detailHexAlpha(c().outlineVariant, 0.35),
          padding: 14,
          gap: 10,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            基本信息
          </Text>
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: c().secondaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: c().onSecondaryContainer,
              }}
            >
              {String(fields().length)}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {fields().map((f) => (
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                borderCurve: "continuous",
                backgroundColor: c().surfaceContainerHigh,
                gap: 2,
              }}
            >
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                {f.label}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: c().onSurface,
                }}
              >
                {f.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Mute Switch Bento Card */}
      {props.onToggleMute ? (
        <View
          style={{
            borderRadius: 18,
            borderCurve: "continuous",
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: detailHexAlpha(c().outlineVariant, 0.35),
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: c().onSurface,
              }}
            >
              屏蔽此画师
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              在发现与推荐流中隐藏该画师作品
            </Text>
          </View>
          <Switch
            checked={Boolean(props.isMuted)}
            onChange={({checked}) => props.onToggleMute?.(checked)}
            accessibilityLabel="屏蔽此画师"
          />
        </View>
      ) : null}

      {/* Platform Identities Card */}
      {props.identity?.platformIds && props.identity.platformIds.length > 0 ? (
        <PtiloArtistPlatformIdentitiesCard
          platformIds={props.identity.platformIds}
          resolvedPixivUserId={props.resolvedPixivUserId}
          loading={props.identityLoading}
          showEmptyHint={false}
          onOpenPixiv={props.onOpenPixiv}
          onOpenIdentity={props.onOpenIdentity}
          onCopyId={props.onCopyId}
        />
      ) : null}
    </View>
  );
}

export function Tree__PtiloArtistWorkspaceProfileState_build(
  props: PtiloArtistWorkspaceProfileProps,
) {
  return <PtiloArtistWorkspaceProfile {...props} />;
}

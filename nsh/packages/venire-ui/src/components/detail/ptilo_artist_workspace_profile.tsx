// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_profile.dart

import { Show, Text, View, signal } from "nsh";
import { Badge, Card } from "nsh-m3";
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

  return (
    <Show
      when={() => Boolean(props.profile)}
      fallback={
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
      }
    >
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
        <Show when={() => props.showHeaderCard !== false}>
          <Card variant="elevated">
            <View style={{ padding: 14, gap: 10 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Text
                  style={() => ({
                    flex: 1,
                    fontSize: 17,
                    fontWeight: "800",
                    color: theme().scheme.onSurface,
                  })}
                >
                  {props.profile?.name ?? ""}
                </Text>
                <Show when={() => Boolean(props.profile?.isPremium)}>
                  <Badge count="Premium" />
                </Show>
              </View>
              <Text
                style={() => ({
                  fontSize: 12,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {props.profile?.account
                  ? `UID ${props.profile.id} · @${props.profile.account}`
                  : `UID ${props.profile?.id ?? ""}`}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {metrics().map((m) => (
                    <View
                      style={() => ({
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: m.highlighted
                          ? theme().scheme.primaryContainer
                          : theme().scheme.surfaceContainerHigh,
                      })}
                    >
                      <Text
                        style={() => ({
                          fontSize: 11,
                          fontWeight: "700",
                          color: m.highlighted
                            ? theme().scheme.onPrimaryContainer
                            : theme().scheme.onSurfaceVariant,
                        })}
                      >
                        {`${m.label} ${m.count}`}
                      </Text>
                    </View>
                ))}
              </View>
            </View>
          </Card>
        </Show>

        <Show when={() => Boolean((props.profile?.comment ?? "").trim())}>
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
                  ...(bioExpanded() ? {} : { maxLines: 6, textOverflow: "ellipsis" }),
                  fontSize: 13,
                  lineHeight: 20,
                  color: theme().scheme.onSurface,
                })}
              >
                {(props.profile?.comment ?? "").trim()}
              </Text>
              <Show
                when={() =>
                  (props.profile?.comment ?? "").trim().length > 180 ||
                  bioExpanded()
                }
              >
                <View
                  onClick={() => bioExpanded.set(!bioExpanded())}
                  style={{ cursor: "pointer", alignSelf: "flex-start", paddingVertical: 4 }}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "700",
                      color: theme().scheme.primary,
                    })}
                  >
                    {bioExpanded() ? "收起" : "展开全部"}
                  </Text>
                </View>
              </Show>
            </View>
          </Card>
        </Show>

        <Card variant="outlined">
          <View style={{ padding: 12, gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text
                style={() => ({
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "800",
                  color: theme().scheme.onSurface,
                })}
              >
                基本信息
              </Text>
              <Badge count={String(fields().length)} />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {fields().map((f) => (
                  <View
                    style={() => ({
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: theme().scheme.surfaceContainerHigh,
                      gap: 2,
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 11,
                        color: theme().scheme.onSurfaceVariant,
                      })}
                    >
                      {f.label}
                    </Text>
                    <Text
                      style={() => ({
                        fontSize: 13,
                        color: theme().scheme.onSurface,
                      })}
                    >
                      {f.value}
                    </Text>
                  </View>
              ))}
            </View>
          </View>
        </Card>

        <Show when={() => Boolean(props.onToggleMute)}>
          <Card variant="outlined">
            <View
              onClick={() => props.onToggleMute?.(!props.isMuted)}
              style={{
                cursor: "pointer",
                padding: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={() => ({
                    fontSize: 14,
                    fontWeight: "700",
                    color: theme().scheme.onSurface,
                  })}
                >
                  屏蔽此画师
                </Text>
                <Text
                  style={() => ({
                    fontSize: 12,
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  在发现与推荐流中隐藏该画师作品
                </Text>
              </View>
              <View
                style={() => ({
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: props.isMuted
                    ? detailHexAlpha(theme().scheme.error, theme().isDark ? 0.24 : 0.14)
                    : theme().scheme.surfaceContainerHigh,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: "700",
                    color: props.isMuted
                      ? (theme().isDark ? theme().scheme.error : theme().scheme.onSurface)
                      : theme().scheme.onSurfaceVariant,
                  })}
                >
                  {props.isMuted ? "已屏蔽" : "未屏蔽"}
                </Text>
              </View>
            </View>
          </Card>
        </Show>

        <Show
          when={() =>
            Boolean(
              props.identity?.platformIds &&
                props.identity.platformIds.length > 0,
            )
          }
        >
          <PtiloArtistPlatformIdentitiesCard
            platformIds={props.identity?.platformIds}
            resolvedPixivUserId={props.resolvedPixivUserId}
            loading={props.identityLoading}
            showEmptyHint={false}
            onOpenPixiv={props.onOpenPixiv}
            onOpenIdentity={props.onOpenIdentity}
            onCopyId={props.onCopyId}
          />
        </Show>
      </View>
    </Show>
  );
}

export function Tree__PtiloArtistWorkspaceProfileState_build(
  props: PtiloArtistWorkspaceProfileProps,
) {
  return <PtiloArtistWorkspaceProfile {...props} />;
}

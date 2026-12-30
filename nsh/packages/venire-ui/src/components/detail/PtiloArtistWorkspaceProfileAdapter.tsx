import { Image, signal, Text, View } from "nsh";
import { Button, Switch } from "nsh/base";
import type { JSX } from "nsh/jsx-runtime";
import type { VenireDetailScheme } from "./detail_tokens";
import {
  LaneBBentoSurface,
  LaneBGlyph,
  LaneBMiniPill,
  LaneBSectionHeader,
} from "./DetailLaneBPrimitives";

export interface PtiloArtistProfileData {
  readonly id: number;
  readonly name: string;
  readonly account: string;
  readonly comment: string;
  readonly region: string;
  readonly twitterAccount: string;
  readonly webpage: string;
  readonly avatarUrl: string;
  readonly backgroundImageUrl: string;
  readonly isPremium: boolean;
  readonly totalIllusts: number;
  readonly totalManga: number;
  readonly totalNovels: number;
  readonly totalFollowUsers: number;
  readonly totalIllustBookmarksPublic: number;
}

/** Exact port of `fields` (`ptilo_artist_workspace_profile.dart:59-69`). */
export function buildArtistProfileFields(
  profile: PtiloArtistProfileData,
): readonly (readonly [string, string])[] {
  const fields: [string, string][] = [["UID", String(profile.id)]];
  if (profile.account.trim().length > 0) {
    fields.push(["账号", `@${profile.account}`]);
  }
  if (profile.region.trim().length > 0) {
    fields.push(["地区", profile.region]);
  }
  if (profile.twitterAccount.trim().length > 0) {
    fields.push(["X", `@${profile.twitterAccount.replace(/^@/, "")}`]);
  }
  if (profile.webpage.trim().length > 0) {
    fields.push(["网站", profile.webpage]);
  }
  return fields;
}

/** Exact port of `metrics` (`ptilo_artist_workspace_profile.dart:70-76`). */
export function buildArtistProfileMetrics(
  profile: PtiloArtistProfileData,
): readonly { readonly label: string; readonly count: number; readonly highlighted: boolean }[] {
  const metrics: { label: string; count: number; highlighted: boolean }[] = [
    { label: "插画", count: profile.totalIllusts, highlighted: true },
  ];
  if (profile.totalManga > 0) {
    metrics.push({ label: "漫画", count: profile.totalManga, highlighted: false });
  }
  if (profile.totalNovels > 0) {
    metrics.push({ label: "小说", count: profile.totalNovels, highlighted: false });
  }
  metrics.push({ label: "关注", count: profile.totalFollowUsers, highlighted: false });
  metrics.push({
    label: "公开收藏",
    count: profile.totalIllustBookmarksPublic,
    highlighted: false,
  });
  return metrics;
}

/**
 * Independent NSH adapter for `_PtiloArtistWorkspaceProfile`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace_profile.dart:3-265`).
 */
export function PtiloArtistWorkspaceProfile(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly profile: () => PtiloArtistProfileData | null | undefined;
  readonly showHeaderCard?: () => boolean;
  readonly artistId?: () => string;
  readonly displayName?: () => string;
  readonly isLiveBackend?: () => boolean;
  readonly muted?: () => boolean;
  readonly muteDisabled?: () => boolean;
  readonly externalBioFallback?: JSX.Element;
  readonly onOpenPixiv?: () => void;
  readonly onToggleMute?: (nextMuted: boolean) => void;
}) {
  const bioExpanded = signal(false);

  const canExpandBio = (bio: string) =>
    bio.split("\n").length > 6 || bio.length > 220;

  return (
    <If
      when={props.profile() != null}
      else={
        <If
          when={props.externalBioFallback != null}
          else={
            <View testID="ptilo_artist_external_bio_fallback">
              <LaneBBentoSurface scheme={props.scheme}>
                <View style={{ flexDirection: "column", rowGap: 8 }}>
                  <LaneBSectionHeader
                    scheme={props.scheme}
                    title={() => (props.displayName?.() ?? "").trim() || "外部画师资料"}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 18,
                      color: props.scheme().onSurfaceVariant,
                      flexShrink: 1,
                      textOverflow: "ellipsis",
                    }}
                  >
                    {`画师编号：${(props.artistId?.() ?? "").trim() || "未知"}`}
                  </Text>
                  <If when={props.onOpenPixiv != null}>
                    <Button
                      testID="ptilo_artist_open_pixiv_btn"
                      accessibilityLabel="前往 Pixiv 查看该画师资料"
                      onPress={() => props.onOpenPixiv?.()}
                      style={{
                        alignSelf: "flex-start",
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: props.scheme().primaryContainer,
                        maxWidth: "100%",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          lineHeight: 16,
                          fontWeight: "700",
                          color: props.scheme().onPrimaryContainer,
                          flexShrink: 1,
                          textOverflow: "ellipsis",
                        }}
                      >
                        {"前往 Pixiv 查看"}
                      </Text>
                    </Button>
                  </If>
                </View>
              </LaneBBentoSurface>
            </View>
          }
        >
          {props.externalBioFallback}
        </If>
      }
    >
      <View
        style={{
          alignSelf: "center",
          width: "100%",
          maxWidth: 880,
          paddingHorizontal: 12,
          paddingVertical: 6,
          flexDirection: "column",
          alignItems: "stretch",
          rowGap: 10,
        }}
      >
        <If when={props.showHeaderCard?.() ?? true}>
          <LaneBBentoSurface scheme={props.scheme} radius={24} padding={14}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 20,
                  backgroundColor: props.scheme().primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                <If
                  when={(props.profile()?.avatarUrl ?? "").length > 0}
                  else={
                    <Text
                      style={{
                        fontSize: 22,
                        fontWeight: "800",
                        color: props.scheme().onPrimaryContainer,
                      }}
                    >
                      {(props.profile()?.name ?? "").slice(0, 1) || "画"}
                    </Text>
                  }
                >
                  <Image
                    src={props.profile()?.avatarUrl ?? ""}
                    style={{ width: 60, height: 60, objectFit: "cover" }}
                  />
                </If>
              </View>
              <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 4 }}>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    columnGap: 8,
                    rowGap: 4,
                  }}
                >
                  <Text
                    style={{
                      textOverflow: "ellipsis",
                      fontSize: 16,
                      lineHeight: 22,
                      fontWeight: "800",
                      color: props.scheme().onSurface,
                      flexShrink: 1,
                      minWidth: 0,
                    }}
                  >
                    {props.profile()?.name ?? ""}
                  </Text>
                  <If when={Boolean(props.profile()?.isPremium)}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        columnGap: 4,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 999,
                        backgroundColor: props.scheme().tertiaryContainer,
                        flexShrink: 0,
                      }}
                    >
                      <LaneBGlyph
                        name={() => "star"}
                        size={12}
                        filled={() => true}
                        color={() => props.scheme().onTertiaryContainer}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          lineHeight: 16,
                          fontWeight: "700",
                          color: props.scheme().onTertiaryContainer,
                        }}
                      >
                        {"高级会员"}
                      </Text>
                    </View>
                  </If>
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    color: props.scheme().onSurfaceVariant,
                    flexShrink: 1,
                    textOverflow: "ellipsis",
                  }}
                >
                  {(props.profile()?.account ?? "").trim().length === 0
                    ? `UID ${props.profile()?.id ?? 0}`
                    : `UID ${props.profile()?.id ?? 0} · @${props.profile()?.account ?? ""}`}
                </Text>
              </View>
            </View>
            <View style={{ height: 10 }} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <Each
                of={props.profile() ? buildArtistProfileMetrics(props.profile()!) : []}
                key={(m) => m.label}
              >
                {(metric) => (
                  <LaneBMiniPill
                    scheme={props.scheme}
                    label={() => `${metric().label} ${metric().count}`}
                    highlighted={() => metric().highlighted}
                  />
                )}
              </Each>
            </View>
          </LaneBBentoSurface>
        </If>

        <If when={(props.profile()?.comment ?? "").trim().length > 0}>
          <LaneBBentoSurface scheme={props.scheme}>
            <View style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 8 }}>
              <LaneBSectionHeader scheme={props.scheme} title={() => "简介"} />
              <Text
                style={{
                  textOverflow: bioExpanded() ? "clip" : "ellipsis",
                  fontSize: 13,
                  lineHeight: 20,
                  color: props.scheme().onSurface,
                  maxWidth: "100%",
                  flexShrink: 1,
                }}
              >
                {(props.profile()?.comment ?? "").trim()}
              </Text>
              <If when={canExpandBio((props.profile()?.comment ?? "").trim()) || bioExpanded()}>
                <Button
                  testID="ptilo_artist_bio_toggle_btn"
                  accessibilityLabel={bioExpanded() ? "收起画师简介" : "展开画师简介"}
                  accessibilityState={{ expanded: bioExpanded() }}
                  onPress={() => bioExpanded.set(!bioExpanded())}
                  style={{ paddingVertical: 2 }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 16,
                      fontWeight: "700",
                      color: props.scheme().primary,
                    }}
                  >
                    {bioExpanded() ? "收起" : "展开"}
                  </Text>
                </Button>
              </If>
            </View>
          </LaneBBentoSurface>
        </If>

        <LaneBBentoSurface scheme={props.scheme}>
          <View style={{ flexDirection: "column", rowGap: 8 }}>
            <LaneBSectionHeader
              scheme={props.scheme}
              title={() => "基本信息"}
              countText={() =>
                String(props.profile() ? buildArtistProfileFields(props.profile()!).length : 0)
              }
            />
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
              <Each
                of={props.profile() ? buildArtistProfileFields(props.profile()!) : []}
                key={(f) => f[0]}
              >
                {(field) => (
                  <View
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: props.scheme().surfaceContainerLow,
                      flexDirection: "column",
                      rowGap: 2,
                      maxWidth: "100%",
                      flexShrink: 1,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        lineHeight: 16,
                        color: props.scheme().onSurfaceVariant,
                        flexShrink: 1,
                      }}
                    >
                      {field()[0]}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 18,
                        color: props.scheme().onSurface,
                        flexShrink: 1,
                        textOverflow: "ellipsis",
                      }}
                    >
                      {field()[1]}
                    </Text>
                  </View>
                )}
              </Each>
            </View>
          </View>
        </LaneBBentoSurface>

        <If when={Boolean(props.isLiveBackend?.()) && (props.profile()?.id ?? 0) > 0}>
          <LaneBBentoSurface scheme={props.scheme} padding={0}>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 12,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 2 }}>
                <Text
                  style={{
                    fontSize: 14,
                    lineHeight: 20,
                    fontWeight: "600",
                    color: props.scheme().onSurface,
                    flexShrink: 1,
                  }}
                >
                  {"屏蔽该画师"}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    color: props.scheme().onSurfaceVariant,
                    flexShrink: 1,
                  }}
                >
                  {"屏蔽后在推荐与搜索中隐藏该画师的作品"}
                </Text>
              </View>
              <Switch
                testID="ptilo_artist_mute_switch"
                checked={Boolean(props.muted?.())}
                disabled={Boolean(props.muteDisabled?.())}
                accessibilityLabel="屏蔽该画师"
                accessibilityState={{
                  checked: Boolean(props.muted?.()),
                  disabled: Boolean(props.muteDisabled?.()),
                }}
                onChange={(e) => {
                  if (props.muteDisabled?.()) return;
                  props.onToggleMute?.(e.checked);
                }}
                trackStyle={{
                  width: 48,
                  height: 28,
                  borderRadius: 999,
                  backgroundColor: props.muted?.()
                    ? props.scheme().primary
                    : props.scheme().surfaceContainerHighest,
                  padding: 3,
                  justifyContent: "center",
                }}
                thumbStyle={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  backgroundColor: props.muted?.()
                    ? props.scheme().onPrimary
                    : props.scheme().outline,
                  translate: props.muted?.() ? "20px 0px" : "0px 0px",
                }}
              />
            </View>
          </LaneBBentoSurface>
        </If>
      </View>
    </If>
  );
}

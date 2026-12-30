import { ShaftRankContent } from "../src/ShaftRankContent";
/**
 * Secondary drill-down views for `PtiloDiscoverPage`:
 * Sub-channel feed view and Shaft rankings board view.
 */

import { Image, Scroll, Text, View } from "nsh";
import {
  Badge,
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  IconButton,
  Tab,
  Tabs,
  type ColorRole,
} from "nsh-m3";
import {
  deriveCoverTintedSurface,
  useVenireExpressiveTheme,
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  DiscoverIcon,
  PTILO_DISCOVER_CHANNELS,
  PTILO_DISCOVER_RANKING_PERIODS,
  PTILO_SHAFT_RANK_CHANNELS,
  useDiscoverSemanticPalette,
  type PtiloDiscoverChannel,
  type PtiloDiscoverMediaLens,
  type PtiloDiscoverRankingPeriod,
  type PtiloShaftArtistRankPreview,
  type PtiloShaftRankChannelId,
} from "./ptilo_discover_page_shared";

// ---------------------------------------------------------------------------
// Sub-Channel View (`ptilo_discover_sub_channel.dart` using `nsh-m3` Tabs / ButtonGroup / Chip)
// ---------------------------------------------------------------------------

export function DiscoverSubChannelView(props: {
  channel: PtiloDiscoverChannel;
  rankingPeriod: () => PtiloDiscoverRankingPeriod;
  mediaLens: () => PtiloDiscoverMediaLens;
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  compact: boolean;
  onBack: () => void;
  onSelectChannel: (ch: PtiloDiscoverChannel) => void;
  onSelectPeriod: (period: PtiloDiscoverRankingPeriod) => void;
  onSelectLens: (lens: PtiloDiscoverMediaLens) => void;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
}) {
  const p = useDiscoverSemanticPalette();
  const cols = props.compact ? 2 : 4;
  const activeChannelMeta = () =>
    PTILO_DISCOVER_CHANNELS.find((ch) => ch.id === props.channel);

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: p().canvas }}>
      <View
        class="flex-col"
        style={{
          paddingHorizontal: props.compact ? 14 : 20,
          paddingTop: 12,
          paddingBottom: 10,
          gap: 10,
        }}
      >
        <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
          <View class="flex-row items-center flex-1" style={{ gap: 8, minWidth: 0 }}>
            <View style={{ flexShrink: 0 }}>
              <IconButton
                testID="discover-subchannel-back"
                accessibilityLabel="返回发现"
                accessibilityState={{ disabled: false }}
                variant="tonal"
                size="small"
                onPress={props.onBack}
              >
                <DiscoverIcon name="back" size={18} />
              </IconButton>
            </View>

            <Scroll horizontal={true} class="flex-1">
              <Tabs variant="secondary" accessibilityLabel="发现频道">
                {PTILO_DISCOVER_CHANNELS.map((ch) => (
                  <Tab
                    label={ch.label}
                    accessibilityLabel={ch.label}
                    accessibilityState={{ selected: props.channel === ch.id }}
                    icon={<DiscoverIcon name={ch.glyph} size={15} />}
                    selected={props.channel === ch.id}
                    onPress={() => props.onSelectChannel(ch.id)}
                  />
                ))}
              </Tabs>
            </Scroll>
          </View>

          {!props.compact ? (
            <View style={{ flexShrink: 0 }}>
              <ButtonGroup variant="connected" size="extraSmall">
                {(
                  [
                    { id: "all", label: "全部" },
                    { id: "illust", label: "插画·漫画" },
                    { id: "novel", label: "小说" },
                  ] as const
                ).map((lens) => (
                  <ButtonGroupItem
                    label={lens.label}
                    accessibilityLabel={`筛选：${lens.label}`}
                    accessibilityState={{ selected: props.mediaLens() === lens.id }}
                    selected={props.mediaLens() === lens.id}
                    onPress={() => props.onSelectLens(lens.id)}
                  />
                ))}
              </ButtonGroup>
            </View>
          ) : null}
        </View>

        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          {props.channel === "ranking" ? (
            <Scroll horizontal={true} class="flex-1">
              <View class="flex-row items-center" style={{ gap: 6 }}>
                {PTILO_DISCOVER_RANKING_PERIODS.map((period) => (
                  <Chip
                    variant="filter"
                    accessibilityLabel={`榜单周期：${period.label}`}
                    accessibilityState={{ selected: props.rankingPeriod() === period.id }}
                    label={period.label}
                    selected={props.rankingPeriod() === period.id}
                    onPress={() => props.onSelectPeriod(period.id)}
                  />
                ))}
              </View>
            </Scroll>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: "600", color: p().onSurfaceVariant, minWidth: 0, flexShrink: 1 }}>
              {activeChannelMeta()?.label ?? "发现频道"}
            </Text>
          )}
          <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant, flexShrink: 0 }}>
            {`${props.items.length} 项作品`}
          </Text>
        </View>
      </View>

      <Scroll class="flex-1">
        {props.items.length === 0 ? (
          <View
            style={{
              paddingHorizontal: props.compact ? 14 : 20,
              paddingTop: 12,
              paddingBottom: 32,
            }}
          >
            <VenireSuperellipseSurface
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              fillColor={p().surfaceLow}
              borderColor={p().outlineHairline}
              borderWidth={1}
              class="flex-col items-center justify-center"
              style={{ paddingHorizontal: 20, paddingVertical: 32, gap: 10 }}
            >
              <DiscoverIcon name="compass" size={28} color="onSurfaceVariant" />
              <Text style={{ fontSize: 14.5, fontWeight: "800", color: p().onSurface }}>
                暂无符合条件的作品
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 18, color: p().onSurfaceVariant }}>
                {props.channel === "ranking"
                  ? "当前榜单周期或筛选条件下暂无数据，可尝试切换周期或频道。"
                  : "当前频道暂无可展示作品，可切换其他频道或稍后刷新重试。"}
              </Text>
              <View style={{ marginTop: 4 }}>
                <Chip
                  variant="assist"
                  accessibilityLabel="返回发现主页"
                  accessibilityState={{ disabled: false }}
                  label="返回发现主页"
                  onPress={props.onBack}
                />
              </View>
            </VenireSuperellipseSurface>
          </View>
        ) : (
          <View
            class="flex-row flex-wrap"
            style={{
              paddingHorizontal: props.compact ? 14 : 20,
              paddingBottom: 32,
              gap: 10,
            }}
          >
            {props.items.map((art, idx) => (
              <View
                role="button"
                accessibilityLabel={
                  props.channel === "ranking"
                    ? `第 ${idx + 1} 名：${art.title}，画师 ${art.artistName}`
                    : `${art.title}，画师 ${art.artistName}`
                }
                accessibilityState={{ disabled: !(props.onOpenReader ?? props.onOpenDetail) }}
                onPress={() => (props.onOpenReader ?? props.onOpenDetail)?.(art)}
                onLongPress={() => props.onOpenDetail?.(art)}
                style={{
                  width: props.compact ? "48%" : `${Math.floor(100 / cols) - 1}%`,
                  height: props.compact ? 210 : 250,
                }}
              >
                <VenireSuperellipseSurface
                  radius={VENIRE_SHAPE_TOKENS.large}
                  fillColor={p().surfaceContainer}
                  borderColor={p().outlineHairline}
                  borderWidth={1}
                  class="relative overflow-hidden w-full h-full"
                  style={{ borderRadius: VENIRE_SHAPE_TOKENS.large, overflow: "hidden" }}
                >
                  <Image src={art.cover} class="w-full h-full" style={{ objectFit: "cover" }} />
                  {props.channel === "ranking" ? (
                    <View class="absolute" style={{ top: 8, left: 8 }}>
                      <Badge
                        inline={true}
                        label={`#${idx + 1}`}
                        containerColor={idx === 0 ? "primary" : "inverseSurface"}
                        contentColor={idx === 0 ? "onPrimary" : "inverseOnSurface"}
                      />
                    </View>
                  ) : null}
                  <View
                    class="absolute left-0 right-0 bottom-0"
                    style={{
                      paddingHorizontal: 10,
                      paddingTop: 12,
                      paddingBottom: 9,
                      backgroundColor: p().surfaceHighest,
                      gap: 2,
                      minWidth: 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        lineHeight: 16,
                        fontWeight: "800",
                        color: p().onSurface,
                      }}
                    >
                      {art.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10.5,
                        lineHeight: 14,
                        fontWeight: "600",
                        color: p().onSurfaceVariant,
                      }}
                    >
                      {art.artistName}
                    </Text>
                  </View>
                </VenireSuperellipseSurface>
              </View>
            ))}
          </View>
        )}
      </Scroll>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Shaft Rankings Board View (`VenireSuperellipseSurface` + `deriveCoverTintedSurface`)
// ---------------------------------------------------------------------------

export function DiscoverShaftRankBoardView(props: {
  activeChannel: PtiloShaftRankChannelId;
  account?: () => number | null;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  artists: readonly PtiloShaftArtistRankPreview[];
  isDark: () => boolean;
  onBack: () => void;
  onSelectChannel: (ch: PtiloShaftRankChannelId) => void;
  onOpenArtist?: (id: string, name: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const p = useDiscoverSemanticPalette();
  const activeChannelMeta = () =>
    PTILO_SHAFT_RANK_CHANNELS.find((ch) => ch.id === props.activeChannel);
  const rankBadgeRoles = (rank: number): { container: ColorRole; content: ColorRole } => {
    if (rank === 1) return { container: "primary", content: "onPrimary" };
    if (rank === 2) return { container: "secondary", content: "onSecondary" };
    if (rank === 3) return { container: "tertiary", content: "onTertiary" };
    return { container: "secondaryContainer", content: "onSecondaryContainer" };
  };

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: p().canvas }}>
      <View class="flex-col" style={{ padding: 16, gap: 10 }}>
        <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
          <View class="flex-row items-center" style={{ gap: 10, minWidth: 0, flex: 1 }}>
            <View style={{ flexShrink: 0 }}>
              <IconButton
                testID="discover-shaft-back"
                accessibilityLabel="返回发现"
                accessibilityState={{ disabled: false }}
                variant="tonal"
                size="small"
                onPress={props.onBack}
              >
                <DiscoverIcon name="back" size={18} />
              </IconButton>
            </View>
            <View class="flex-col" style={{ gap: 1, minWidth: 0, flexShrink: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: "900", color: p().onSurface }}>
                Shaft 精选榜单
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant }}>
                {activeChannelMeta()?.subtitle}
              </Text>
            </View>
          </View>
        </View>
        <Scroll horizontal={true}>
          <View class="flex-row" style={{ gap: 6 }}>
            {PTILO_SHAFT_RANK_CHANNELS.map((ch) => (
              <Chip
                variant="filter"
                accessibilityLabel={`榜单频道：${ch.shortLabel}，${ch.subtitle}`}
                accessibilityState={{ selected: props.activeChannel === ch.id }}
                label={ch.shortLabel}
                selected={props.activeChannel === ch.id}
                onPress={() => props.onSelectChannel(ch.id)}
              />
            ))}
          </View>
        </Scroll>
      </View>

      <Scroll class="flex-1">
        {!activeChannelMeta()?.isArtistRank ? (
          <ShaftRankContent channel={props.activeChannel} account={props.account} onOpenArtist={props.onOpenArtist}
            onOpenDetail={props.onOpenDetail} onOpenReader={props.onOpenReader} />
        ) : props.artists.length === 0 ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}>
            <VenireSuperellipseSurface
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              fillColor={p().surfaceLow}
              borderColor={p().outlineHairline}
              borderWidth={1}
              class="flex-col items-center justify-center"
              style={{ paddingHorizontal: 20, paddingVertical: 32, gap: 10 }}
            >
              <DiscoverIcon name="leaderboard" size={28} color="onSurfaceVariant" />
              <Text style={{ fontSize: 14.5, fontWeight: "800", color: p().onSurface }}>
                当前榜单暂无画师数据
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 18, color: p().onSurfaceVariant }}>
                请尝试切换其他 Shaft 榜单频道，或返回发现页刷新内容。
              </Text>
              <View style={{ marginTop: 4 }}>
                <Chip
                  variant="assist"
                  accessibilityLabel="返回发现主页"
                  accessibilityState={{ disabled: false }}
                  label="返回发现主页"
                  onPress={props.onBack}
                />
              </View>
            </VenireSuperellipseSurface>
          </View>
        ) : (
          <View class="flex-col" style={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}>
            {props.artists.map((artist, idx) => {
              const rank = idx + 1;
              const roles = rankBadgeRoles(rank);
              const tint = deriveCoverTintedSurface({
                baseScheme: theme().colors,
                coverSeed: theme().isEnergy
                  ? theme().colors.surfaceContainerHigh
                  : (rank === 1 ? theme().colors.primary : theme().colors.secondary),
                isDark: props.isDark(),
                washFraction: theme().isEnergy ? 0 : 0.30,
              });
              return (
                <View
                  role="button"
                  accessibilityLabel={`第 ${rank} 名：${artist.name}，${artist.metricLabel}，共 ${artist.workCount} 作`}
                  accessibilityState={{ disabled: !props.onOpenArtist }}
                  onPress={() => props.onOpenArtist?.(String(artist.userId), artist.name)}
                >
                  <VenireSuperellipseSurface
                    radius={VENIRE_SHAPE_TOKENS.extraLarge}
                    fillColor={tint.surface}
                    borderColor={tint.borderColor}
                    borderWidth={1}
                    class="flex-col"
                    style={{ padding: 14, gap: 10 }}
                  >
                    <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
                      <View class="flex-row items-center" style={{ gap: 10, minWidth: 0, flex: 1 }}>
                        <View style={{ flexShrink: 0 }}>
                          <Badge
                            inline={true}
                            label={`#${rank}`}
                            containerColor={roles.container}
                            contentColor={roles.content}
                          />
                        </View>
                        <View class="flex-col" style={{ minWidth: 0, flexShrink: 1 }}>
                          <Text style={{ fontSize: 15, fontWeight: "800", color: tint.onSurface }}>
                            {artist.name}
                          </Text>
                          <Text style={{ fontSize: 11.5, color: tint.onSurfaceVariant }}>
                            {`@${artist.account}`}
                          </Text>
                        </View>
                      </View>
                      <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
                        <Badge
                          inline={true}
                          label={artist.metricLabel}
                          containerColor="primaryContainer"
                          contentColor="onPrimaryContainer"
                        />
                        <Badge
                          inline={true}
                          label={`${artist.workCount} 作`}
                          containerColor="surfaceContainerHigh"
                          contentColor="onSurfaceVariant"
                        />
                      </View>
                    </View>

                    {artist.covers.length > 0 ? (
                      <Scroll horizontal={true}>
                        <View class="flex-row" style={{ gap: 8 }}>
                          {artist.covers.map((c) => (
                            <View
                              style={{
                                width: 108,
                                height: 124,
                                borderRadius: VENIRE_SHAPE_TOKENS.medium,
                                backgroundColor: p().surfaceContainer,
                                overflow: "hidden",
                              }}
                            >
                              <Image
                                src={c}
                                style={{
                                  width: 108,
                                  height: 124,
                                  borderRadius: VENIRE_SHAPE_TOKENS.medium,
                                  objectFit: "cover",
                                }}
                              />
                            </View>
                          ))}
                        </View>
                      </Scroll>
                    ) : null}
                  </VenireSuperellipseSurface>
                </View>
              );
            })}
          </View>
        )}
      </Scroll>
    </View>
  );
}

import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { ShaftRankContent } from "../src/ShaftRankContent";
/**
 * Secondary drill-down views for `PtiloDiscoverPage`:
 * Sub-channel feed view and Shaft rankings board view.
 */

import { Image, Scroll, signal, Text, View } from "nsh";
import {
  PTILO_MASONRY_MAX_COLUMNS,
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_SPACING_DEFAULT,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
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
  loading?: boolean;
  error?: unknown;
  retry?: () => void;
  isDark: () => boolean;
  compact: boolean;
  viewportWidth?: number;
  cardMinWidthDp?: number;
  gridSpacing?: number;
  densityOffset?: number;
  onBack: () => void;
  onSelectChannel: (ch: PtiloDiscoverChannel) => void;
  onSelectPeriod: (period: PtiloDiscoverRankingPeriod) => void;
  onSelectLens: (lens: PtiloDiscoverMediaLens) => void;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
}) {
  const p = useDiscoverSemanticPalette();
  const material = SystemMaterial();
  const measuredWidth = signal(0);
  const padH = () => (props.compact ? 14 : 20);
  const spacing = () =>
    resolvePtiloGridSpacing(props.gridSpacing ?? PTILO_WATERFALL_SPACING_DEFAULT);
  const contentWidth = () => {
    const raw = measuredWidth() || props.viewportWidth || (props.compact ? 420 : 1200);
    return Math.max(240, raw - padH() * 2);
  };
  const cols = () =>
    Math.min(
      PTILO_MASONRY_MAX_COLUMNS,
      resolvePtiloWaterfallColumns({
        width: contentWidth(),
        layoutMode: "masonry",
        densityOffset: props.densityOffset ?? 0,
        cardMinWidthDp: props.cardMinWidthDp ?? PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
        spacing: spacing(),
      }),
    );
  const cardWidth = () => {
    const count = cols();
    return Math.max(120, Math.floor((contentWidth() - spacing() * (count - 1)) / count));
  };
  const cardHeight = () => Math.max(180, Math.min(280, Math.round(cardWidth() * 1.22)));
  const activeChannelMeta = () =>
    PTILO_DISCOVER_CHANNELS.find((ch) => ch.id === props.channel);

  return (
    <View
      class="flex-1 flex-col"
      style={{ backgroundColor: material.content(p().canvas) }}
      onLayout={(e) => {
        if (e.bounds.size.width > 0) measuredWidth.set(e.bounds.size.width);
      }}
    >
      <SiteTitle>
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
                  accessibilityLabel={tr("discover.back_a11y")}
                  accessibilityState={{ disabled: false }}
                  variant="tonal"
                  size="small"
                  onPress={props.onBack}
                >
                  <DiscoverIcon name="back" size={18} />
                </IconButton>
              </View>

              <Scroll horizontal={true} class="flex-1">
                <Tabs variant="secondary" accessibilityLabel={tr("discover.channels_a11y")}>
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
                      { id: "all", label: tr("common.all") },
                      { id: "illust", label: tr("recommend.lens_illust_manga") },
                      { id: "novel", label: tr("recommend.lens_novel") },
                    ] as const
                  ).map((lens) => (
                    <ButtonGroupItem
                      label={lens.label}
                      accessibilityLabel={tr("discover.filter_a11y", { label: lens.label })}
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
                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {PTILO_DISCOVER_RANKING_PERIODS.map((period) => (
                    <ButtonGroupItem
                      accessibilityLabel={tr("discover.period_a11y", { label: period.label })}
                      accessibilityState={{ selected: props.rankingPeriod() === period.id }}
                      label={period.label}
                      selected={props.rankingPeriod() === period.id}
                      onPress={() => props.onSelectPeriod(period.id)}
                    />
                  ))}
                </ButtonGroup>
              </Scroll>
            ) : (
              <Text style={{ fontSize: 12, fontWeight: "600", color: p().onSurfaceVariant, minWidth: 0, flexShrink: 1 }}>
                {activeChannelMeta()?.label ?? tr("discover.channel_fallback")}
              </Text>
            )}
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant, flexShrink: 0 }}>
              {tr("discover.items_count", { count: props.items.length })}
            </Text>
          </View>
        </View>
      </SiteTitle>
      <SiteScroll class="flex-1">
        {props.loading && !props.items.length ? <Text style={{padding: 20, color:p().onSurfaceVariant}}>{tr("board.loading")}</Text>
          : props.error ? <View class="p-[16px] gap-[8px]">
            <Text style={{color: p().onSurface}}>{String(props.error)}</Text>
            {props.retry ? <Chip variant="assist" label={tr("board.retry")} onPress={props.retry} /> : null}
          </View> : props.items.length === 0 ? (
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
                {tr("discover.sub_empty_title")}
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 18, color: p().onSurfaceVariant }}>
                {props.channel === "ranking"
                  ? tr("discover.sub_empty_ranking")
                  : tr("discover.sub_empty_channel")}
              </Text>
              <View style={{ marginTop: 4 }}>
                <Chip
                  variant="assist"
                  accessibilityLabel={tr("discover.back_home")}
                  accessibilityState={{ disabled: false }}
                  label={tr("discover.back_home")}
                  onPress={props.onBack}
                />
              </View>
            </VenireSuperellipseSurface>
          </View>
        ) : (
          <View
            class="flex-row flex-wrap"
            style={{
              paddingHorizontal: padH(),
              paddingBottom: 32,
              gap: spacing(),
            }}
          >
            {props.items.map((art, idx) => (
              <View
                role="button"
                accessibilityLabel={
                  props.channel === "ranking"
                    ? tr("discover.rank_artwork_a11y", { rank: idx + 1, title: art.title, artist: art.artistName })
                    : tr("discover.artwork_a11y", { title: art.title, artist: art.artistName })
                }
                accessibilityState={{ disabled: !(props.onOpenDetail ?? props.onOpenReader) }}
                onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(art)}
                onLongPress={props.onOpenDetail && props.onOpenReader ? () => props.onOpenReader?.(art) : undefined}
                style={{
                  width: cardWidth(),
                  height: cardHeight(),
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
                  <View
                    class="absolute flex-row items-center"
                    style={{ top: 8, left: 8, gap: 4 }}
                  >
                    {props.channel === "ranking" ? (
                      <Badge
                        inline={true}
                        label={`#${idx + 1}`}
                        containerColor={
                          idx === 0
                            ? "primary"
                            : idx === 1
                              ? "secondary"
                              : idx === 2
                                ? "tertiary"
                                : "inverseSurface"
                        }
                        contentColor={
                          idx === 0
                            ? "onPrimary"
                            : idx === 1
                              ? "onSecondary"
                              : idx === 2
                                ? "onTertiary"
                                : "inverseOnSurface"
                        }
                      />
                    ) : null}
                    {(art.pageCount ?? 1) > 1 ? (
                      <View
                        class="rounded-full"
                        style={{
                          paddingHorizontal: 7,
                          paddingVertical: 2.5,
                          backgroundColor: p().scrimPillBg,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "800", color: p().onScrim }}>
                          {`${art.pageCount}P`}
                        </Text>
                      </View>
                    ) : null}
                    {art.isAi ? (
                      <View
                        class="rounded-full"
                        style={{
                          paddingHorizontal: 7,
                          paddingVertical: 2.5,
                          backgroundColor: p().tealCardBg,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "800", color: p().tealCardFg }}>
                          AI
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View
                    class="absolute left-0 right-0 bottom-0"
                    style={{
                      paddingHorizontal: 10,
                      paddingTop: 10,
                      paddingBottom: 9,
                      backgroundColor: p().scrimBg,
                      gap: 2,
                      minWidth: 0,
                    }}
                  >
                    <Text
                      class="line-clamp-1"
                      style={{
                        fontSize: 12,
                        lineHeight: 16,
                        fontWeight: "800",
                        color: p().onScrim,
                      }}
                    >
                      {art.title}
                    </Text>
                    <Text
                      class="line-clamp-1"
                      style={{
                        fontSize: 10.5,
                        lineHeight: 14,
                        fontWeight: "600",
                        color: p().onScrimSub,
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
      </SiteScroll>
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
  const material = SystemMaterial();
  const activeChannelMeta = () =>
    PTILO_SHAFT_RANK_CHANNELS.find((ch) => ch.id === props.activeChannel);
  const rankBadgeRoles = (rank: number): { container: ColorRole; content: ColorRole } => {
    if (rank === 1) return { container: "primary", content: "onPrimary" };
    if (rank === 2) return { container: "secondary", content: "onSecondary" };
    if (rank === 3) return { container: "tertiary", content: "onTertiary" };
    return { container: "secondaryContainer", content: "onSecondaryContainer" };
  };

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: material.content(p().canvas) }}>
      <SiteTitle>
        <View class="flex-col" style={{ padding: 16, gap: 10 }}>
          <View class="flex-row items-center justify-between" style={{ gap: 10 }}>
            <View class="flex-row items-center" style={{ gap: 10, minWidth: 0, flex: 1 }}>
              <View style={{ flexShrink: 0 }}>
                <IconButton
                  testID="discover-shaft-back"
                  accessibilityLabel={tr("discover.back_a11y")}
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
                  {tr("discover.menu_shaft_ranks")}
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant }}>
                  {activeChannelMeta()?.subtitle}
                </Text>
              </View>
            </View>
          </View>
          <Scroll horizontal={true}>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {PTILO_SHAFT_RANK_CHANNELS.map((ch) => (
                <ButtonGroupItem
                  accessibilityLabel={tr("discover.shaft_board_channel_a11y", { label: ch.shortLabel, subtitle: ch.subtitle })}
                  accessibilityState={{ selected: props.activeChannel === ch.id }}
                  label={ch.shortLabel}
                  selected={props.activeChannel === ch.id}
                  onPress={() => props.onSelectChannel(ch.id)}
                />
              ))}
            </ButtonGroup>
          </Scroll>
        </View>
      </SiteTitle>
      <SiteScroll class="flex-1">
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
                {tr("discover.shaft_empty_title")}
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 18, color: p().onSurfaceVariant }}>
                {tr("discover.shaft_empty_body")}
              </Text>
              <View style={{ marginTop: 4 }}>
                <Chip
                  variant="assist"
                  accessibilityLabel={tr("discover.back_home")}
                  accessibilityState={{ disabled: false }}
                  label={tr("discover.back_home")}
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
                  accessibilityLabel={tr("discover.rank_artist_a11y", { rank, name: artist.name, metric: artist.metricLabel, count: artist.workCount })}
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
                          label={tr("discover.work_count_badge", { count: artist.workCount })}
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
      </SiteScroll>
    </View>
  );
}

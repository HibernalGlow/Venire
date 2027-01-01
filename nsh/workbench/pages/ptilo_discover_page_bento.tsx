/**
 * Primary Bento sections for `PtiloDiscoverPage`:
 * Hottest hero bento, Latest pulse strip, and Monthly curated bento.
 */

import { Image, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveCarousel } from "../../packages/venire-ui/src/components/carousel/VenireExpressiveCarousel";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import {
  DiscoverArtworkHeroTile,
  DiscoverIcon,
  DiscoverShapeBadge,
  useDiscoverSemanticPalette,
  WidgetEditHeader,
} from "./ptilo_discover_page_shared";

// ---------------------------------------------------------------------------
// Bento Section 1: 当前最热 (Batch 2 `VenireCoverTintedBentoCard`: Cookie12 + 0.30 tint + ButtonGroup)
// ---------------------------------------------------------------------------

function DiscoverInlineEmptyBody(props: {
  testID?: string;
  glyph: "fire" | "sparkle";
  title: string;
  hint: string;
  iconBoxBg: string;
  iconColor: string;
  titleColor: string;
  hintColor: string;
  onRefresh?: () => void;
}) {
  return (
    <View
      testID={props.testID}
      class="flex-1 flex-col items-center justify-center"
      style={{ paddingHorizontal: 14, paddingVertical: 8, gap: 6 }}
    >
      <View
        class="items-center justify-center"
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          borderCurve: "continuous",
          backgroundColor: props.iconBoxBg,
          marginBottom: 4,
        }}
      >
        <DiscoverIcon name={props.glyph} size={22} color={props.iconColor} />
      </View>
      <Text style={{ fontSize: 14, fontWeight: "800", color: props.titleColor, textAlign: "center" }}>
        {props.title}
      </Text>
      <Text style={{ fontSize: 12, color: props.hintColor, textAlign: "center" }}>
        {props.hint}
      </Text>
      {props.onRefresh ? (
        <View style={{ marginTop: 6 }}>
          <Button
            testID={props.testID ? `${props.testID}-refresh` : undefined}
            variant="tonal"
            size="small"
            label="刷新重试"
            leadingIcon={<DiscoverIcon name="refresh" size={15} />}
            onPress={props.onRefresh}
          />
        </View>
      ) : null}
    </View>
  );
}

export function DiscoverHottestHeroBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  compact: boolean;
  isEditing: boolean;
  isLoading?: () => boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenRanking: () => void;
  onRefresh?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const hero = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  if (!hero) {
    if (props.isLoading?.()) {
      return (
        <View testID="discover-hottest-skeleton" class="relative flex-col" style={{ height: props.height, gap: 8 }}>
          {props.isEditing ? <WidgetEditHeader title={tr("discover.hottest_now")} spanLabel="2×2" /> : null}
          <View class="flex-row flex-1" style={{ gap: props.compact ? 8 : 12, minHeight: 0 }}>
            <VenireSuperellipseSurface
              radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
              fillColor={p().surfaceContainer}
              borderColor={p().outlineHairline}
              borderWidth={1}
              class="flex-col justify-between"
              style={{ flex: 6, padding: 14 }}
            >
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <DiscoverShapeBadge size={30} shape="sunny" containerColor="primary" contentColor="onPrimary" label="#1" />
                <Text style={{ fontSize: 13, fontWeight: "800", color: p().onSurfaceVariant }}>
                  {tr("discover.hottest_now")}
                </Text>
              </View>
              <View style={{ gap: 6 }}>
                <View style={{ height: 14, width: "72%", borderRadius: 7, backgroundColor: p().surfaceHigh }} />
                <View style={{ height: 10, width: "46%", borderRadius: 5, backgroundColor: p().surfaceHigh }} />
              </View>
            </VenireSuperellipseSurface>
            <View class="flex-col" style={{ flex: 4, gap: props.compact ? 8 : 10 }}>
              <VenireSuperellipseSurface radius={VENIRE_SHAPE_TOKENS.large} fillColor={p().surfaceContainer} style={{ flex: 1 }} />
              <VenireSuperellipseSurface radius={VENIRE_SHAPE_TOKENS.large} fillColor={p().surfaceContainer} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      );
    }
    return (
      <View testID="discover-hottest-empty" class="relative flex-col" style={{ height: props.height, gap: 8 }}>
        {props.isEditing ? <WidgetEditHeader title={tr("discover.hottest_now")} spanLabel="2×2" /> : null}
        <VenireSuperellipseSurface
          radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
          fillColor={p().surfaceLow}
          borderColor={p().outlineHairline}
          borderWidth={1}
          class="flex-col flex-1"
          style={{ padding: 14, gap: 8 }}
        >
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <DiscoverShapeBadge
              size={30}
              shape="sunny"
              containerColor="primary"
              contentColor="onPrimary"
              glyph="fire"
            />
            <Text style={{ fontSize: 16, fontWeight: "900", color: p().onSurface }}>
              {tr("discover.hottest_now")}
            </Text>
          </View>
          <DiscoverInlineEmptyBody
            testID="discover-hottest-empty-body"
            glyph="fire"
            title="暂无当前最热作品"
            hint="请检查网络连接或账号状态后重试"
            iconBoxBg={p().surfaceHigh}
            iconColor={p().onSurfaceVariant}
            titleColor={p().onSurface}
            hintColor={p().onSurfaceVariant}
            onRefresh={props.onRefresh}
          />
        </VenireSuperellipseSurface>
      </View>
    );
  }

  const ctaH = props.compact ? 32 : 34;

  return (
    <View class="relative flex-col" style={{ height: props.height, gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.hottest_now")} spanLabel="2×2" /> : null}
      <View class="flex-row flex-1" style={{ gap: 8, minHeight: 0 }}>
        {/* Left #1 Hero full-bleed tile (flex 6, radius 26) matching Flutter `_DiscoverHottestHeroBento` */}
        <View class="flex-col" style={{ flex: 6, minWidth: 0, minHeight: 0 }}>
          <DiscoverArtworkHeroTile
            testID="discover-hot-hero-card"
            artwork={hero}
            radius={26}
            showArtist={true}
            onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(hero)}
            overlayTopLeft={
              <View class="flex-row items-center" style={{ gap: 6 }}>
                <DiscoverShapeBadge
                  size={34}
                  shape="sunny"
                  containerColor="primary"
                  contentColor="onPrimary"
                  label="#1"
                />
                <View
                  class="rounded-full"
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    backgroundColor: p().scrimPillBg,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "800", color: p().onScrim }}>
                    {tr("discover.hottest_now")}
                  </Text>
                </View>
              </View>
            }
          />
        </View>

        {/* Right #2 / #3 full-bleed sub-tiles + CTA pill (flex 4) */}
        <View class="flex-col" style={{ flex: 4, gap: 8, minWidth: 0, minHeight: 0 }}>
          {second ? (
            <DiscoverArtworkHeroTile
              testID="discover-hot-sub-card-2"
              artwork={second}
              radius={20}
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(second)}
              overlayTopLeft={
                <View
                  class="rounded-full"
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    backgroundColor: p().secondaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: "800", color: p().onSecondaryContainer }}>
                    #2
                  </Text>
                </View>
              }
            />
          ) : null}
          {third ? (
            <DiscoverArtworkHeroTile
              testID="discover-hot-sub-card-3"
              artwork={third}
              radius={20}
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(third)}
              overlayTopLeft={
                <View
                  class="rounded-full"
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    backgroundColor: p().tertiaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: "800", color: p().onTertiaryContainer }}>
                    #3
                  </Text>
                </View>
              }
            />
          ) : null}
          <View
            role="button"
            testID="discover-open-hot-ranking"
            accessibilityLabel={tr("discover.open_hot_ranking_a11y", { count: Math.max(30, props.items.length) })}
            accessibilityState={{ disabled: false }}
            onPress={props.onOpenRanking}
            class="flex-row items-center justify-center rounded-full"
            style={{
              height: ctaH,
              paddingHorizontal: 12,
              flexShrink: 0,
              backgroundColor: p().primaryContainer,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "800", color: p().onPrimaryContainer }}>
              {tr("discover.hot_ranking_cta", { count: Math.max(30, props.items.length) })}
            </Text>
            <DiscoverIcon name="chevronRight" size={14} color="onPrimaryContainer" />
          </View>
        </View>
      </View>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 3: 最新投稿 (`VenireSuperellipseSurface` + guarded teal pulse strip)
// ---------------------------------------------------------------------------

export function DiscoverLatestPulseStrip(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height?: number;
  compact: boolean;
  isEditing: boolean;
  bookmarkedIds: () => readonly string[];
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onToggleBookmark?: (id: string) => void;
  onOpenLatest: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const stripH = props.height ?? (props.compact ? 168 : 188);
  const pad = props.compact ? 10 : 12;
  const cardW = Math.max(116, Math.min(184, (stripH - pad * 2) * 0.82));

  return (
    <View class="flex-col" style={{ height: stripH, gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.channel_latest")} spanLabel="2×1" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().tealCardBg}
        class="flex-row overflow-hidden flex-1"
        style={{
          padding: pad,
          gap: props.compact ? 10 : 12,
          overflow: "hidden",
        }}
      >
        {/* Left Pulse Anchor Rail */}
        <View
          role="button"
          testID="discover-open-latest"
          accessibilityLabel={tr("discover.open_latest_a11y", { count: Math.max(30, props.items.length) })}
          accessibilityState={{ disabled: false }}
          onPress={props.onOpenLatest}
          class="flex-col justify-between shrink-0"
          style={{ width: props.compact ? 74 : 88, paddingVertical: 2, flexShrink: 0 }}
        >
          <DiscoverShapeBadge
            size={props.compact ? 34 : 38}
            shape="verySunny"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="sparkle"
          />
          <View class="flex-col" style={{ gap: 2 }}>
            <Text
              style={{
                fontSize: props.compact ? 28 : 32,
                fontWeight: "900",
                lineHeight: props.compact ? 30 : 34,
                color: p().tealCardFg,
              }}
            >
              {`${Math.max(30, props.items.length)}`}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "800",
                color: p().tealCardFg,
              }}
            >
              {tr("discover.latest_posts_cta")}
            </Text>
          </View>
        </View>

        {/* Right Horizontal Artwork Strip */}
        {props.items.length === 0 ? (
          <View
            class="items-center justify-center"
            style={{ minWidth: 180, paddingHorizontal: 14 }}
            accessibilityLabel={tr("discover.latest_empty_a11y")}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: p().tealCardFg }}>
              {tr("discover.latest_empty_hint")}
            </Text>
          </View>
        ) : (
          <View class="flex-1" style={{ minWidth: 0 }}>
            <VenireExpressiveCarousel testID="discover-latest-carousel" layout="uncontained" embedded
              count={props.items.length} itemExtent={cardW} radius={16}
              renderPage={i => {
                const art = props.items[i];
                const saved = props.bookmarkedIds().includes(art.id);
                const initial = Array.from(art.artistName)[0] ?? tr("discover.artist_initial_fallback");
                return (
                  <View
                    role="button"
                    accessibilityLabel={`${tr("discover.artwork_a11y", { title: art.title, artist: art.artistName })}${(art.pageCount ?? 1) > 1 ? tr("discover.artwork_pages_suffix", { count: art.pageCount }) : ""}${art.isAi ? tr("discover.artwork_ai_suffix") : ""}${saved ? tr("discover.artwork_saved_suffix") : ""}`}
                    accessibilityState={{ selected: saved }}
                    onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(art)}
                    onLongPress={() => props.onOpenReader?.(art)}
                    style={{ width: cardW, height: "100%" }}
                  >
                    <VenireSuperellipseSurface
                      radius={VENIRE_SHAPE_TOKENS.large}
                      fillColor={p().tealCardBg}
                      class="relative overflow-hidden h-full w-full"
                      style={{ borderRadius: VENIRE_SHAPE_TOKENS.large, overflow: "hidden" }}
                    >
                      <Image
                        src={art.cover}
                        class="w-full h-full"
                        style={{ objectFit: "cover" }}
                      />
                      <View
                        class="absolute flex-row items-center"
                        style={{ top: 8, left: 8, gap: 4 }}
                      >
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
                        class="absolute left-0 right-0 bottom-0 flex-col"
                        style={{
                          paddingLeft: 9,
                          paddingRight: 9,
                          paddingTop: 8,
                          paddingBottom: 7,
                          backgroundColor: p().scrimBg,
                          gap: 3,
                        }}
                      >
                        <Text
                          class="line-clamp-1"
                          style={{
                            fontSize: 11.5,
                            fontWeight: "800",
                            lineHeight: 15,
                            color: p().onScrim,
                          }}
                        >
                          {art.title}
                        </Text>
                        <View class="flex-row items-center justify-between" style={{ gap: 5 }}>
                          <View class="flex-row items-center flex-1" style={{ gap: 5, minWidth: 0 }}>
                            <View
                              class="rounded-full items-center justify-center shrink-0"
                              style={{
                                width: 17,
                                height: 17,
                                flexShrink: 0,
                                backgroundColor: p().primaryContainer,
                              }}
                            >
                              <Text style={{ fontSize: 9, fontWeight: "700", color: p().onPrimaryContainer }}>
                                {initial}
                              </Text>
                            </View>
                            <Text
                              class="line-clamp-1"
                              style={{
                                fontSize: 10.5,
                                lineHeight: 14,
                                color: p().onScrimSub,
                                fontWeight: "600",
                                minWidth: 0,
                                flexShrink: 1,
                              }}
                            >
                              {art.artistName}
                            </Text>
                          </View>
                          <View
                            role="button"
                            accessibilityLabel={saved ? tr("discover.unbookmark_item_a11y", { title: art.title }) : tr("discover.bookmark_item_a11y", { title: art.title })}
                            accessibilityState={{ selected: saved, disabled: !props.onToggleBookmark }}
                            onPress={() => props.onToggleBookmark?.(art.id)}
                            class="items-center justify-center shrink-0"
                            style={{ width: 22, height: 22, flexShrink: 0 }}
                          >
                            <DiscoverIcon
                              name="heart"
                              size={14}
                              color={saved ? p().error : p().onScrim}
                            />
                          </View>
                        </View>
                      </View>
                    </VenireSuperellipseSurface>
                  </View>
                );
              }} />
          </View>
        )}
      </VenireSuperellipseSurface>
    </View>
  );
}


// ---------------------------------------------------------------------------
// Bento Section 4: 本月收藏 (`VenireSuperellipseSurface` + guarded olive curated Bento)
// ---------------------------------------------------------------------------

export function DiscoverMonthlyCuratedBento(props: {
  items: readonly LivePtiloArtwork[];
  isDark: () => boolean;
  height: number;
  isEditing: boolean;
  isLoading?: () => boolean;
  onOpenDetail?: (art: LivePtiloArtwork) => void;
  onOpenReader?: (art: LivePtiloArtwork) => void;
  onOpenMonthly: () => void;
  onRefresh?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  const first = props.items[0];
  const second = props.items[1];
  const third = props.items[2];
  const isLoading = Boolean(props.isLoading?.());

  return (
    <View testID={first ? "discover-monthly-bento" : "discover-monthly-empty"} class="flex-col" style={{ height: props.height, gap: 8 }}>
      {props.isEditing ? <WidgetEditHeader title={tr("discover.monthly_bookmarks")} spanLabel="2×2" /> : null}
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLargeIncreased}
        fillColor={p().monthlyCardBg}
        class="flex-col flex-1"
        style={{
          padding: 16,
          gap: 12,
        }}
      >
        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          <View class="flex-row items-center" style={{ gap: 9, minWidth: 0, flexShrink: 1 }}>
            <View style={{ flexShrink: 0 }}>
              <DiscoverShapeBadge
                size={32}
                shape="cookie7Sided"
                containerColor="secondary"
                contentColor="onSecondary"
                glyph="sparkle"
              />
            </View>
            <Text style={{ fontSize: 19, fontWeight: "900", color: p().monthlyCardFg, minWidth: 0, flexShrink: 1 }}>
              {tr("discover.monthly_bookmarks")}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={first ? tr("discover.open_monthly_a11y", { count: Math.max(30, props.items.length) }) : "刷新本月收藏"}
            accessibilityState={{ disabled: false }}
            onPress={first ? props.onOpenMonthly : (props.onRefresh ?? props.onOpenMonthly)}
            class="flex-row items-center rounded-full"
            style={{
              paddingHorizontal: 13,
              paddingVertical: 5.5,
              flexShrink: 0,
              backgroundColor: p().surfaceHigh,
              gap: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "800", color: p().onSurface }}>
              {first
                ? tr("discover.monthly_count_pill", { count: Math.max(30, props.items.length) })
                : isLoading
                  ? "加载中…"
                  : "0 佳作"}
            </Text>
            <DiscoverIcon name={first ? "chevronRight" : "refresh"} size={12} color={p().onSurface} />
          </View>
        </View>

        {!first ? (
          isLoading ? (
            <View testID="discover-monthly-skeleton" class="flex-row flex-1" style={{ gap: 10 }}>
              <VenireSuperellipseSurface radius={VENIRE_SHAPE_TOKENS.extraLarge} fillColor={p().surfaceHigh} style={{ flex: 5 }} />
              <View class="flex-col" style={{ flex: 5, gap: 10 }}>
                <VenireSuperellipseSurface radius={VENIRE_SHAPE_TOKENS.large} fillColor={p().surfaceHigh} style={{ flex: 1 }} />
                <VenireSuperellipseSurface radius={VENIRE_SHAPE_TOKENS.large} fillColor={p().surfaceHigh} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <DiscoverInlineEmptyBody
              testID="discover-monthly-empty-body"
              glyph="sparkle"
              title="暂无本月收藏精选"
              hint="刷新后将同步 Pixiv 月榜佳作"
              iconBoxBg={p().surfaceHigh}
              iconColor={p().monthlyCardFg}
              titleColor={p().monthlyCardFg}
              hintColor={p().monthlyCardFg}
              onRefresh={props.onRefresh}
            />
          )
        ) : (
        <View class="flex-row flex-1" style={{ gap: 10 }}>
          <View style={{ flex: 5, minWidth: 0 }}>
            <DiscoverArtworkHeroTile
              artwork={first}
              radius={VENIRE_SHAPE_TOKENS.extraLarge}
              showArtist={true}
              onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(first)}
              overlayTopLeft={
                <View
                  class="flex-row items-center rounded-full"
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    backgroundColor: p().monthlyBadgeBg,
                    gap: 4,
                  }}
                >
                  <DiscoverIcon name="heart" size={11} color={p().monthlyBadgeFg} />
                  <Text style={{ fontSize: 11, fontWeight: "800", color: p().monthlyBadgeFg }}>
                    {`${first.bookmarkCount}`}
                  </Text>
                </View>
              }
            />
          </View>
          <View class="flex-col" style={{ flex: 5, gap: 8, minWidth: 0 }}>
            {second ? (
              <DiscoverArtworkHeroTile
                artwork={second}
                radius={18}
                onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(second)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: p().scrimPillBg,
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color={p().onScrim} />
                    <Text style={{ fontSize: 10.5, fontWeight: "800", color: p().onScrim }}>
                      {`${second.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
            {third ? (
              <DiscoverArtworkHeroTile
                artwork={third}
                radius={18}
                onPress={() => (props.onOpenDetail ?? props.onOpenReader)?.(third)}
                overlayTopLeft={
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      backgroundColor: p().scrimPillBg,
                      gap: 4,
                    }}
                  >
                    <DiscoverIcon name="heart" size={10} color={p().onScrim} />
                    <Text style={{ fontSize: 10.5, fontWeight: "800", color: p().onScrim }}>
                      {`${third.bookmarkCount}`}
                    </Text>
                  </View>
                }
              />
            ) : null}
          </View>
        </View>
        )}
      </VenireSuperellipseSurface>
    </View>
  );
}


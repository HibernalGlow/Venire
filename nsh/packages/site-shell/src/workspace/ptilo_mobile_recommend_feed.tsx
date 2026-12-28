// vendor/ptilo/flutter/lib/workspace/ptilo_mobile_recommend_feed.dart
import { Each, Scroll, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface MobileRecommendRankItem {
  readonly id: string;
  readonly title: string;
  readonly artistName?: string;
}

export interface MobileRecommendTagItem {
  readonly tag: string;
  readonly subtitle?: string;
}

export interface MobileRecommendArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistName?: string;
  readonly bookmarkCount?: number;
}

export interface PtiloMobileRecommendFeedProps {
  readonly brandTitle?: string;
  readonly rankingTitle?: string;
  readonly viewMoreLabel?: string;
  readonly loadMoreLabel?: string;
  readonly activeSegment?: number;
  readonly hasMore?: boolean;
  readonly loadingMore?: boolean;
  readonly rankItems?: readonly MobileRecommendRankItem[];
  readonly trendingTags?: readonly MobileRecommendTagItem[];
  readonly artworks?: readonly MobileRecommendArtworkItem[];
  readonly onChangeSegment?: (segment: number) => void;
  readonly onOpenRanking?: () => void;
  readonly onSelectTag?: (tag: string) => void;
  readonly onOpenDetail?: (id: string) => void;
  readonly onLoadMore?: () => void;
}

export function Tree__PtiloMobileRecommendFeed__buildMobileRecommendFeed(
  props: PtiloMobileRecommendFeedProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localSegment = signal<number>(props.activeSegment ?? 0);
  const seg = () => props.activeSegment ?? localSegment();
  const rankItems = () => (props.rankItems ?? []).slice(0, 6);
  const tags = () => props.trendingTags ?? [];
  const works = () => props.artworks ?? [];

  return (
    <Scroll class="flex-1">
      <View
        testID="ptilo_mobile_recommend_feed"
        style={{
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: 24,
          rowGap: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: 17,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            {props.brandTitle ?? "Ptilo"}
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              testID="mobile_rec_seg_recommend"
              label="推荐"
              selected={seg() === 0}
              onPress={() => {
                localSegment.set(0);
                props.onChangeSegment?.(0);
              }}
            />
            <ButtonGroupItem
              testID="mobile_rec_seg_tags"
              label="热门标签"
              selected={seg() === 1}
              onPress={() => {
                localSegment.set(1);
                props.onChangeSegment?.(1);
              }}
            />
          </ButtonGroup>
        </View>

        {seg() === 0 ? (
          <>
            <Card
              variant="filled"
              radius={20}
              containerColor="surfaceContainerLow"
            >
              <View style={{ padding: 12, rowGap: 8 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 6,
                  }}
                >
                  <VenireGlyph
                    name="sparkle"
                    size={14}
                    color={() => c().primary}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13.5,
                      fontWeight: "700",
                      color: c().onSurface,
                    }}
                  >
                    {props.rankingTitle ?? "今日排行榜"}
                  </Text>
                  <Button
                    testID="mobile_rec_view_more_ranking"
                    variant="text"
                    size="extraSmall"
                    label={props.viewMoreLabel ?? "查看更多"}
                    onPress={props.onOpenRanking}
                  />
                </View>

                {rankItems().length === 0 ? (
                  <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                    暂无榜单数据
                  </Text>
                ) : (
                  <Scroll horizontal>
                    <View style={{ flexDirection: "row", columnGap: 10 }}>
                      <Each
                        of={rankItems()}
                        key={(item, idx) => `rank-${item.id}-${idx}`}
                      >
                        {(item, idx) => (
                          <View
                            role="button"
                            testID={`mobile_rec_rank_${item().id}`}
                            onPress={() => props.onOpenDetail?.(item().id)}
                            style={{
                              width: 112,
                              padding: 10,
                              borderRadius: 16,
                              backgroundColor: c().surfaceContainerHigh,
                              rowGap: 6,
                            }}
                          >
                            <Badge
                              inline
                              label={`#${idx() + 1}`}
                              containerColor="primaryContainer"
                              contentColor="onPrimaryContainer"
                            />
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: "700",
                                color: c().onSurface,
                              }}
                            >
                              {item().title}
                            </Text>
                            {item().artistName ? (
                              <Text
                                style={{
                                  fontSize: 10.5,
                                  color: c().onSurfaceVariant,
                                }}
                              >
                                {item().artistName}
                              </Text>
                            ) : null}
                          </View>
                        )}
                      </Each>
                    </View>
                  </Scroll>
                )}
              </View>
            </Card>

            <View style={{ rowGap: 8 }}>
              <Each
                of={works()}
                key={(art) => `work-${art.id}`}
              >
                {(art) => (
                  <Card
                    variant="filled"
                    radius={16}
                    containerColor="surfaceContainer"
                  >
                    <View
                      role="button"
                      testID={`mobile_rec_work_${art().id}`}
                      onPress={() => props.onOpenDetail?.(art().id)}
                      style={{
                        padding: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        columnGap: 8,
                      }}
                    >
                      <View style={{ flex: 1, rowGap: 2 }}>
                        <Text
                          style={{
                            fontSize: 13.5,
                            fontWeight: "700",
                            color: c().onSurface,
                          }}
                        >
                          {art().title}
                        </Text>
                        {art().artistName ? (
                          <Text
                            style={{
                              fontSize: 11.5,
                              color: c().onSurfaceVariant,
                            }}
                          >
                            {art().artistName}
                          </Text>
                        ) : null}
                      </View>
                      {art().bookmarkCount !== undefined ? (
                        <Badge
                          inline
                          label={`♥ ${art().bookmarkCount}`}
                          containerColor="secondaryContainer"
                          contentColor="onSecondaryContainer"
                        />
                      ) : null}
                    </View>
                  </Card>
                )}
              </Each>
            </View>

            {props.hasMore ? (
              <View style={{ alignItems: "center", paddingTop: 6 }}>
                <Button
                  testID="mobile_rec_load_more"
                  variant="tonal"
                  size="small"
                  shape="round"
                  label={props.loadMoreLabel ?? "加载更多推荐作品"}
                  disabled={Boolean(props.loadingMore)}
                  onPress={props.onLoadMore}
                />
              </View>
            ) : null}
          </>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <Each of={tags()} key={(t) => `tag-${t.tag}`}>
              {(t) => (
                <View
                  role="button"
                  testID={`mobile_rec_tag_${t().tag}`}
                  onPress={() => props.onSelectTag?.(t().tag)}
                  style={{
                    width: "48%",
                    padding: 14,
                    borderRadius: 18,
                    backgroundColor: c().surfaceContainerHigh,
                    rowGap: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: c().onSurface,
                    }}
                  >
                    {`#${t().tag}`}
                  </Text>
                  {t().subtitle ? (
                    <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                      {t().subtitle}
                    </Text>
                  ) : null}
                </View>
              )}
            </Each>
          </View>
        )}
      </View>
    </Scroll>
  );
}

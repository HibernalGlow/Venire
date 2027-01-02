// vendor/ptilo/flutter/lib/features/dialogs/ptilo_unified_collection_filter_content.dart
// Complete unified local collection filter content (1:1 with Flutter `PtiloUnifiedFilter`).

import { Scroll, Text, View, effect, signal } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  IconButton,
  Switch,
  TextField,
} from "nsh-m3";
import type { PtiloArtistTagFacet } from "../detail/ptilo_artist_related_sheet";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { Tree__PtiloReactionFilterSectionState_build } from "../reactions/ptilo_reaction_filter_section";
import type { PtiloReactionKeepScope } from "../reactions/ptilo_reaction_models";
import type { PtiloReactionCatalogItem } from "../reactions/ptilo_reaction_store";
import { PtiloCollectionMultiSortCard } from "./PtiloCollectionMultiSortCard";
import {
  EMPTY_PTILO_UNIFIED_FILTER,
  countUnifiedFilterActive,
  type PtiloUnifiedFilter,
} from "./ptilo_unified_filter_model";

export {
  Tree__UnifiedFilterContentState_build,
  Tree__UnifiedFilterContentState_build_bentoCard,
  Tree__UnifiedFilterContentState_build_tonalPillRow,
  type FilterOptionItem,
  type UnifiedFilterContentProps,
} from "./ptilo_unified_collection_filter_legacy";

const BOOKMARK_PRESETS = new Set(["50", "100", "300", "1000"]);
const USERS_OPTIONS = [
  { id: "none", label: "不限" },
  { id: "1000", label: "1k" },
  { id: "5000", label: "5k" },
  { id: "10000", label: "10k" },
  { id: "50000", label: "50k" },
  { id: "100000", label: "100k" },
] as const;

const BOOKMARK_TIER_OPTIONS = [
  { id: "none", label: "不限" },
  { id: "50", label: "50+" },
  { id: "100", label: "100+" },
  { id: "300", label: "300+" },
  { id: "1000", label: "1000+" },
  { id: "custom", label: "自定义" },
] as const;

const TIME_OPTIONS = [
  { id: "all", label: "不限" },
  { id: "24h", label: "24h" },
  { id: "7d", label: "1周" },
  { id: "1m", label: "1月" },
  { id: "6m", label: "半年" },
  { id: "1y", label: "1年" },
  { id: "custom", label: "指定" },
] as const;

const RATIO_OPTIONS = [
  { id: "landscape", label: "横图" },
  { id: "portrait", label: "竖图" },
  { id: "square", label: "方形" },
] as const;

const RESOLUTION_OPTIONS = [
  { id: "gt3000", label: "≥ 3000px" },
  { id: "1k_3k", label: "1k~3k" },
  { id: "le999", label: "≤ 999px" },
] as const;

const WORK_TYPE_OPTIONS = [
  { id: "all", label: "全部" },
  { id: "illust_ugoira", label: "插画+动图" },
  { id: "illust", label: "插画" },
  { id: "ugoira", label: "动图" },
  { id: "manga", label: "漫画" },
  { id: "novel", label: "小说" },
] as const;

const RATING_PRESETS = [
  { id: "all", label: "不限", min: null as number | null },
  { id: "7", label: "≥7.0", min: 7.0 },
  { id: "8", label: "≥8.0", min: 8.0 },
  { id: "9", label: "≥9.0", min: 9.0 },
] as const;

function parsePosInt(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  const v = Math.trunc(n);
  return v > 0 ? v : null;
}

function parseRatingInput(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
}

export interface PtiloUnifiedCollectionFilterContentProps {
  readonly open?: boolean;
  readonly compact?: boolean;
  readonly initialFilter: PtiloUnifiedFilter;
  readonly title?: string;
  readonly subtitle?: string;
  readonly totalCount?: number;
  readonly tagFacets?: readonly PtiloArtistTagFacet[];
  readonly reactionCatalog?: readonly PtiloReactionCatalogItem[];
  readonly focusQuery?: boolean;
  readonly onDismiss: () => void;
  readonly onApply: (next: PtiloUnifiedFilter) => void;
}

export function PtiloUnifiedCollectionFilterContent(
  props: PtiloUnifiedCollectionFilterContentProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const isCustomBm = (f: PtiloUnifiedFilter) =>
    f.maxBookmarks !== null ||
    (f.minBookmarks !== null && !BOOKMARK_PRESETS.has(String(f.minBookmarks)));
  const isCustomDate = (f: PtiloUnifiedFilter) =>
    f.timeRange === "custom" ||
    Boolean(f.startDate?.trim()) ||
    Boolean(f.endDate?.trim());

  const draft = signal<PtiloUnifiedFilter>(props.initialFilter);
  const queryText = signal(props.initialFilter.query);
  const showCustomBookmarks = signal(isCustomBm(props.initialFilter));
  const minBmText = signal(props.initialFilter.minBookmarks ? String(props.initialFilter.minBookmarks) : "");
  const maxBmText = signal(props.initialFilter.maxBookmarks ? String(props.initialFilter.maxBookmarks) : "");
  const showCustomDates = signal(isCustomDate(props.initialFilter));
  const startDateText = signal(props.initialFilter.startDate ?? "");
  const endDateText = signal(props.initialFilter.endDate ?? "");
  const minRatingText = signal(
    props.initialFilter.reactionFilter.minRating !== null
      ? String(props.initialFilter.reactionFilter.minRating)
      : "",
  );
  const maxRatingText = signal(
    props.initialFilter.reactionFilter.maxRating !== null
      ? String(props.initialFilter.reactionFilter.maxRating)
      : "",
  );
  const mobileTab = signal<"left" | "right">("left");

  const syncFromFilter = (f: PtiloUnifiedFilter) => {
    draft.set(f);
    queryText.set(f.query);
    showCustomBookmarks.set(isCustomBm(f));
    minBmText.set(f.minBookmarks ? String(f.minBookmarks) : "");
    maxBmText.set(f.maxBookmarks ? String(f.maxBookmarks) : "");
    showCustomDates.set(isCustomDate(f));
    startDateText.set(f.startDate ?? "");
    endDateText.set(f.endDate ?? "");
    minRatingText.set(
      f.reactionFilter.minRating !== null ? String(f.reactionFilter.minRating) : "",
    );
    maxRatingText.set(
      f.reactionFilter.maxRating !== null ? String(f.reactionFilter.maxRating) : "",
    );
  };

  let queryRef: import("nsh").ViewRef | null = null;
  let focusPending = Boolean(props.open && props.focusQuery);
  const focusQueryOnce = () => {
    if (!focusPending || !queryRef) return;
    focusPending = false;
    queryRef.focus();
  };
  let wasOpen = Boolean(props.open);
  effect(() => {
    if (props.open === undefined) return;
    const isOpen = Boolean(props.open);
    if (isOpen && !wasOpen) {
      syncFromFilter(props.initialFilter);
      focusPending = Boolean(props.focusQuery);
      focusQueryOnce();
    }
    if (!isOpen) focusPending = false;
    wasOpen = isOpen;
  });

  const updateDraft = (patch: Partial<PtiloUnifiedFilter>) => {
    draft.set({ ...draft(), ...patch });
  };
  const updateReaction = (patch: Partial<PtiloUnifiedFilter["reactionFilter"]>) => {
    const cur = draft();
    draft.set({ ...cur, reactionFilter: { ...cur.reactionFilter, ...patch } });
  };

  const activeCount = () => countUnifiedFilterActive(draft());
  const headerTitle = () =>
    props.title?.trim() ? `${props.title.trim()} · 集合筛选` : "集合筛选";
  const facets = () => (props.tagFacets ?? []).slice(0, 24);
  const minBmKey = () =>
    showCustomBookmarks()
      ? "custom"
      : draft().minBookmarks === null
        ? "none"
        : String(draft().minBookmarks);
  const timeKey = () => (showCustomDates() ? "custom" : draft().timeRange);

  const resetAll = () => {
    syncFromFilter(EMPTY_PTILO_UNIFIED_FILTER);
  };

  const renderSectionCard = (title: string, subtitle: string | undefined, children: import("nsh").JSX.Element) => (
    <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
      <View class="p-[12px] gap-[9px]">
        <View class="flex-row items-center justify-between gap-[8px]">
          <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
            {title}
          </Text>
          {subtitle ? (
            <Text class="text-[10.5px]" style={{ color: c().onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {children}
      </View>
    </Card>
  );

  const renderSwitchRow = (
    title: string,
    subtitle: string,
    checked: boolean,
    onChange: (next: boolean) => void,
  ) => (
    <View
      class="rounded-[16px] px-[12px] py-[9px] flex-row items-center justify-between gap-[10px]"
      style={{ backgroundColor: c().surfaceContainerHigh }}
    >
      <View class="gap-[2px] flex-1" style={{ minWidth: 0 }}>
        <Text class="text-[12.5px] font-bold" style={{ color: c().onSurface }}>
          {title}
        </Text>
        <Text class="text-[10.5px]" style={{ color: c().onSurfaceVariant }}>
          {subtitle}
        </Text>
      </View>
      <View style={{ flexShrink: 0 }} accessibilityState={{ checked }}>
        <Switch
          checked={checked}
          icons={true}
          accessibilityLabel={title}
          onChange={(e) => onChange(e.checked)}
        />
      </View>
    </View>
  );

  const renderLeftCol = () => {
    const activeTagLower = (draft().tag ?? "").trim().toLowerCase();
    return (
      <View class="flex-1 gap-[10px]" style={{ minWidth: 0 }}>
        {facets().length > 0
          ? renderSectionCard(
              "标签筛选",
              activeTagLower ? "点击清除" : `${facets().length} 个高频标签`,
              <View class="flex-row flex-wrap gap-[6px]">
                <Chip
                  variant="filter"
                  label="全部"
                  selected={activeTagLower.length === 0}
                  onPress={() => updateDraft({ tag: null })}
                />
                {facets().map((facet) => {
                  const selected = activeTagLower === facet.name.toLowerCase();
                  const label = facet.translatedName?.trim()
                    ? `#${facet.translatedName.trim()} (${facet.count})`
                    : `#${facet.name} (${facet.count})`;
                  return (
                    <Chip
                      variant="filter"
                      label={label}
                      selected={selected}
                      onPress={() => updateDraft({ tag: selected ? null : facet.name })}
                    />
                  );
                })}
              </View>,
            )
          : null}

        <PtiloCollectionMultiSortCard
          rules={draft().sortRules}
          formulaWeights={draft().formulaWeights}
          onRulesChanged={(sortRules) => updateDraft({ sortRules, sort: "default" })}
          onFormulaWeightsChanged={(formulaWeights) => updateDraft({ formulaWeights })}
        />

        {renderSectionCard(
          "users入り 热度门槛",
          "本地即时计算",
          <View class="gap-[9px]">
            <View class="flex-row flex-wrap gap-[6px]">
              {USERS_OPTIONS.map((opt) => (
                <Chip
                  variant="filter"
                  label={opt.label}
                  selected={draft().usersThreshold === opt.id}
                  onPress={() => updateDraft({ usersThreshold: opt.id })}
                />
              ))}
            </View>
            <Divider />
            <Text class="text-[12px] font-extrabold" style={{ color: c().onSurface }}>
              收藏数区间
            </Text>
            <View class="flex-row flex-wrap gap-[6px]">
              {BOOKMARK_TIER_OPTIONS.map((opt) => (
                <Chip
                  variant="filter"
                  label={opt.label}
                  selected={minBmKey() === opt.id}
                  onPress={() => {
                    if (opt.id === "custom") {
                      showCustomBookmarks.set(true);
                      return;
                    }
                    showCustomBookmarks.set(false);
                    maxBmText.set("");
                    if (opt.id === "none") {
                      minBmText.set("");
                      updateDraft({ minBookmarks: null, maxBookmarks: null });
                    } else {
                      minBmText.set(opt.id);
                      updateDraft({ minBookmarks: Number(opt.id), maxBookmarks: null });
                    }
                  }}
                />
              ))}
            </View>
            {showCustomBookmarks() ? (
              <View class="flex-row items-center gap-[8px]">
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    testID="ptilo_filter_min_bookmarks_input"
                    variant="outlined"
                    value={minBmText()}
                    placeholder="最低收藏"
                    onChange={(e) => {
                      minBmText.set(e.value);
                      updateDraft({ minBookmarks: parsePosInt(e.value) });
                    }}
                  />
                </View>
                <Text style={{ color: c().onSurfaceVariant }}>~</Text>
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    testID="ptilo_filter_max_bookmarks_input"
                    variant="outlined"
                    value={maxBmText()}
                    placeholder="最高收藏"
                    onChange={(e) => {
                      maxBmText.set(e.value);
                      updateDraft({ maxBookmarks: parsePosInt(e.value) });
                    }}
                  />
                </View>
              </View>
            ) : null}
          </View>,
        )}

        {renderSectionCard(
          "投稿时间",
          timeKey() === "custom" ? "YYYY-MM-DD" : "快捷区间",
          <View class="gap-[8px]">
            <View class="flex-row flex-wrap gap-[6px]">
              {TIME_OPTIONS.map((opt) => (
                <Chip
                  variant="filter"
                  label={opt.label}
                  selected={timeKey() === opt.id}
                  onPress={() => {
                    if (opt.id === "custom") {
                      showCustomDates.set(true);
                      updateDraft({ timeRange: "custom" });
                      return;
                    }
                    showCustomDates.set(false);
                    startDateText.set("");
                    endDateText.set("");
                    updateDraft({ timeRange: opt.id, startDate: null, endDate: null });
                  }}
                />
              ))}
            </View>
            {showCustomDates() ? (
              <View class="flex-row items-center gap-[8px]">
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    testID="ptilo_filter_start_date_input"
                    variant="outlined"
                    value={startDateText()}
                    placeholder="开始 YYYY-MM-DD"
                    onChange={(e) => {
                      startDateText.set(e.value);
                      updateDraft({
                        timeRange: "custom",
                        startDate: e.value.trim() || null,
                      });
                    }}
                  />
                </View>
                <Text style={{ color: c().onSurfaceVariant }}>~</Text>
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    testID="ptilo_filter_end_date_input"
                    variant="outlined"
                    value={endDateText()}
                    placeholder="结束 YYYY-MM-DD"
                    onChange={(e) => {
                      endDateText.set(e.value);
                      updateDraft({
                        timeRange: "custom",
                        endDate: e.value.trim() || null,
                      });
                    }}
                  />
                </View>
                <Button
                  variant="text"
                  size="extraSmall"
                  label="清空"
                  onPress={() => {
                    showCustomDates.set(false);
                    startDateText.set("");
                    endDateText.set("");
                    updateDraft({ timeRange: "all", startDate: null, endDate: null });
                  }}
                />
              </View>
            ) : null}
          </View>,
        )}
      </View>
    );
  };

  const renderRightCol = () => {
    const rf = () => draft().reactionFilter;
    const isPresetActive = (minVal: number | null) =>
      rf().maxRating === null &&
      ((minVal === null && rf().minRating === null) ||
        (minVal !== null && rf().minRating === minVal));

    return (
      <View class="flex-1 gap-[10px]" style={{ minWidth: 0 }}>
        {renderSectionCard(
          "画幅与清晰度",
          undefined,
          <View class="gap-[8px]">
            <View class="flex-row flex-wrap gap-[6px]">
              {RATIO_OPTIONS.map((opt) => {
                const selected = draft().ratioPattern === opt.id;
                return (
                  <Chip
                    variant="filter"
                    label={opt.label}
                    selected={selected}
                    onPress={() =>
                      updateDraft({ ratioPattern: selected ? "all" : opt.id })
                    }
                  />
                );
              })}
            </View>
            <View class="flex-row flex-wrap gap-[6px]">
              {RESOLUTION_OPTIONS.map((opt) => {
                const selected = draft().resolutionBucket === opt.id;
                return (
                  <Chip
                    variant="filter"
                    label={opt.label}
                    selected={selected}
                    onPress={() =>
                      updateDraft({ resolutionBucket: selected ? "all" : opt.id })
                    }
                  />
                );
              })}
            </View>
          </View>,
        )}

        {renderSectionCard(
          "作品类别与分级",
          undefined,
          <View class="gap-[9px]">
            <View class="flex-row flex-wrap gap-[6px]">
              {WORK_TYPE_OPTIONS.map((opt) => (
                <Chip
                  variant="filter"
                  label={opt.label}
                  selected={draft().workType === opt.id}
                  onPress={() => updateDraft({ workType: opt.id })}
                />
              ))}
            </View>
            <Divider />
            <Text class="text-[12px] font-extrabold" style={{ color: c().onSurface }}>
              内容分级与 AI
            </Text>
            <View class="flex-row flex-wrap gap-[6px]">
              <Chip
                variant="filter"
                label="屏蔽 AI"
                selected={draft().aiMode === "hide_ai"}
                onPress={() =>
                  updateDraft({
                    aiMode: draft().aiMode === "hide_ai" ? "all" : "hide_ai",
                  })
                }
              />
              <Chip
                variant="filter"
                label="仅看 AI"
                selected={draft().aiMode === "only_ai"}
                onPress={() =>
                  updateDraft({
                    aiMode: draft().aiMode === "only_ai" ? "all" : "only_ai",
                  })
                }
              />
              <Chip
                variant="filter"
                label="全年龄"
                selected={draft().r18Mode === "safe"}
                onPress={() =>
                  updateDraft({
                    r18Mode: draft().r18Mode === "safe" ? "all" : "safe",
                  })
                }
              />
              <Chip
                variant="filter"
                label="仅 R-18"
                selected={draft().r18Mode === "r18"}
                onPress={() =>
                  updateDraft({
                    r18Mode: draft().r18Mode === "r18" ? "all" : "r18",
                  })
                }
              />
            </View>
          </View>,
        )}

        <View class="gap-[8px]">
          {renderSwitchRow(
            "过滤已收藏作品",
            "隐藏已加入收藏夹的作品",
            draft().hideBookmarked,
            (hideBookmarked) => updateDraft({ hideBookmarked }),
          )}
          {renderSwitchRow(
            "应用屏蔽规则",
            "按已屏蔽标签、画师与作品过滤当前集合",
            draft().applyMutes,
            (applyMutes) => updateDraft({ applyMutes }),
          )}
        </View>

        <View class="gap-[8px]">
          <Tree__PtiloReactionFilterSectionState_build
            catalog={props.reactionCatalog ?? []}
            keepScope={
              (rf().keepScope === "kept_only"
                ? "all"
                : rf().keepScope) as PtiloReactionKeepScope
            }
            ratingScope={rf().ratingScope}
            artworkEmojiIds={rf().artworkEmojiIds}
            artworkMatchMode={rf().artworkMatchMode}
            artistEmojiIds={rf().artistEmojiIds}
            artistMatchMode={rf().artistMatchMode}
            onChangeKeepScope={(keepScope) => updateReaction({ keepScope })}
            onChangeRatingScope={(ratingScope) => updateReaction({ ratingScope })}
            onChangeArtworkEmojiIds={(artworkEmojiIds) =>
              updateReaction({ artworkEmojiIds })
            }
            onChangeArtworkMatchMode={(artworkMatchMode) =>
              updateReaction({ artworkMatchMode })
            }
            onChangeArtistEmojiIds={(artistEmojiIds) =>
              updateReaction({ artistEmojiIds })
            }
            onChangeArtistMatchMode={(artistMatchMode) =>
              updateReaction({ artistMatchMode })
            }
            onReset={() => {
              minRatingText.set("");
              maxRatingText.set("");
              updateReaction({
                artworkEmojiIds: [],
                artworkMatchMode: "any",
                artistEmojiIds: [],
                artistMatchMode: "any",
                keepScope: "all",
                ratingScope: "all",
                minRating: null,
                maxRating: null,
              });
            }}
          />

          {renderSectionCard(
            "暂存与评分区间",
            "0.0 ~ 10.0",
            <View class="gap-[8px]">
              <View class="flex-row flex-wrap gap-[6px]">
                <Chip
                  variant="filter"
                  label="仅看已暂存"
                  selected={rf().keepScope === "kept_only"}
                  onPress={() =>
                    updateReaction({
                      keepScope: rf().keepScope === "kept_only" ? "all" : "kept_only",
                    })
                  }
                />
                {RATING_PRESETS.map((preset) => (
                  <Chip
                    variant="filter"
                    label={preset.label}
                    selected={isPresetActive(preset.min)}
                    onPress={() => {
                      minRatingText.set(preset.min !== null ? String(preset.min) : "");
                      maxRatingText.set("");
                      updateReaction({ minRating: preset.min, maxRating: null });
                    }}
                  />
                ))}
              </View>
              <View class="flex-row items-center gap-[8px]">
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    variant="outlined"
                    value={minRatingText()}
                    placeholder="最低评分"
                    onChange={(e) => {
                      minRatingText.set(e.value);
                      updateReaction({ minRating: parseRatingInput(e.value) });
                    }}
                  />
                </View>
                <Text style={{ color: c().onSurfaceVariant }}>~</Text>
                <View class="flex-1" style={{ minWidth: 0 }}>
                  <TextField
                    variant="outlined"
                    value={maxRatingText()}
                    placeholder="最高评分"
                    onChange={(e) => {
                      maxRatingText.set(e.value);
                      updateReaction({ maxRating: parseRatingInput(e.value) });
                    }}
                  />
                </View>
              </View>
            </View>,
          )}
        </View>
      </View>
    );
  };

  return (
    <View class="gap-[10px]" style={{ width: "100%" }}>
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row flex-wrap items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
          <Text class="text-[17px] font-extrabold" style={{ color: c().onSurface }}>
            {headerTitle()}
          </Text>
          <View
            class="px-[9px] py-[2px] rounded-full"
            style={{
              backgroundColor:
                activeCount() > 0 ? c().primaryContainer : c().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] font-bold"
              style={{
                color:
                  activeCount() > 0 ? c().onPrimaryContainer : c().onSurfaceVariant,
              }}
            >
              {activeCount() > 0 ? `已开 ${activeCount()} 项` : "未启用筛选"}
            </Text>
          </View>
          {props.totalCount !== undefined ? (
            <Text class="text-[11px]" style={{ color: c().onSurfaceVariant }}>
              {`共 ${props.totalCount} 项`}
            </Text>
          ) : null}
        </View>
        <IconButton
          variant="tonal"
          size={30}
          accessibilityLabel="关闭集合筛选"
          onPress={props.onDismiss}
        >
          <VenireGlyph name="close" size={14} color={() => c().onSurfaceVariant} />
        </IconButton>
      </View>

      {props.subtitle?.trim() ? (
        <Text class="text-[11.5px]" style={{ color: c().onSurfaceVariant }}>
          {props.subtitle.trim()}
        </Text>
      ) : null}

      <View
        class="flex-row items-center gap-[6px] rounded-[16px]"
        style={
          props.focusQuery
            ? {
                padding: 3,
                borderWidth: 1.5,
                borderColor: c().primary,
                backgroundColor: c().surfaceContainerLow,
              }
            : undefined
        }
      >
        <View class="flex-1" style={{ minWidth: 0 }}>
          <TextField
            testID="ptilo_collection_filter_query_input"
            ref={node => { queryRef = node; }}
            onLayout={focusQueryOnce}
            returnKeyType="search"
            onSubmit={event => {
              props.onApply({ ...draft(), query: event.value });
              props.onDismiss();
            }}
            variant="outlined"
            value={queryText()}
            placeholder="集合内检索（支持标签、标题、排除 -tag、OR 组合）"
            onChange={(e) => {
              queryText.set(e.value);
              updateDraft({ query: e.value });
            }}
          />
        </View>
        {queryText().length > 0 ? (
          <IconButton
            variant="text"
            size={30}
            accessibilityLabel="清空检索关键词"
            onPress={() => {
              queryText.set("");
              updateDraft({ query: "" });
            }}
          >
            <VenireGlyph name="close" size={14} color={() => c().onSurfaceVariant} />
          </IconButton>
        ) : null}
      </View>

      {props.compact ? (
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          <ButtonGroupItem
            label="热度与时间"
            selected={mobileTab() === "left"}
            onPress={() => mobileTab.set("left")}
          />
          <ButtonGroupItem
            label="画质与净化"
            selected={mobileTab() === "right"}
            onPress={() => mobileTab.set("right")}
          />
        </ButtonGroup>
      ) : null}

      <Scroll style={{ maxHeight: props.compact ? 420 : 500 }}>
        {props.compact ? (
          mobileTab() === "left" ? renderLeftCol() : renderRightCol()
        ) : (
          <View class="flex-row gap-[12px]" style={{ alignItems: "flex-start" }}>
            {renderLeftCol()}
            {renderRightCol()}
          </View>
        )}
      </Scroll>

      <Divider />

      <View class="flex-row items-center justify-between gap-[8px]">
        <Button
          testID="ptilo_collection_filter_reset_btn"
          variant="text"
          size="small"
          label="重置"
          disabled={activeCount() === 0}
          accessibilityLabel="重置全部筛选条件"
          onPress={resetAll}
        />
        <View class="flex-row items-center gap-[8px]">
          <Button
            variant="tonal"
            size="small"
            label="关闭"
            onPress={props.onDismiss}
          />
          <Button
            testID="ptilo_collection_filter_apply_btn"
            variant="filled"
            size="small"
            label="应用筛选"
            accessibilityLabel="应用集合筛选条件"
            onPress={() => {
              props.onDismiss();
              props.onApply(draft());
            }}
          />
        </View>
      </View>
    </View>
  );
}

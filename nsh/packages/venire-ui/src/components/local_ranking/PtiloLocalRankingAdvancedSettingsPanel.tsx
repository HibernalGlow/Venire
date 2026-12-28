/**
 * Advanced Local Ranking (local capture) settings panel.
 *
 * Reuses `nsh-m3@0.3.3` primitives (`Button`, `Card`, `Chip`, `Divider`,
 * `IconButton`, `Switch`) and semantic colors from `useVenireExpressiveTheme()`.
 * Zero hardcoded colors; zero DOM/Node APIs.
 *
 * Covers all 7 advanced capture setting sections:
 * 1. 数据源范围 (sourceScope)
 * 2. 时间窗 (timeWindow)
 * 3. 排序权重 (rankingWeights)
 * 4. 去重与过滤 (dedupAndFilter)
 * 5. 并发与节流 (concurrencyThrottle)
 * 6. 重试与退避 (retryPolicy)
 * 7. 结果上限 (resultLimits)
 */

import { Each, Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Button, Card, Chip, Divider, IconButton, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  type PtiloLocalRankingConfig,
} from "./PtiloLocalRankingSettingsModel";
import {
  ADVANCED_BOUNDS,
  DEFAULT_ADVANCED_SETTINGS,
  DEFAULT_SOURCE_OPTIONS,
  VALID_MEDIA_TYPES,
  VALID_TIME_WINDOW_PRESETS,
  clampBound,
  computeWeightRatios,
  normalizeAdvancedSettings,
  stepBound,
  toCollectionConfigPatch,
  validateAdvancedSettings,
  type MediaTypeFilter,
  type NumericBound,
  type PtiloLocalRankingAdvancedSettings,
  type TimeWindowPreset,
} from "./PtiloLocalRankingAdvancedSettingsModel";

export interface PtiloLocalRankingAdvancedSettingsPanelProps {
  readonly presetName?: string;
  readonly initialSettings?: Partial<PtiloLocalRankingAdvancedSettings>;
  readonly baseCollectionConfig?: PtiloLocalRankingConfig;
  readonly availableSources?: readonly string[];
  readonly onChange?: (settings: PtiloLocalRankingAdvancedSettings) => void;
  readonly onPatchConfig?: (patch: PtiloLocalRankingConfig) => void;
  readonly onSave?: (
    settings: PtiloLocalRankingAdvancedSettings,
    collectionConfigPatch: PtiloLocalRankingConfig,
  ) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

const TIME_PRESET_LABELS: Readonly<Record<TimeWindowPreset, string>> = {
  all: "全部",
  "24h": "24小时",
  "7d": "7天",
  "1m": "1个月",
  "6m": "6个月",
  "1y": "1年",
  custom: "自定义",
};

const MEDIA_TYPE_LABELS: Readonly<Record<MediaTypeFilter, string>> = {
  all: "全部",
  illust: "插画",
  manga: "漫画",
  ugoira: "动图",
};

export function PtiloLocalRankingAdvancedSettingsPanel(
  props: PtiloLocalRankingAdvancedSettingsPanelProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const sources = props.availableSources ?? DEFAULT_SOURCE_OPTIONS;
  const baseConfig = props.baseCollectionConfig ?? DEFAULT_LOCAL_RANKING_CONFIG;

  const draft = signal<PtiloLocalRankingAdvancedSettings>(
    normalizeAdvancedSettings(props.initialSettings as Record<string, unknown> | undefined),
  );

  const issues = () => validateAdvancedSettings(draft());
  const hasErrors = () => issues().some((i) => i.severity === "error");
  const weightRatios = () => computeWeightRatios(draft().rankingWeights);

  const commit = (next: PtiloLocalRankingAdvancedSettings) => {
    draft.set(next);
    props.onChange?.(next);
    props.onPatchConfig?.(toCollectionConfigPatch(next, baseConfig));
  };

  const toggleSource = (sourceId: string) => {
    const cur = draft().sourceScope.sourceIds;
    const exists = cur.includes(sourceId);
    const nextIds = exists
      ? cur.length > 1
        ? cur.filter((s) => s !== sourceId)
        : cur
      : [...cur, sourceId];
    commit({
      ...draft(),
      sourceScope: { ...draft().sourceScope, sourceIds: nextIds },
    });
  };

  const renderSectionTitle = (title: string, subtitle?: string) => (
    <View style={{ rowGap: 2 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: colors().primary }}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  const renderToggleRow = (opts: {
    readonly testID: string;
    readonly title: string;
    readonly subtitle: string;
    readonly checked: () => boolean;
    readonly onToggle: (next: boolean) => void;
  }) => (
    <Card
      testID={opts.testID}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      style={{
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 10,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: colors().onSurface }}>
          {opts.title}
        </Text>
        <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
          {opts.subtitle}
        </Text>
      </View>
      <Switch
        checked={opts.checked()}
        accessibilityLabel={opts.title}
        onChange={opts.onToggle}
      />
    </Card>
  );

  const renderStepperRow = (opts: {
    readonly testID: string;
    readonly label: string;
    readonly hint: string;
    readonly bound: NumericBound;
    readonly value: () => number;
    readonly onCommit: (val: number) => void;
  }) => (
    <Card
      testID={opts.testID}
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      style={{
        paddingHorizontal: 12,
        paddingVertical: 9,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 8,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: colors().onSurface }}>
          {opts.label}
        </Text>
        <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
          {opts.hint}
        </Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
        <IconButton
          testID={`${opts.testID}-dec`}
          variant="tonal"
          size="extraSmall"
          accessibilityLabel={`减少${opts.label}`}
          disabled={opts.value() <= opts.bound.min}
          onPress={() => opts.onCommit(stepBound(opts.value(), opts.bound, -1))}
        >
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors().onSurface }}>
            −
          </Text>
        </IconButton>
        <Input
          testID={`${opts.testID}-input`}
          value={String(opts.value())}
          accessibilityLabel={opts.label}
          onChange={(raw) => {
            const parsed = Number.parseInt(raw.trim(), 10);
            if (Number.isFinite(parsed)) {
              opts.onCommit(clampBound(parsed, opts.bound));
            }
          }}
          style={{
            width: 68,
            textAlign: "center",
            borderRadius: 999,
            paddingHorizontal: 6,
            paddingVertical: 5,
            backgroundColor: colors().surfaceContainerHigh,
            color: colors().onSurface,
            fontSize: 12.5,
            fontWeight: "700",
          }}
        />
        <IconButton
          testID={`${opts.testID}-inc`}
          variant="tonal"
          size="extraSmall"
          accessibilityLabel={`增加${opts.label}`}
          disabled={opts.value() >= opts.bound.max}
          onPress={() => opts.onCommit(stepBound(opts.value(), opts.bound, 1))}
        >
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors().onSurface }}>
            +
          </Text>
        </IconButton>
      </View>
    </Card>
  );

  return (
    <Scroll style={{ width: "100%", backgroundColor: colors().surface }}>
      <View
        testID={props.testID ?? "ptilo-local-ranking-advanced-settings"}
        accessibilityLabel={`高级采集设置 · ${props.presetName ?? "默认预设"}`}
        style={{ padding: 16, rowGap: 14, paddingBottom: 28 }}
      >
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <Text style={{ flex: 1, fontSize: 16, fontWeight: "800", color: colors().onSurface }}>
            {`高级采集设置 · ${props.presetName ?? "默认预设"}`}
          </Text>
          <Button
            testID="adv-cfg-reset-btn"
            variant="text"
            size="extraSmall"
            label="恢复默认"
            onPress={() => commit(DEFAULT_ADVANCED_SETTINGS)}
          />
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              label="关闭"
              onPress={props.onClose}
            />
          ) : null}
        </View>

        {/* Inline Validation Issues */}
        {issues().length > 0 ? (
          <Card
            testID="adv-cfg-validation-banner"
            variant="outlined"
            shape="medium"
            containerColor="surfaceContainer"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              rowGap: 4,
              borderColor: hasErrors() ? colors().error : colors().outline,
            }}
          >
            <Each items={issues()} key={(i) => `${i.severity}:${i.field}:${i.message}`}>
              {(issue) => (
                <Text
                  style={{
                    fontSize: 11.5,
                    color: issue.severity === "error" ? colors().error : colors().onSurfaceVariant,
                  }}
                >
                  {issue.severity === "error" ? `错误：${issue.message}` : `提示：${issue.message}`}
                </Text>
              )}
            </Each>
          </Card>
        ) : null}

        {/* 1. 数据源范围 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("1. 数据源范围", "选择参与本地采集与跨站聚合的站点（至少保留一个）")}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Each items={sources} key={(s) => s}>
              {(site) => (
                <Chip
                  testID={`adv-cfg-source-${site}`}
                  variant="filter"
                  selected={draft().sourceScope.sourceIds.includes(site)}
                  label={site}
                  onPress={() => toggleSource(site)}
                />
              )}
            </Each>
          </View>
          {renderToggleRow({
            testID: "adv-cfg-source-all-prisma",
            title: "跨站聚合读取（all_prisma）",
            subtitle: "列表读取时交错合并所有已选站点结果",
            checked: () => draft().sourceScope.includeAllPrisma,
            onToggle: (next) =>
              commit({
                ...draft(),
                sourceScope: { ...draft().sourceScope, includeAllPrisma: next },
              }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 2. 时间窗 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("2. 时间窗", "控制投稿日期范围与热度分层窗口（分钟）")}
          {renderToggleRow({
            testID: "adv-cfg-time-unrestricted",
            title: "不限时间范围",
            subtitle: "开启后忽略日期过滤直到命中页数上限",
            checked: () => draft().timeWindow.unrestrictedTimeRange,
            onToggle: (next) =>
              commit({
                ...draft(),
                timeWindow: { ...draft().timeWindow, unrestrictedTimeRange: next },
              }),
          })}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each items={VALID_TIME_WINDOW_PRESETS} key={(p) => p}>
              {(preset) => (
                <Chip
                  testID={`adv-cfg-time-preset-${preset}`}
                  variant="filter"
                  selected={draft().timeWindow.preset === preset}
                  label={TIME_PRESET_LABELS[preset]}
                  onPress={() =>
                    commit({
                      ...draft(),
                      timeWindow: { ...draft().timeWindow, preset },
                    })
                  }
                />
              )}
            </Each>
          </View>
          {draft().timeWindow.preset === "custom" ? (
            <View style={{ flexDirection: "row", columnGap: 8 }}>
              <Input
                testID="adv-cfg-time-start"
                value={draft().timeWindow.startDate ?? ""}
                placeholder="起始日期 YYYY-MM-DD"
                onChange={(v) =>
                  commit({
                    ...draft(),
                    timeWindow: { ...draft().timeWindow, startDate: v.trim() || null },
                  })
                }
                style={{
                  flex: 1,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  backgroundColor: colors().surfaceContainerHigh,
                  color: colors().onSurface,
                  fontSize: 12,
                }}
              />
              <Input
                testID="adv-cfg-time-end"
                value={draft().timeWindow.endDate ?? ""}
                placeholder="结束日期 YYYY-MM-DD"
                onChange={(v) =>
                  commit({
                    ...draft(),
                    timeWindow: { ...draft().timeWindow, endDate: v.trim() || null },
                  })
                }
                style={{
                  flex: 1,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  backgroundColor: colors().surfaceContainerHigh,
                  color: colors().onSurface,
                  fontSize: 12,
                }}
              />
            </View>
          ) : null}
          {renderStepperRow({
            testID: "adv-cfg-time-newest",
            label: "最新作品窗口（分钟）",
            hint: "范围 1 ~ 43200",
            bound: ADVANCED_BOUNDS.newestMinutes,
            value: () => draft().timeWindow.newestMinutes,
            onCommit: (v) =>
              commit({ ...draft(), timeWindow: { ...draft().timeWindow, newestMinutes: v } }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-time-recent",
            label: "近期作品窗口（分钟）",
            hint: "范围 1 ~ 43200",
            bound: ADVANCED_BOUNDS.recentMinutes,
            value: () => draft().timeWindow.recentMinutes,
            onCommit: (v) =>
              commit({ ...draft(), timeWindow: { ...draft().timeWindow, recentMinutes: v } }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-time-older",
            label: "较早作品窗口（分钟）",
            hint: "范围 1 ~ 43200",
            bound: ADVANCED_BOUNDS.olderMinutes,
            value: () => draft().timeWindow.olderMinutes,
            onCommit: (v) =>
              commit({ ...draft(), timeWindow: { ...draft().timeWindow, olderMinutes: v } }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 3. 排序权重 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle(
            "3. 排序权重",
            `当前占比：收藏 ${weightRatios().bookmarksPct}% · 浏览 ${weightRatios().viewsPct}% · 收藏率 ${weightRatios().bookmarkRatePct}% · 时效 ${weightRatios().recencyPct}%`,
          )}
          {renderStepperRow({
            testID: "adv-cfg-weight-bookmarks",
            label: "收藏数权重",
            hint: "范围 0 ~ 100",
            bound: ADVANCED_BOUNDS.weight,
            value: () => draft().rankingWeights.bookmarks,
            onCommit: (v) =>
              commit({
                ...draft(),
                rankingWeights: { ...draft().rankingWeights, bookmarks: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-weight-views",
            label: "浏览量权重",
            hint: "范围 0 ~ 100",
            bound: ADVANCED_BOUNDS.weight,
            value: () => draft().rankingWeights.views,
            onCommit: (v) =>
              commit({
                ...draft(),
                rankingWeights: { ...draft().rankingWeights, views: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-weight-rate",
            label: "收藏率权重",
            hint: "范围 0 ~ 100",
            bound: ADVANCED_BOUNDS.weight,
            value: () => draft().rankingWeights.bookmarkRate,
            onCommit: (v) =>
              commit({
                ...draft(),
                rankingWeights: { ...draft().rankingWeights, bookmarkRate: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-weight-recency",
            label: "发布时效权重",
            hint: "范围 0 ~ 100",
            bound: ADVANCED_BOUNDS.weight,
            value: () => draft().rankingWeights.recency,
            onCommit: (v) =>
              commit({
                ...draft(),
                rankingWeights: { ...draft().rankingWeights, recency: v },
              }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 4. 去重与过滤 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("4. 去重与过滤", "控制作品去重、内容过滤与增量早停阈值")}
          {renderToggleRow({
            testID: "adv-cfg-dedup-work-id",
            title: "按作品 ID 去重",
            subtitle: "同一预设跨窗口分页时合并重复作品",
            checked: () => draft().dedupAndFilter.dedupByWorkId,
            onToggle: (next) =>
              commit({
                ...draft(),
                dedupAndFilter: { ...draft().dedupAndFilter, dedupByWorkId: next },
              }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-filter-hide-ai",
            title: "隐藏 AI 作品",
            subtitle: "过滤标记为 AI 生成的条目",
            checked: () => draft().dedupAndFilter.hideAi,
            onToggle: (next) =>
              commit({
                ...draft(),
                dedupAndFilter: { ...draft().dedupAndFilter, hideAi: next },
              }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-filter-hide-r18",
            title: "隐藏 R-18 作品",
            subtitle: "过滤成人分级条目",
            checked: () => draft().dedupAndFilter.hideR18,
            onToggle: (next) =>
              commit({
                ...draft(),
                dedupAndFilter: { ...draft().dedupAndFilter, hideR18: next },
              }),
          })}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each items={VALID_MEDIA_TYPES} key={(m) => m}>
              {(media) => (
                <Chip
                  testID={`adv-cfg-media-${media}`}
                  variant="filter"
                  selected={draft().dedupAndFilter.mediaType === media}
                  label={MEDIA_TYPE_LABELS[media]}
                  onPress={() =>
                    commit({
                      ...draft(),
                      dedupAndFilter: { ...draft().dedupAndFilter, mediaType: media },
                    })
                  }
                />
              )}
            </Each>
          </View>
          {renderStepperRow({
            testID: "adv-cfg-filter-min-bookmarks",
            label: "最低收藏数",
            hint: "范围 0 ~ 1000000",
            bound: ADVANCED_BOUNDS.minBookmarks,
            value: () => draft().dedupAndFilter.minBookmarks,
            onCommit: (v) =>
              commit({
                ...draft(),
                dedupAndFilter: { ...draft().dedupAndFilter, minBookmarks: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-dedup-known-tail",
            label: "已知尾部早停数",
            hint: "范围 1 ~ 20（Rust 默认 5）",
            bound: ADVANCED_BOUNDS.knownTailStopCount,
            value: () => draft().dedupAndFilter.knownTailStopCount,
            onCommit: (v) =>
              commit({
                ...draft(),
                dedupAndFilter: { ...draft().dedupAndFilter, knownTailStopCount: v },
              }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 5. 并发与节流 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("5. 并发与节流", "控制并发抓取页数、请求间隔与调度周期")}
          {renderStepperRow({
            testID: "adv-cfg-conc-pages",
            label: "最大并发页数",
            hint: "范围 1 ~ 8",
            bound: ADVANCED_BOUNDS.maxConcurrentPages,
            value: () => draft().concurrencyThrottle.maxConcurrentPages,
            onCommit: (v) =>
              commit({
                ...draft(),
                concurrencyThrottle: { ...draft().concurrencyThrottle, maxConcurrentPages: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-conc-interval",
            label: "请求最小间隔（ms）",
            hint: "范围 0 ~ 10000",
            bound: ADVANCED_BOUNDS.requestIntervalMs,
            value: () => draft().concurrencyThrottle.requestIntervalMs,
            onCommit: (v) =>
              commit({
                ...draft(),
                concurrencyThrottle: { ...draft().concurrencyThrottle, requestIntervalMs: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-conc-throttle",
            label: "加载更多节流（ms）",
            hint: "范围 0 ~ 5000",
            bound: ADVANCED_BOUNDS.loadMoreThrottleMs,
            value: () => draft().concurrencyThrottle.loadMoreThrottleMs,
            onCommit: (v) =>
              commit({
                ...draft(),
                concurrencyThrottle: { ...draft().concurrencyThrottle, loadMoreThrottleMs: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-conc-incremental",
            label: "增量间隔（分钟）",
            hint: "范围 15 ~ 10080",
            bound: ADVANCED_BOUNDS.incrementalMinutes,
            value: () => draft().concurrencyThrottle.incrementalMinutes,
            onCommit: (v) =>
              commit({
                ...draft(),
                concurrencyThrottle: { ...draft().concurrencyThrottle, incrementalMinutes: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-conc-refresh",
            label: "全量刷新间隔（分钟）",
            hint: "范围 15 ~ 43200",
            bound: ADVANCED_BOUNDS.refreshMinutes,
            value: () => draft().concurrencyThrottle.refreshMinutes,
            onCommit: (v) =>
              commit({
                ...draft(),
                concurrencyThrottle: { ...draft().concurrencyThrottle, refreshMinutes: v },
              }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 6. 重试与退避 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("6. 重试与退避", "对齐 Rust 指数退避 max(Retry-After, base * 2^attempt)")}
          {renderStepperRow({
            testID: "adv-cfg-retry-attempts",
            label: "最大重试次数",
            hint: "范围 0 ~ 8",
            bound: ADVANCED_BOUNDS.maxAttempts,
            value: () => draft().retryPolicy.maxAttempts,
            onCommit: (v) =>
              commit({ ...draft(), retryPolicy: { ...draft().retryPolicy, maxAttempts: v } }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-retry-backoff",
            label: "基础退避（ms）",
            hint: "范围 1000 ~ 300000（默认 30000）",
            bound: ADVANCED_BOUNDS.baseBackoffMs,
            value: () => draft().retryPolicy.baseBackoffMs,
            onCommit: (v) =>
              commit({ ...draft(), retryPolicy: { ...draft().retryPolicy, baseBackoffMs: v } }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-retry-after",
            title: "遵循 Retry-After 响应头",
            subtitle: "限流返回等待时间大于指数退避时优先采用",
            checked: () => draft().retryPolicy.respectRetryAfter,
            onToggle: (next) =>
              commit({
                ...draft(),
                retryPolicy: { ...draft().retryPolicy, respectRetryAfter: next },
              }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-retry-network",
            title: "网络异常自动重试",
            subtitle: "network 中断后写入 retryAt 等待续采",
            checked: () => draft().retryPolicy.retryOnNetwork,
            onToggle: (next) =>
              commit({
                ...draft(),
                retryPolicy: { ...draft().retryPolicy, retryOnNetwork: next },
              }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-retry-ratelimit",
            title: "限流自动重试",
            subtitle: "rate_limit 暂停后按退避时间自动恢复",
            checked: () => draft().retryPolicy.retryOnRateLimit,
            onToggle: (next) =>
              commit({
                ...draft(),
                retryPolicy: { ...draft().retryPolicy, retryOnRateLimit: next },
              }),
          })}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        {/* 7. 结果上限 */}
        <View style={{ rowGap: 8 }}>
          {renderSectionTitle("7. 结果上限", "限制单次任务页数、详情更新数与单页读取大小")}
          {renderStepperRow({
            testID: "adv-cfg-limit-pages",
            label: "单次最大页数",
            hint: "范围 1 ~ 200",
            bound: ADVANCED_BOUNDS.maxPages,
            value: () => draft().resultLimits.maxPages,
            onCommit: (v) =>
              commit({ ...draft(), resultLimits: { ...draft().resultLimits, maxPages: v } }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-limit-details",
            label: "单次最多更新详情",
            hint: "范围 1 ~ 220",
            bound: ADVANCED_BOUNDS.maxDetailsPerRun,
            value: () => draft().resultLimits.maxDetailsPerRun,
            onCommit: (v) =>
              commit({
                ...draft(),
                resultLimits: { ...draft().resultLimits, maxDetailsPerRun: v },
              }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-limit-page-size",
            label: "单页查询上限",
            hint: "范围 1 ~ 500（list_query.rs）",
            bound: ADVANCED_BOUNDS.pageLimit,
            value: () => draft().resultLimits.pageLimit,
            onCommit: (v) =>
              commit({ ...draft(), resultLimits: { ...draft().resultLimits, pageLimit: v } }),
          })}
          {renderStepperRow({
            testID: "adv-cfg-limit-window-pages",
            label: "单时间窗页数上限",
            hint: "范围 1 ~ 50（Rust WINDOW_PAGE_LIMIT）",
            bound: ADVANCED_BOUNDS.windowPageLimit,
            value: () => draft().resultLimits.windowPageLimit,
            onCommit: (v) =>
              commit({
                ...draft(),
                resultLimits: { ...draft().resultLimits, windowPageLimit: v },
              }),
          })}
          {renderToggleRow({
            testID: "adv-cfg-limit-snapshots",
            title: "记录热度快照",
            subtitle: "保留历次采集的热度变化用于趋势对比",
            checked: () => draft().resultLimits.captureSnapshots,
            onToggle: (next) =>
              commit({
                ...draft(),
                resultLimits: { ...draft().resultLimits, captureSnapshots: next },
              }),
          })}
        </View>

        {/* Actions */}
        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          {props.onClose ? (
            <Button variant="outlined" size="small" label="取消" onPress={props.onClose} />
          ) : null}
          <Button
            testID="adv-cfg-save-btn"
            variant="filled"
            size="small"
            label="保存高级设置"
            disabled={hasErrors()}
            onPress={() => props.onSave?.(draft(), toCollectionConfigPatch(draft(), baseConfig))}
          />
        </View>
      </View>
    </Scroll>
  );
}

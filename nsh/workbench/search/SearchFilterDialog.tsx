/**
 * Two-column Search Filter Dialog aligned 1:1 with Flutter `search-filter.png`.
 * Built with locked `nsh-m3@0.3.3` primitives (`Dialog`, `Button`, `Chip`)
 * and dynamic M3E theme tokens. Preview/count powered by Rust Core `search_workspace`.
 */

import { Scroll, Text, View } from "nsh";
import { Button, Chip, Dialog } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  countActiveSearchFilters,
  DEFAULT_SEARCH_FILTER_CRITERIA,
} from "../../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import type { SearchFilterState } from "./searchBackend";
import { SearchIcon } from "./SearchIcons";

const SORT_OPTIONS = ["按热度", "最新", "最早", "男性向", "女性向", "预览"] as const;
const USERS_OPTIONS = ["不限", "1k", "5k", "10k", "50k", "100k"] as const;
const BOOKMARK_OPTIONS = ["不限", "50+", "100+", "300+", "1000+", "自定义"] as const;
const DATE_PRESETS = [
  { id: "all", label: "不限" },
  { id: "24h", label: "24h" },
  { id: "1w", label: "1周" },
  { id: "1m", label: "1月" },
  { id: "1y", label: "1年" },
  { id: "custom", label: "指定" },
] as const;

const ASPECT_OPTIONS = [
  { id: "landscape", label: "横图" },
  { id: "portrait", label: "竖图" },
  { id: "square", label: "方形" },
] as const;

const RES_OPTIONS = [
  { id: "hi3k", label: "≥ 3000px" },
  { id: "mid1k3k", label: "1k~3k" },
  { id: "low999", label: "≤ 999px" },
] as const;

const WORK_TYPES = [
  { id: "illust_ugoira", label: "插画+动图" },
  { id: "illust", label: "插画" },
  { id: "ugoira", label: "动图" },
  { id: "manga", label: "漫画" },
] as const;

export interface SearchFilterDialogProps {
  open: boolean;
  compact?: boolean;
  filters: SearchFilterState;
  onChange: (next: SearchFilterState) => void;
  onClose: () => void;
  onApply: () => void;
  textPrimary: string;
  textSecondary: string;
}

function FilterSectionCard(props: { children: unknown; bg: string }) {
  return (
    <View
      class="flex-col gap-[7px] rounded-[16px] p-[11px]"
      style={{ backgroundColor: props.bg }}
    >
      {props.children}
    </View>
  );
}

function ToggleRow(props: {
  title: string;
  subtitle: string;
  checked: boolean;
  onPress: () => void;
  bg: string;
  trackOff: string;
  trackOn: string;
  thumb: string;
  textPrimary: string;
  textSecondary: string;
}) {
  return (
    <View
      role="button"
      onPress={props.onPress}
      class="flex-row items-center justify-between gap-[12px] px-[14px] py-[12px] rounded-[16px]"
      style={{ backgroundColor: props.bg }}
    >
      <View class="flex-col gap-[2px] flex-1" style={{ minWidth: 0 }}>
        <Text class="text-[13px] font-bold" style={{ color: props.textPrimary }}>
          {props.title}
        </Text>
        <Text class="text-[11px]" style={{ color: props.textSecondary }}>
          {props.subtitle}
        </Text>
      </View>
      <View
        class="w-[44px] h-[26px] rounded-full p-[3px] flex-row items-center"
        style={{
          backgroundColor: props.checked ? props.trackOn : props.trackOff,
          justifyContent: props.checked ? "flex-end" : "flex-start",
        }}
      >
        <View
          class="w-[20px] h-[20px] rounded-full"
          style={{ backgroundColor: props.thumb }}
        />
      </View>
    </View>
  );
}

export function SearchFilterDialog(props: SearchFilterDialogProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const f = () => props.filters;

  const extra = () =>
    f() as SearchFilterState & {
      aspectMode?: string;
      resolutionTier?: string;
      workType?: string;
      dateRangePreset?: string;
      startDate?: string;
      endDate?: string;
      hideBookmarked?: boolean;
      hideViolation?: boolean;
    };

  const patch = (next: Record<string, unknown>) => {
    props.onChange({ ...f(), ...next } as SearchFilterState);
  };

  const dateFilterActive = () => {
    const preset = extra().dateRangePreset ?? "all";
    return preset !== "all";
  };

  const activeCount = () => {
    let n = countActiveSearchFilters({
      sortLabel:
        f().sortLabel === "最新"
          ? DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel
          : f().sortLabel === DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel
            ? "最新"
            : f().sortLabel,
      usersTier: f().usersTier,
      minBookmarks: f().minBookmarks === "不限" ? "" : f().minBookmarks,
      aiMode: f().aiMode,
      r18Mode: f().r18Mode,
    });
    if (extra().aspectMode && extra().aspectMode !== "all") n += 1;
    if (extra().resolutionTier && extra().resolutionTier !== "all") n += 1;
    if (extra().workType && extra().workType !== "illust_ugoira") n += 1;
    if (dateFilterActive()) n += 1;
    if (extra().hideBookmarked) n += 1;
    if (extra().hideViolation) n += 1;
    return n;
  };

  const previewSummary = () => {
    const parts: string[] = [];
    if (f().usersTier !== "不限") parts.push(`${f().usersTier}users入り`);
    if (f().minBookmarks !== "不限") parts.push(`收藏≥${f().minBookmarks}`);
    if (extra().aspectMode === "landscape") parts.push("横图");
    if (extra().aspectMode === "portrait") parts.push("竖图");
    if (extra().aspectMode === "square") parts.push("方形");
    if (extra().resolutionTier === "hi3k") parts.push("≥3000px");
    if (extra().resolutionTier === "mid1k3k") parts.push("1k~3k");
    if (extra().resolutionTier === "low999") parts.push("≤999px");
    if (f().aiMode === "hide") parts.push("-AI");
    if (f().r18Mode === "hide") parts.push("全年龄");
    if (dateFilterActive()) {
      const p = extra().dateRangePreset;
      parts.push(
        p === "custom"
          ? `${extra().startDate ?? "2026-10-01"}~${extra().endDate ?? "2026-12-15"}`
          : String(p),
      );
    }
    return parts.length > 0 ? parts.join(" · ") : "未添加附加条件";
  };

  const leftCol = () => (
    <View class="flex-1 flex-col gap-[10px]" style={{ minWidth: 0 }}>
      <FilterSectionCard bg={c().surfaceContainerHigh}>
        <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
          排序方式
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {SORT_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              label={opt}
              selected={f().sortLabel === opt}
              onPress={() => patch({ sortLabel: opt })}
            />
          ))}
        </View>
        {dateFilterActive() ? (
          <View
            class="flex-row items-start gap-[8px] rounded-[12px] p-[10px]"
            style={{ backgroundColor: c().primaryContainer }}
          >
            <SearchIcon kind="info" size={14} color={c().onPrimaryContainer} />
            <View class="flex-col gap-[2px] flex-1" style={{ minWidth: 0 }}>
              <Text
                class="text-[11.5px] font-bold"
                style={{ color: c().onPrimaryContainer }}
              >
                按日期筛选时已禁用「预览」及非会员热度排序
              </Text>
              <Text
                class="text-[10.5px]"
                style={{ color: c().onPrimaryContainer }}
              >
                Pixiv 热度预览接口不支持投稿时间过滤，已保留「最新」与「最早」排序。
              </Text>
            </View>
          </View>
        ) : null}
      </FilterSectionCard>

      <FilterSectionCard bg={c().surfaceContainerHigh}>
        <View class="flex-row items-center justify-between">
          <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
            users入り 热度门槛
          </Text>
          <Text class="text-[10.5px]" style={{ color: c().onSurfaceVariant }}>
            非会员可用
          </Text>
        </View>
        <View class="flex-row flex-wrap gap-[6px]">
          {USERS_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              label={opt}
              selected={f().usersTier === opt}
              onPress={() => patch({ usersTier: opt })}
            />
          ))}
        </View>
        <Text class="text-[12.5px] font-extrabold pt-[4px]" style={{ color: c().onSurface }}>
          收藏数区间
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {BOOKMARK_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              label={opt}
              selected={f().minBookmarks === opt}
              onPress={() => patch({ minBookmarks: opt })}
            />
          ))}
        </View>
      </FilterSectionCard>

      <FilterSectionCard bg={c().surfaceContainerHigh}>
        <View class="flex-row items-center justify-between">
          <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
            投稿时间
          </Text>
          <Text class="text-[11px] font-semibold" style={{ color: c().primary }}>
            可视化选择
          </Text>
        </View>
        <View class="flex-row flex-wrap gap-[6px]">
          {DATE_PRESETS.map((opt) => (
            <Chip
              variant="filter"
              label={opt.label}
              selected={(extra().dateRangePreset ?? "all") === opt.id}
              onPress={() =>
                patch({
                  dateRangePreset: opt.id,
                  startDate: opt.id === "custom" ? (extra().startDate || "2026-10-01") : "",
                  endDate: opt.id === "custom" ? (extra().endDate || "2026-12-15") : "",
                })
              }
            />
          ))}
        </View>
      </FilterSectionCard>
    </View>
  );

  const rightCol = () => (
    <View class="flex-1 flex-col gap-[10px]" style={{ minWidth: 0 }}>
      <FilterSectionCard bg={c().surfaceContainerHigh}>
        <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
          画幅与清晰度
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {ASPECT_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              label={opt.label}
              selected={extra().aspectMode === opt.id}
              onPress={() =>
                patch({
                  aspectMode: extra().aspectMode === opt.id ? "all" : opt.id,
                })
              }
            />
          ))}
        </View>
        <View class="flex-row flex-wrap gap-[6px]">
          {RES_OPTIONS.map((opt) => (
            <Chip
              variant="filter"
              label={opt.label}
              selected={extra().resolutionTier === opt.id}
              onPress={() =>
                patch({
                  resolutionTier: extra().resolutionTier === opt.id ? "all" : opt.id,
                })
              }
            />
          ))}
        </View>
      </FilterSectionCard>

      <FilterSectionCard bg={c().surfaceContainerHigh}>
        <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
          作品类别
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {WORK_TYPES.map((opt) => (
            <Chip
              variant="filter"
              label={opt.label}
              selected={(extra().workType ?? "illust_ugoira") === opt.id}
              onPress={() => patch({ workType: opt.id })}
            />
          ))}
        </View>
        <Text class="text-[12.5px] font-extrabold pt-[4px]" style={{ color: c().onSurface }}>
          内容分级与 AI
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          <Chip
            variant="filter"
            label="屏蔽 AI"
            selected={f().aiMode === "hide"}
            onPress={() => patch({ aiMode: f().aiMode === "hide" ? "all" : "hide" })}
          />
          <Chip
            variant="filter"
            label="仅看 AI"
            selected={f().aiMode === ("only" as unknown as "all")}
            onPress={() => patch({ aiMode: f().aiMode === ("only" as unknown as "all") ? "all" : "only" })}
          />
          <Chip
            variant="filter"
            label="全年龄"
            selected={f().r18Mode === "hide"}
            onPress={() => patch({ r18Mode: f().r18Mode === "hide" ? "all" : "hide" })}
          />
          <Chip
            variant="filter"
            label="仅 R-18"
            selected={f().r18Mode === ("only" as unknown as "all")}
            onPress={() => patch({ r18Mode: f().r18Mode === ("only" as unknown as "all") ? "all" : "only" })}
          />
        </View>
      </FilterSectionCard>

      <ToggleRow
        title="过滤已收藏作品"
        subtitle="隐藏已加入收藏夹的作品"
        checked={Boolean(extra().hideBookmarked)}
        onPress={() => patch({ hideBookmarked: !extra().hideBookmarked })}
        bg={c().surfaceContainerHigh}
        trackOff={c().surfaceContainerHighest}
        trackOn={c().primary}
        thumb={c().onSurfaceVariant}
        textPrimary={c().onSurface}
        textSecondary={c().onSurfaceVariant}
      />

      <ToggleRow
        title="屏蔽疑似违规作品"
        subtitle="由服务端剔除可能妨碍搜索的作品"
        checked={Boolean(extra().hideViolation)}
        onPress={() => patch({ hideViolation: !extra().hideViolation })}
        bg={c().surfaceContainerHigh}
        trackOff={c().surfaceContainerHighest}
        trackOn={c().primary}
        thumb={c().onSurfaceVariant}
        textPrimary={c().onSurface}
        textSecondary={c().onSurfaceVariant}
      />
    </View>
  );

  return (
    <Dialog open={props.open} title="" onDismiss={props.onClose}>
      <View
        testID="search-filter-dialog"
        class="flex-col gap-[12px]"
        style={{ width: props.compact ? "100%" : 720, maxWidth: "100%" }}
      >
        <View class="flex-row items-center justify-between gap-[10px]">
          <View class="flex-row items-center gap-[8px]">
            <Text class="text-[19px] font-extrabold" style={{ color: c().onSurface }}>
              搜索筛选
            </Text>
            <View
              class="px-[9px] py-[2px] rounded-full"
              style={{ backgroundColor: c().primaryContainer }}
            >
              <Text
                class="text-[11px] font-bold"
                style={{ color: c().onPrimaryContainer }}
              >
                {`已开 ${activeCount()} 项`}
              </Text>
            </View>
          </View>
          <View
            role="button"
            accessibilityLabel="关闭筛选"
            onPress={props.onClose}
            class="w-[34px] h-[34px] rounded-full items-center justify-center"
            style={{ backgroundColor: c().surfaceContainerHighest }}
          >
            <SearchIcon kind="close" size={14} color={c().onSurfaceVariant} />
          </View>
        </View>

        <Scroll style={{ maxHeight: 375 }}>
          {props.compact ? (
            <View class="flex-col gap-[10px]">
              {leftCol()}
              {rightCol()}
            </View>
          ) : (
            <View class="flex-row gap-[12px]" style={{ alignItems: "flex-start" }}>
              {leftCol()}
              {rightCol()}
            </View>
          )}
        </Scroll>

        <View class="flex-row items-center gap-[8px] pt-[2px]">
          <View
            class="flex-1 h-[36px] px-[12px] rounded-full flex-row items-center"
            style={{ backgroundColor: c().surfaceContainerHigh, minWidth: 0 }}
          >
            <Text
              class="text-[11.5px] truncate"
              style={{ color: c().onSurfaceVariant }}
            >
              {`最终检索词 · ${previewSummary()}`}
            </Text>
          </View>
          <Button variant="tonal" label="关闭" onPress={props.onClose} />
          <Button variant="filled" label="应用并搜索" onPress={props.onApply} />
        </View>
      </View>
    </Dialog>
  );
}

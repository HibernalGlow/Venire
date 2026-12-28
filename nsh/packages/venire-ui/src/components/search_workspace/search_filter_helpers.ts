/**
 * Pure filter-reset & empty-result guidance helpers for `search_workspace/`.
 * Zero hardcoded hex, zero DOM/IO dependencies.
 */

export interface SearchFilterCriteria {
  readonly sortLabel: string;
  readonly usersTier: string;
  readonly minBookmarks: string;
  readonly aiMode: "all" | "hide";
  readonly r18Mode: "all" | "hide";
}

export const DEFAULT_SEARCH_FILTER_CRITERIA: SearchFilterCriteria = {
  sortLabel: "按热度",
  usersTier: "不限",
  minBookmarks: "",
  aiMode: "all",
  r18Mode: "all",
};

/** Returns a fresh copy of the default filter state for one-click reset. */
export function resetSearchFilterDefaults(): SearchFilterCriteria {
  return { ...DEFAULT_SEARCH_FILTER_CRITERIA };
}

/** Counts how many non-default filter constraints are currently active. */
export function countActiveSearchFilters(filters: SearchFilterCriteria): number {
  let count = 0;
  if (filters.sortLabel && filters.sortLabel !== DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel) {
    count += 1;
  }
  if (filters.usersTier && filters.usersTier !== DEFAULT_SEARCH_FILTER_CRITERIA.usersTier) {
    count += 1;
  }
  if (filters.minBookmarks.trim().length > 0 && filters.minBookmarks.trim() !== "0") {
    count += 1;
  }
  if (filters.aiMode !== "all") count += 1;
  if (filters.r18Mode !== "all") count += 1;
  return count;
}

export interface EmptySearchGuidance {
  readonly title: string;
  readonly subtitle: string;
  readonly canResetFilters: boolean;
}

/** Produces actionable empty-result guidance copy tailored to active filters and mode. */
export function buildEmptySearchGuidance(opts: {
  readonly isLocalMode: boolean;
  readonly query: string;
  readonly activeFilterCount: number;
}): EmptySearchGuidance {
  if (opts.isLocalMode) {
    return {
      title: "当前本地预设暂无作品",
      subtitle:
        opts.activeFilterCount > 0
          ? `当前已启用 ${opts.activeFilterCount} 项筛选，可点击一键重置后重试。`
          : "请先执行本地采集或切换其他预设。",
      canResetFilters: opts.activeFilterCount > 0,
    };
  }

  const trimmed = opts.query.trim();
  if (opts.activeFilterCount > 0) {
    return {
      title: "暂无符合筛选条件的作品",
      subtitle: `当前已启用 ${opts.activeFilterCount} 项筛选条件，建议一键重置筛选或缩短关键词。`,
      canResetFilters: true,
    };
  }

  if (trimmed.length > 0) {
    return {
      title: `未找到「${trimmed}」相关作品`,
      subtitle: "尝试缩短关键词、切换图源或检查标签拼写。",
      canResetFilters: false,
    };
  }

  return {
    title: "暂无匹配作品结果",
    subtitle: "请输入关键词或切换图源后重试。",
    canResetFilters: false,
  };
}

import { describe, expect, test } from "nsh/test";
import {
  DEFAULT_SEARCH_FILTER_CRITERIA,
  buildEmptySearchGuidance,
  countActiveSearchFilters,
  resetSearchFilterDefaults,
  type SearchFilterCriteria,
} from "./search_filter_helpers.ts";

describe("DEFAULT_SEARCH_FILTER_CRITERIA and resetSearchFilterDefaults", () => {
  test("exposes expected default filter criteria", () => {
    expect(DEFAULT_SEARCH_FILTER_CRITERIA).toEqual({
      sortLabel: "按热度",
      usersTier: "不限",
      minBookmarks: "",
      aiMode: "all",
      r18Mode: "all",
    });
  });

  test("returns a fresh copy independent from DEFAULT_SEARCH_FILTER_CRITERIA", () => {
    const first = resetSearchFilterDefaults();
    const second = resetSearchFilterDefaults();

    expect(first).toEqual(DEFAULT_SEARCH_FILTER_CRITERIA);
    expect(first === DEFAULT_SEARCH_FILTER_CRITERIA).toBe(false);
    expect(first === second).toBe(false);

    const mutableFirst = first as { -readonly [K in keyof SearchFilterCriteria]: SearchFilterCriteria[K] };
    mutableFirst.sortLabel = "按时间";
    mutableFirst.aiMode = "hide";

    expect(DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel).toBe("按热度");
    expect(DEFAULT_SEARCH_FILTER_CRITERIA.aiMode).toBe("all");
    expect(second.sortLabel).toBe("按热度");
    expect(second.aiMode).toBe("all");
  });
});

describe("countActiveSearchFilters", () => {
  test("returns 0 for default and reset filter states", () => {
    expect(countActiveSearchFilters(DEFAULT_SEARCH_FILTER_CRITERIA)).toBe(0);
    expect(countActiveSearchFilters(resetSearchFilterDefaults())).toBe(0);
  });

  test("counts each individual non-default constraint as 1", () => {
    expect(
      countActiveSearchFilters({ ...DEFAULT_SEARCH_FILTER_CRITERIA, sortLabel: "按时间" }),
    ).toBe(1);
    expect(
      countActiveSearchFilters({ ...DEFAULT_SEARCH_FILTER_CRITERIA, usersTier: "1000users" }),
    ).toBe(1);
    expect(
      countActiveSearchFilters({ ...DEFAULT_SEARCH_FILTER_CRITERIA, minBookmarks: "500" }),
    ).toBe(1);
    expect(
      countActiveSearchFilters({ ...DEFAULT_SEARCH_FILTER_CRITERIA, aiMode: "hide" }),
    ).toBe(1);
    expect(
      countActiveSearchFilters({ ...DEFAULT_SEARCH_FILTER_CRITERIA, r18Mode: "hide" }),
    ).toBe(1);
  });

  test("treats empty sortLabel/usersTier and blank or '0' minBookmarks as inactive", () => {
    expect(
      countActiveSearchFilters({
        sortLabel: "",
        usersTier: "",
        minBookmarks: "   \t\n ",
        aiMode: "all",
        r18Mode: "all",
      }),
    ).toBe(0);

    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        minBookmarks: "0",
      }),
    ).toBe(0);

    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        minBookmarks: "  0  ",
      }),
    ).toBe(0);
  });

  test("handles whitespace, numeric variants, and special characters in filter fields", () => {
    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        minBookmarks: " 1000 ",
      }),
    ).toBe(1);

    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        minBookmarks: "00",
      }),
    ).toBe(1);

    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        minBookmarks: "1k+",
      }),
    ).toBe(1);

    expect(
      countActiveSearchFilters({
        ...DEFAULT_SEARCH_FILTER_CRITERIA,
        sortLabel: "按热度 ",
        usersTier: " 不限",
      }),
    ).toBe(2);
  });

  test("returns 5 when all filter constraints are active", () => {
    expect(
      countActiveSearchFilters({
        sortLabel: "按收藏",
        usersTier: "5000users",
        minBookmarks: "200",
        aiMode: "hide",
        r18Mode: "hide",
      }),
    ).toBe(5);
  });
});

describe("buildEmptySearchGuidance", () => {
  test("local mode with no active filters disables reset", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: true,
        query: "landscape",
        activeFilterCount: 0,
      }),
    ).toEqual({
      title: "当前本地预设暂无作品",
      subtitle: "请先执行本地采集或切换其他预设。",
      canResetFilters: false,
    });
  });

  test("local mode with active filters includes count and enables reset", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: true,
        query: "",
        activeFilterCount: 3,
      }),
    ).toEqual({
      title: "当前本地预设暂无作品",
      subtitle: "当前已启用 3 项筛选，可点击一键重置后重试。",
      canResetFilters: true,
    });
  });

  test("remote mode prioritizes active filters over query", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "  Skyline  ",
        activeFilterCount: 2,
      }),
    ).toEqual({
      title: "暂无符合筛选条件的作品",
      subtitle: "当前已启用 2 项筛选条件，建议一键重置筛选或缩短关键词。",
      canResetFilters: true,
    });
  });

  test("remote mode with query trims edges and preserves case and special characters", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "  Original #Tag / Art_2026  ",
        activeFilterCount: 0,
      }),
    ).toEqual({
      title: "未找到「Original #Tag / Art_2026」相关作品",
      subtitle: "尝试缩短关键词、切换图源或检查标签拼写。",
      canResetFilters: false,
    });

    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "  ABC  abc  ",
        activeFilterCount: 0,
      }),
    ).toEqual({
      title: "未找到「ABC  abc」相关作品",
      subtitle: "尝试缩短关键词、切换图源或检查标签拼写。",
      canResetFilters: false,
    });
  });

  test("remote mode with empty or whitespace-only query returns generic guidance", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "",
        activeFilterCount: 0,
      }),
    ).toEqual({
      title: "暂无匹配作品结果",
      subtitle: "请输入关键词或切换图源后重试。",
      canResetFilters: false,
    });

    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "   \t\n  ",
        activeFilterCount: 0,
      }),
    ).toEqual({
      title: "暂无匹配作品结果",
      subtitle: "请输入关键词或切换图源后重试。",
      canResetFilters: false,
    });
  });

  test("treats negative activeFilterCount as no active filters", () => {
    expect(
      buildEmptySearchGuidance({
        isLocalMode: false,
        query: "ocean",
        activeFilterCount: -1,
      }),
    ).toEqual({
      title: "未找到「ocean」相关作品",
      subtitle: "尝试缩短关键词、切换图源或检查标签拼写。",
      canResetFilters: false,
    });
  });
});

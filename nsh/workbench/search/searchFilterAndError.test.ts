import { expect, test } from "nsh/test";
import {
  buildEmptySearchGuidance,
  countActiveSearchFilters,
  DEFAULT_SEARCH_FILTER_CRITERIA,
  resetSearchFilterDefaults,
} from "../../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import { formatSearchErrorMessage } from "./searchBackend";

test("formatSearchErrorMessage maps timeout, network, 429, auth, and empty errors cleanly", () => {
  expect(formatSearchErrorMessage(new Error("Request timeout after 10000ms"))).toBe(
    "请求超时，请检查网络或代理后重试。",
  );
  expect(formatSearchErrorMessage("ETIMEDOUT")).toBe(
    "请求超时，请检查网络或代理后重试。",
  );
  expect(formatSearchErrorMessage(new Error("fetch failed: ECONNREFUSED"))).toBe(
    "网络连接失败，请确认网络可用后重试。",
  );
  expect(formatSearchErrorMessage("HTTP 429 Too Many Requests")).toBe(
    "请求过于频繁（429），请稍后再试。",
  );
  expect(formatSearchErrorMessage("401 Unauthorized")).toBe(
    "访问受限或登录已过期，请检查站点凭据。",
  );
  expect(formatSearchErrorMessage(new Error("自定义错误"))).toBe("自定义错误");
  expect(formatSearchErrorMessage("   ")).toBe("检索失败，请稍后重试。");
});

test("countActiveSearchFilters and resetSearchFilterDefaults handle default and multi-filter states", () => {
  expect(countActiveSearchFilters(DEFAULT_SEARCH_FILTER_CRITERIA)).toBe(0);
  expect(
    countActiveSearchFilters({
      sortLabel: "最新",
      usersTier: "1000+",
      minBookmarks: "500",
      aiMode: "hide",
      r18Mode: "hide",
    }),
  ).toBe(5);
  expect(
    countActiveSearchFilters({
      ...DEFAULT_SEARCH_FILTER_CRITERIA,
      minBookmarks: "0",
    }),
  ).toBe(0);

  const reset = resetSearchFilterDefaults();
  expect(reset).toEqual(DEFAULT_SEARCH_FILTER_CRITERIA);
  expect(reset).not.toBe(DEFAULT_SEARCH_FILTER_CRITERIA);
});

test("buildEmptySearchGuidance tailors copy for local mode, active filters, keyword, and empty query", () => {
  const withFilters = buildEmptySearchGuidance({
    isLocalMode: false,
    query: "miku",
    activeFilterCount: 3,
  });
  expect(withFilters.canResetFilters).toBe(true);
  expect(withFilters.subtitle).toContain("3 项筛选");

  const localWithFilters = buildEmptySearchGuidance({
    isLocalMode: true,
    query: "",
    activeFilterCount: 2,
  });
  expect(localWithFilters.title).toBe("当前本地预设暂无作品");
  expect(localWithFilters.canResetFilters).toBe(true);

  const keywordOnly = buildEmptySearchGuidance({
    isLocalMode: false,
    query: "rare_tag_xyz",
    activeFilterCount: 0,
  });
  expect(keywordOnly.canResetFilters).toBe(false);
  expect(keywordOnly.title).toContain("rare_tag_xyz");

  const empty = buildEmptySearchGuidance({
    isLocalMode: false,
    query: "   ",
    activeFilterCount: 0,
  });
  expect(empty.canResetFilters).toBe(false);
  expect(empty.title).toBe("暂无匹配作品结果");
});

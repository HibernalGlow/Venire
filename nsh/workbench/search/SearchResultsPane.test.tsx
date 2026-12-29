import { expect, open, test } from "nsh/test";
import { sourceToProviderId, type SearchSource } from "./searchBackend";

const EXPECTED_PROVIDERS: Readonly<Record<SearchSource, string>> = {
  Pixiv: "pixiv",
  Danbooru: "danbooru",
  Gelbooru: "gelbooru",
  "Yande.re": "yandere",
  Konachan: "konachan",
};

test("sourceToProviderId maps all search sources deterministically", () => {
  for (const [source, expected] of Object.entries(EXPECTED_PROVIDERS)) {
    expect(sourceToProviderId(source as SearchSource)).toBe(expected);
  }
});

test("SearchResultsPane renders empty states, error retry, and long-title truncation", async () => {
  const app = await open("./SearchResultsPaneTestHarness.tsx", {
    platform: "macos",
    width: 720,
    height: 480,
  });

  // 1. Works empty state
  expect(app.texts()).toContain("暂无匹配作品结果");
  expect(app.texts()).toContain("清空搜索");
  expect(app.texts()).toContain("刷新重试");

  // 2. Artist empty state
  await app.press("id:mode-empty-artist");
  expect(app.texts()).toContain("暂无匹配画师结果");

  // 3. Novel empty state
  await app.press("id:mode-empty-novel");
  expect(app.texts()).toContain("暂无匹配小说结果");

  // 4. Local preset empty state
  await app.press("id:mode-empty-local");
  expect(app.texts()).toContain("当前本地预设暂无作品");

  // 5. Error retry state + action callbacks
  await app.press("id:mode-error");
  expect(app.texts()).toContain("请求超时");
  expect(app.texts()).toContain("请求超时，请稍后重试");
  expect(app.texts()).toContain("重试");
  expect(app.texts()).toContain("返回看板");

  // 5b. Offline / backend-unavailable degraded state + retry label
  await app.press("id:mode-offline");
  expect(app.texts()).toContain("Rust 后端未接入（离线模式）");
  expect(app.texts()).toContain("重新检测并重试");
  expect(
    app.texts().some((t) => t.includes("已禁用占位数据回退")),
  ).toBe(true);
  expect(
    app.texts().some((t) => t.includes("不会展示占位或模拟搜索结果")),
  ).toBe(true);

  // 6. Long-title truncation state (novel card renders cleanly)
  await app.press("id:mode-long-titles");
  expect(
    app.texts().some((t) => t.includes("超长小说标题测试_VeryLongNovelTitle")),
  ).toBe(true);

  // 7. Boundary recovery: switching back from error/long_titles to empty_works resets cleanly
  await app.press("id:mode-error");
  expect(app.texts()).toContain("请求超时");
  await app.press("id:mode-empty-works");
  expect(app.texts()).toContain("暂无匹配作品结果");
  expect(app.texts()).not.toContain("请求超时");
  expect(app.texts()).not.toContain("Rust 后端未接入（离线模式）");

  // 8. Real empty / error / offline / reset button callback verification (offline, zero network)
  await app.press("清空搜索");
  expect(app.texts()).toContain("clear:1");
  await app.press("刷新重试");
  expect(app.texts()).toContain("refresh:1");

  await app.press("id:mode-offline");
  await app.press("重新检测并重试");
  expect(app.texts()).toContain("refresh:2");

  await app.press("id:mode-error");
  await app.press("重试");
  expect(app.texts()).toContain("refresh:3");
  await app.press("返回看板");
  expect(app.texts()).toContain("back:1");
});

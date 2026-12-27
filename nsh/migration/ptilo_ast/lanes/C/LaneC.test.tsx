import { expect, open, test } from "nsh/test";
import {
  formatShaftCompactCount,
  K_FEATURED_SHAFT_RANK_CHANNELS,
  PTILO_SHAFT_RANK_CHANNELS,
  shaftArtistKey,
} from "../../../../packages/venire-ui/src/components/discover/ptilo_shaft_rank_models";

const desktop = { platform: "macos", width: 960, height: 1200 } as const;

test("pure model helpers match Dart ptilo_shaft_rank_models.dart", () => {
  expect(PTILO_SHAFT_RANK_CHANNELS.length).toBe(15);
  expect(K_FEATURED_SHAFT_RANK_CHANNELS.length).toBe(10);
  expect(shaftArtistKey(980326355)).toBe("artist:980326355");
  expect(formatShaftCompactCount(109)).toBe("109");
  expect(formatShaftCompactCount(1234)).toBe("1.2k");
  expect(formatShaftCompactCount(123456)).toBe("12.3万");
  expect(formatShaftCompactCount(1234567)).toBe("123万");
});

test("generated PtiloShaftRankBadge renders #1-#3 medals and #4+ tonal colors reactively", async () => {
  const app = await open("./App.tsx", desktop);
  await app.keyboard.press("b");
  expect(app.texts("id:badge-1")).toEqual(["#1"]);
  expect(app.texts("id:badge-2")).toEqual(["#2"]);
  expect(app.texts("id:badge-3")).toEqual(["#3"]);
  expect(app.texts("id:badge-4")).toEqual(["#4"]);
  expect(app.texts("id:badge-9")).toEqual(["#9"]);

  const style1 = app.spanStyle("text:#1");
  const style2 = app.spanStyle("text:#2");
  const style3 = app.spanStyle("text:#3");
  const style4Dark = app.spanStyle("text:#4");
  const style9Dark = app.spanStyle("text:#9");
  expect(style1).toMatchObject({ fontSize: 12, lineHeight: 16, fontWeight: 900, letterSpacing: 0.5, fontFamily: "PingFang SC", color: "#4a3200ff" });
  expect(style2.color).toBe("#28303dff");
  expect(style3.color).toBe("#472509ff");
  expect(style4Dark.color).toBe(style9Dark.color);
  expect(style4Dark.color).not.toBe(style1.color);

  expect(app.layout("id:badge-1")?.height).toBeGreaterThanOrEqual(28);
  expect(app.layout("id:badge-1")?.width).toBeGreaterThanOrEqual(32);

  await app.keyboard.press("t");
  const style4Light = app.spanStyle("text:#4");
  const style9Light = app.spanStyle("text:#9");
  expect(style4Light.color).toBe(style9Light.color);
  expect(style4Light.color).not.toBe(style4Dark.color);

  await app.keyboard.press("z");
  expect(app.texts("id:badge-10")).toEqual(["#10"]);
  expect(app.spanStyle("text:#10").color).toBe(style4Light.color);
  expect(app.layout("id:badge-10")?.width).toBeGreaterThanOrEqual(32);
});

test("channel tabs render 15 channels, select singly, and Bento highlights artist channels", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.shows("全部 15 榜 →")).toBe(true);
  expect(Boolean(app.accessibility("id:shaft_channel_tab_trending_artist")?.selected)).toBe(true);
  expect(Boolean(app.accessibility("id:shaft_channel_tab_series")?.selected)).toBe(false);

  expect(app.texts("id:discover_shaft_chip_badge_artist_total")).toEqual(["画师"]);
  expect(app.texts("id:discover_shaft_chip_badge_trending_artist")).toEqual(["画师"]);
  expect(app.texts("id:discover_shaft_chip_badge_series")).toEqual([]);

  await app.press("id:shaft_channel_tab_series");
  expect(Boolean(app.accessibility("id:shaft_channel_tab_series")?.selected)).toBe(true);
  expect(Boolean(app.accessibility("id:shaft_channel_tab_trending_artist")?.selected)).toBe(false);

  await app.press("id:discover_shaft_ranks_open_all");
  expect(app.texts("id:telemetry-open-all")).toEqual(["1:artist_total"]);
  expect(Boolean(app.accessibility("id:shaft_channel_tab_artist_total")?.selected)).toBe(true);
});

test("trending artist card passes exact artistKey and name, handles empty fallbacks", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.texts("id:shaft_trending_artist_card_1003").join("")).not.toContain("@");
  expect(app.texts("id:shaft_trending_artist_card_42").join("")).toContain("ID 42");
  expect(app.shows("+1.2k 关注")).toBe(true);
  expect(app.shows("+12.3万 关注")).toBe(true);
  expect(app.shows("+123万 关注")).toBe(true);

  await app.press("id:shaft_trending_artist_card_980326355");
  expect(app.texts("id:telemetry-artist")).toEqual(["1:artist:980326355|misaka"]);

  await app.press("id:shaft_trending_artist_card_42");
  expect(app.texts("id:telemetry-artist")).toEqual(["2:artist:42|"]);
});

test("artist rank card switches total/avg metrics, caps previews at 6, and forwards callbacks", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.shows("总收藏 2703万")).toBe(true);
  expect(app.shows("1383 作")).toBe(true);
  expect(app.texts("id:shaft_artist_rank_card_404").join("")).toContain("ID 404");
  expect(app.texts("id:shaft_artist_rank_card_404").join("")).not.toContain("0 作");
  expect(app.texts("id:shaft_artist_preview_w6").length).toBe(1);
  expect(app.texts("id:shaft_artist_preview_w7")).toEqual([]);

  await app.keyboard.press("s");
  expect(app.shows("均赞 2.0万")).toBe(true);

  await app.press("id:shaft_artist_rank_header_101");
  expect(app.texts("id:telemetry-artist")).toEqual(["1:artist:101|サインこす"]);

  await app.press("id:shaft_artist_preview_w1");
  expect(app.texts("id:telemetry-detail")).toEqual(["1:w1"]);
});

test("series rank card handles coverWork vs author fallback and novel/manga labels", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.shows("漫画系列")).toBe(true);
  expect(app.shows("120 话")).toBe(true);
  expect(app.shows("小说系列")).toBe(true);
  expect(app.texts("id:shaft_series_rank_card_77").join("")).toContain("系列 #77");

  await app.press("id:shaft_series_author_202");
  expect(app.texts("id:telemetry-artist")).toEqual(["1:artist:202|ゲンツキ"]);
  // Verify nested author press does NOT also bubble to the series card's onOpenDetail.
  expect(app.texts("id:telemetry-detail")).toEqual(["0:none"]);

  await app.press("id:shaft_series_rank_card_202");
  expect(app.texts("id:telemetry-detail")).toEqual(["1:cov-202"]);

  // Series 77 has userId=0 and coverWork=null -> no callback fired.
  await app.press("id:shaft_series_author_77");
  expect(app.texts("id:telemetry-artist")).toEqual(["1:artist:202|ゲンツキ"]);
});

test("all 4 empty states and error state retry match Dart source copy", async () => {
  const app = await open("./App.tsx", desktop);
  await app.keyboard.press("e");
  expect(app.texts("id:ptilo_shaft_rank_empty")).toEqual(["暂无人气画师数据"]);

  await app.press("id:shaft_channel_tab_artist_total");
  expect(app.texts("id:ptilo_shaft_rank_empty")).toEqual(["暂无画师榜单数据"]);

  await app.press("id:shaft_channel_tab_series");
  expect(app.texts("id:ptilo_shaft_rank_empty")).toEqual(["暂无系列榜单数据"]);

  await app.press("id:shaft_channel_tab_most_bookmarked");
  expect(app.texts("id:ptilo_shaft_rank_empty")).toEqual(["暂无榜单作品"]);

  await app.keyboard.press("x");
  expect(app.shows("加载 Shaft 榜单失败")).toBe(true);
  expect(app.shows("network timeout")).toBe(true);
  await app.press("id:ptilo_shaft_rank_retry");
  expect(app.texts("id:telemetry-retry")).toEqual(["1"]);
});

test("dark and light theme toggle updates surface and text colors reactively", async () => {
  const app = await open("./App.tsx", desktop);
  const darkTitle = app.spanStyle("text:成田大进").color;
  const darkEmptyText = (() => {
    return app.spanStyle("text:全部 15 榜 →").color;
  })();
  await app.keyboard.press("t");
  const lightTitle = app.spanStyle("text:成田大进").color;
  const lightEmptyText = app.spanStyle("text:全部 15 榜 →").color;
  expect(lightTitle).not.toBe(darkTitle);
  expect(lightEmptyText).not.toBe(darkEmptyText);
});

test("trending artist card fits within 390px mobile viewport without overflowing card bounds", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 390, height: 844 });
  const card = app.layout("id:shaft_trending_artist_card_1001");
  const pill = app.layout("text:+109 关注");
  expect(card).not.toBeNull();
  expect(pill).not.toBeNull();
  expect(card!.x + card!.width).toBeLessThanOrEqual(390);
  expect(pill!.x + pill!.width).toBeLessThanOrEqual(card!.x + card!.width);
});

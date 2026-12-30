import { describe, expect, test } from "nsh/test";
import {
  K_FEATURED_SHAFT_RANK_CHANNELS,
  PTILO_SHAFT_RANK_CHANNELS,
  formatShaftCompactCount,
  getShaftRankChannel,
  isShaftArtistHighlight,
  isShaftWorkFeed,
  shaftArtistAverageBookmarks,
  shaftArtistDisplayName,
  shaftArtistKey,
  shaftHexAlpha,
  shaftRankEmptyMessage,
  shaftSeriesDisplayTitle,
} from "./ptilo_shaft_rank_models.ts";

describe("PTILO_SHAFT_RANK_CHANNELS & K_FEATURED_SHAFT_RANK_CHANNELS", () => {
  test("defines 15 unique rank channels with valid API mappings", () => {
    expect(PTILO_SHAFT_RANK_CHANNELS.length).toBe(15);
    const ids = new Set(PTILO_SHAFT_RANK_CHANNELS.map((ch) => ch.id));
    const apiChannels = new Set(PTILO_SHAFT_RANK_CHANNELS.map((ch) => ch.apiChannel));
    expect(ids.size).toBe(15);
    expect(apiChannels.size).toBe(15);
    for (const ch of PTILO_SHAFT_RANK_CHANNELS) {
      expect(ch.label.length > 0).toBe(true);
      expect(ch.shortLabel.length > 0).toBe(true);
      expect(ch.subtitle.length > 0).toBe(true);
      expect(ch.apiChannel.length > 0).toBe(true);
    }
  });

  test("maps key channel capabilities for search, era picker, tag picker, screen and window filters", () => {
    expect(getShaftRankChannel("most_bookmarked")?.supportsSearch).toBe(true);
    expect(getShaftRankChannel("most_bookmarked")?.apiChannel).toBe("bookmark_rank");

    expect(getShaftRankChannel("era")?.supportsEraPicker).toBe(true);
    expect(getShaftRankChannel("era")?.apiChannel).toBe("year_rank");

    expect(getShaftRankChannel("tag")?.supportsTagPicker).toBe(true);
    expect(getShaftRankChannel("tag")?.apiChannel).toBe("tag_rank");

    expect(getShaftRankChannel("wallpaper")?.supportsScreenFilter).toBe(true);
    expect(getShaftRankChannel("wallpaper")?.supportsTypeFilter).toBe(false);

    expect(getShaftRankChannel("recent_works")?.supportsWindowFilter).toBe(true);
    expect(getShaftRankChannel("monthly_trending")?.supportsWindowFilter).toBe(true);
    expect(getShaftRankChannel("monthly_trending")?.apiChannel).toBe("site_recommend");

    expect(getShaftRankChannel("ugoira")?.apiChannel).toBe("ugoira_rank");
    expect(getShaftRankChannel("long_novel")?.apiChannel).toBe("novel_length_rank");
  });

  test("featured channel list preserves expected subset and order", () => {
    expect(K_FEATURED_SHAFT_RANK_CHANNELS.map((ch) => ch.id)).toEqual([
      "artist_total",
      "artist_avg",
      "trending_artist",
      "most_bookmarked",
      "series",
      "era",
      "tag",
      "wallpaper",
      "ai",
      "ugoira",
    ]);
  });
});

describe("getShaftRankChannel & channel classification helpers", () => {
  test("returns undefined for null, undefined, empty, or unknown channel ids", () => {
    expect(getShaftRankChannel(null)).toBeUndefined();
    expect(getShaftRankChannel(undefined)).toBeUndefined();
    expect(getShaftRankChannel("")).toBeUndefined();
    expect(getShaftRankChannel("unknown_channel")).toBeUndefined();
  });

  test("classifies artist highlights vs work feeds mutually exclusively", () => {
    const artistTotal = getShaftRankChannel("artist_total")!;
    const artistAvg = getShaftRankChannel("artist_avg")!;
    const trending = getShaftRankChannel("trending_artist")!;
    const series = getShaftRankChannel("series")!;
    const era = getShaftRankChannel("era")!;

    expect(isShaftArtistHighlight(artistTotal)).toBe(true);
    expect(isShaftArtistHighlight(artistAvg)).toBe(true);
    expect(isShaftArtistHighlight(trending)).toBe(true);
    expect(isShaftArtistHighlight(series)).toBe(false);
    expect(isShaftArtistHighlight(era)).toBe(false);

    expect(isShaftWorkFeed(artistTotal)).toBe(false);
    expect(isShaftWorkFeed(artistAvg)).toBe(false);
    expect(isShaftWorkFeed(trending)).toBe(false);
    expect(isShaftWorkFeed(series)).toBe(false);
    expect(isShaftWorkFeed(era)).toBe(true);

    const workFeedCount = PTILO_SHAFT_RANK_CHANNELS.filter((ch) => isShaftWorkFeed(ch)).length;
    expect(workFeedCount).toBe(11);
  });
});

describe("formatShaftCompactCount & shaftArtistKey", () => {
  test("formats counts across raw, k, decimal 万, and integer 万 boundaries", () => {
    expect(formatShaftCompactCount(0)).toBe("0");
    expect(formatShaftCompactCount(42)).toBe("42");
    expect(formatShaftCompactCount(999)).toBe("999");
    expect(formatShaftCompactCount(1000)).toBe("1.0k");
    expect(formatShaftCompactCount(1540)).toBe("1.5k");
    expect(formatShaftCompactCount(9999)).toBe("10.0k");
    expect(formatShaftCompactCount(10000)).toBe("1.0万");
    expect(formatShaftCompactCount(25600)).toBe("2.6万");
    expect(formatShaftCompactCount(999999)).toBe("100.0万");
    expect(formatShaftCompactCount(1000000)).toBe("100万");
    expect(formatShaftCompactCount(1234567)).toBe("123万");
  });

  test("builds stable artist key string", () => {
    expect(shaftArtistKey(12345)).toBe("artist:12345");
    expect(shaftArtistKey(0)).toBe("artist:0");
  });
});

describe("empty state messages, display fallbacks, average bookmarks & hex alpha", () => {
  test("returns channel-specific empty-state copy", () => {
    expect(shaftRankEmptyMessage(getShaftRankChannel("artist_total")!)).toBe("暂无画师榜单数据");
    expect(shaftRankEmptyMessage(getShaftRankChannel("artist_avg")!)).toBe("暂无画师榜单数据");
    expect(shaftRankEmptyMessage(getShaftRankChannel("trending_artist")!)).toBe("暂无人气画师数据");
    expect(shaftRankEmptyMessage(getShaftRankChannel("series")!)).toBe("暂无系列榜单数据");
    expect(shaftRankEmptyMessage(getShaftRankChannel("most_bookmarked")!)).toBe("暂无榜单作品");
    expect(shaftRankEmptyMessage(getShaftRankChannel("long_novel")!)).toBe("暂无榜单作品");
  });

  test("computes average bookmarks with zero/negative workCount guard", () => {
    expect(shaftArtistAverageBookmarks({ totalBookmarks: 1200, workCount: 4 })).toBe(300);
    expect(shaftArtistAverageBookmarks({ totalBookmarks: 1200, workCount: 0 })).toBe(0);
    expect(shaftArtistAverageBookmarks({ totalBookmarks: 500, workCount: -3 })).toBe(0);
  });

  test("falls back display names and series titles when empty", () => {
    expect(shaftArtistDisplayName(42, "画师A")).toBe("画师A");
    expect(shaftArtistDisplayName(42, "")).toBe("ID 42");
    expect(shaftSeriesDisplayTitle(9, "连载漫画")).toBe("连载漫画");
    expect(shaftSeriesDisplayTitle(9, "")).toBe("系列 #9");
  });

  test("converts hex colors to rgba, trims/expands shorthand, clamps alpha, and passes through invalid hex", () => {
    expect(shaftHexAlpha("#ff8800", 0.5)).toBe("rgba(255, 136, 0, 0.5000)");
    expect(shaftHexAlpha(" 00aaff ", 0.25)).toBe("rgba(0, 170, 255, 0.2500)");
    expect(shaftHexAlpha("#f0a", 1)).toBe("rgba(255, 0, 170, 1.0000)");
    expect(shaftHexAlpha("#112233ff", 0.2)).toBe("rgba(17, 34, 51, 0.2000)");
    expect(shaftHexAlpha("#000000", -0.5)).toBe("rgba(0, 0, 0, 0.0000)");
    expect(shaftHexAlpha("#ffffff", 2)).toBe("rgba(255, 255, 255, 1.0000)");
    expect(shaftHexAlpha("not-a-hex", 0.5)).toBe("not-a-hex");
  });
});

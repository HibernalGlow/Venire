import { describe, expect, test } from "nsh/test";
import {
  chipsFromSearchQuery,
  commitDraftIntoChips,
  parsePtiloSmartRoute,
  resolvePtiloSmartSuggestions,
  searchTypePlaceholderForMode,
  searchTypeSupportsTagChips,
} from "./PtiloSearchSmartRouter.ts";

const proto = (scheme: string) => `${scheme}:/` + `/`;
const makeLink = (host: string, path = "", scheme = "https") =>
  `${proto(scheme)}${host}${path}`;
const PIXIV_HOST = ["www", "pixiv", "net"].join(".");
const PIXIVISION_HOST = ["www", "pixivision", "net"].join(".");
const EXAMPLE_HOST = ["example", "com"].join(".");

describe("PtiloSearchSmartRouter", () => {
  describe("searchTypeSupportsTagChips", () => {
    test("only smart and keyword support tag chips", () => {
      expect(searchTypeSupportsTagChips("smart")).toBe(true);
      expect(searchTypeSupportsTagChips("keyword")).toBe(true);
      expect(searchTypeSupportsTagChips("illustId")).toBe(false);
      expect(searchTypeSupportsTagChips("artistId")).toBe(false);
      expect(searchTypeSupportsTagChips("novelId")).toBe(false);
      expect(searchTypeSupportsTagChips("urlJump")).toBe(false);
    });
  });

  describe("searchTypePlaceholderForMode", () => {
    test("returns mode-specific placeholders for smart and keyword", () => {
      expect(searchTypePlaceholderForMode("smart", 0)).toBe(
        "搜索标签、作品名或角色，或输入ID与网址…",
      );
      expect(searchTypePlaceholderForMode("smart", 1)).toBe(
        "搜索画师昵称/账号，或输入画师UID与链接…",
      );
      expect(searchTypePlaceholderForMode("smart", 2)).toBe(
        "搜索小说标题/标签，或粘贴作品ID与链接…",
      );
      expect(searchTypePlaceholderForMode("keyword", 0)).toBe(
        "搜索标签、作品名或角色…",
      );
      expect(searchTypePlaceholderForMode("keyword", 1)).toBe(
        "搜索画师昵称或账号…",
      );
      expect(searchTypePlaceholderForMode("keyword", 2)).toBe(
        "搜索小说标题或标签…",
      );
    });

    test("returns fixed placeholders for id and url search types", () => {
      expect(searchTypePlaceholderForMode("illustId", 0)).toBe(
        "输入插画/漫画作品 ID (纯数字)…",
      );
      expect(searchTypePlaceholderForMode("artistId", 1)).toBe(
        "输入画师 UID (纯数字)…",
      );
      expect(searchTypePlaceholderForMode("novelId", 2)).toBe(
        "输入小说作品 ID (纯数字)…",
      );
      expect(searchTypePlaceholderForMode("urlJump", 0)).toBe(
        "输入或粘贴 Pixiv 网页链接…",
      );
    });
  });

  describe("parsePtiloSmartRoute", () => {
    test("classifies Pixivision, novel series, tag, novel, artwork, and artist links", () => {
      expect(parsePtiloSmartRoute(makeLink(PIXIVISION_HOST, "/en/a/12345"))).toEqual({
        kind: "pixivision",
        id: "12345",
      });
      expect(parsePtiloSmartRoute(makeLink(["pixivision", "net"].join("."), "/a/99"))).toEqual({
        kind: "pixivision",
        id: "99",
      });
      expect(
        parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/en/novel/series/654321")),
      ).toEqual({
        kind: "novelSeries",
        id: "654321",
      });
      expect(
        parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/en/tags/%E5%8E%9F%E7%A5%9E/artworks")),
      ).toEqual({
        kind: "tag",
        id: "原神",
      });
      expect(
        parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/novel/show.php?lang=zh&id=888888#top")),
      ).toEqual({
        kind: "novel",
        id: "888888",
      });
      expect(
        parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/en/artworks/12345678")),
      ).toEqual({
        kind: "artwork",
        id: "12345678",
      });
      expect(
        parsePtiloSmartRoute(
          makeLink(PIXIV_HOST, "/member_illust.php?mode=medium&illust_id=87654321"),
        ),
      ).toEqual({
        kind: "artwork",
        id: "87654321",
      });
      expect(parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/en/users/54321"))).toEqual({
        kind: "artist",
        id: "54321",
      });
    });

    test("falls back to raw tag segment when percent-encoding is malformed", () => {
      expect(
        parsePtiloSmartRoute(makeLink(PIXIV_HOST, "/tags/bad%E0%A4%A/artworks")),
      ).toEqual({
        kind: "tag",
        id: "bad%E0%A4%A",
      });
    });

    test("classifies non-Pixiv HTTP/HTTPS links as externalUrl", () => {
      const target = makeLink(EXAMPLE_HOST, "/path?x=1");
      expect(parsePtiloSmartRoute(`  ${target}  `)).toEqual({
        kind: "externalUrl",
        id: target,
      });
      const subTarget = makeLink(["sub", "domain", "org"].join("."), "", "http");
      expect(parsePtiloSmartRoute(subTarget)).toEqual({
        kind: "externalUrl",
        id: subTarget,
      });
    });

    test("classifies prefixed IDs with ASCII colon, full-width colon, whitespace, or hash", () => {
      expect(parsePtiloSmartRoute("series:123")).toEqual({
        kind: "novelSeries",
        id: "123",
      });
      expect(parsePtiloSmartRoute("novel_series：456")).toEqual({
        kind: "novelSeries",
        id: "456",
      });
      expect(parsePtiloSmartRoute("pixivision:789")).toEqual({
        kind: "pixivision",
        id: "789",
      });
      expect(parsePtiloSmartRoute("vision #42")).toEqual({
        kind: "pixivision",
        id: "42",
      });
      expect(parsePtiloSmartRoute("novel:111")).toEqual({
        kind: "novel",
        id: "111",
      });
      expect(parsePtiloSmartRoute("n 222")).toEqual({
        kind: "novel",
        id: "222",
      });
      expect(parsePtiloSmartRoute("uid:333")).toEqual({
        kind: "artist",
        id: "333",
      });
      expect(parsePtiloSmartRoute("artist：444")).toEqual({
        kind: "artist",
        id: "444",
      });
      expect(parsePtiloSmartRoute("user #555")).toEqual({
        kind: "artist",
        id: "555",
      });
      expect(parsePtiloSmartRoute("illust:9999")).toEqual({
        kind: "artwork",
        id: "9999",
      });
      expect(parsePtiloSmartRoute("artwork #12")).toEqual({
        kind: "artwork",
        id: "12",
      });
      expect(parsePtiloSmartRoute("id：123456")).toEqual({
        kind: "artwork",
        id: "123456",
      });
    });

    test("distinguishes hash tags from pure digit artwork IDs", () => {
      expect(parsePtiloSmartRoute("#原神")).toEqual({
        kind: "tag",
        id: "原神",
      });
      expect(parsePtiloSmartRoute("#123")).toEqual({
        kind: "tag",
        id: "123",
      });
      expect(parsePtiloSmartRoute("# 12345")).toEqual({
        kind: "tag",
        id: "12345",
      });
      expect(parsePtiloSmartRoute("12345678")).toEqual({
        kind: "artwork",
        id: "12345678",
      });
      expect(parsePtiloSmartRoute("#12345678")).toEqual({
        kind: "artwork",
        id: "12345678",
      });
    });

    test("returns null for blank, plain keyword, out-of-range digit, and invalid inputs", () => {
      expect(parsePtiloSmartRoute("")).toBeNull();
      expect(parsePtiloSmartRoute("   \t\n  ")).toBeNull();
      expect(parsePtiloSmartRoute("123")).toBeNull();
      expect(parsePtiloSmartRoute("1234567890123")).toBeNull();
      expect(parsePtiloSmartRoute("普通关键词")).toBeNull();
      expect(parsePtiloSmartRoute(makeLink(EXAMPLE_HOST, "/file", "ftp"))).toBeNull();
      expect(parsePtiloSmartRoute(proto("https"))).toBeNull();
      expect(parsePtiloSmartRoute("#")).toBeNull();
      expect(parsePtiloSmartRoute("illust:abc")).toBeNull();
      expect(parsePtiloSmartRoute("uid:")).toBeNull();
    });
  });

  describe("resolvePtiloSmartSuggestions", () => {
    test("returns 4 multi-entity suggestions for pure digit input", () => {
      expect(resolvePtiloSmartSuggestions("123456")).toEqual([
        { kind: "artwork", value: "123456", label: "插画 #123456", glyph: "palette" },
        { kind: "artist", value: "123456", label: "画师 #123456", glyph: "person" },
        { kind: "novel", value: "123456", label: "小说 #123456", glyph: "book" },
        { kind: "keyword", value: "123456", label: '关键词 "123456"', glyph: "tag" },
      ]);
      expect(resolvePtiloSmartSuggestions("  #987654  ")).toEqual([
        { kind: "artwork", value: "987654", label: "插画 #987654", glyph: "palette" },
        { kind: "artist", value: "987654", label: "画师 #987654", glyph: "person" },
        { kind: "novel", value: "987654", label: "小说 #987654", glyph: "book" },
        { kind: "keyword", value: "#987654", label: '关键词 "#987654"', glyph: "tag" },
      ]);
    });

    test("maps each resolved route kind to its corresponding single suggestion", () => {
      expect(resolvePtiloSmartSuggestions("illust:1001")).toEqual([
        { kind: "artwork", value: "1001", label: "打开插画 #1001", glyph: "palette" },
      ]);
      expect(resolvePtiloSmartSuggestions("uid:2002")).toEqual([
        { kind: "artist", value: "2002", label: "打开画师 #2002", glyph: "person" },
      ]);
      expect(resolvePtiloSmartSuggestions("novel:3003")).toEqual([
        { kind: "novel", value: "3003", label: "打开小说 #3003", glyph: "book" },
      ]);
      expect(resolvePtiloSmartSuggestions("series:4004")).toEqual([
        { kind: "keyword", value: "series:4004", label: "打开小说系列 #4004", glyph: "book" },
      ]);
      expect(resolvePtiloSmartSuggestions("pixivision:5005")).toEqual([
        {
          kind: "keyword",
          value: "pixivision:5005",
          label: "打开 Pixivision 特辑 #5005",
          glyph: "sparkle",
        },
      ]);
      expect(resolvePtiloSmartSuggestions("#风景")).toEqual([
        { kind: "keyword", value: "风景", label: "搜索标签 #风景", glyph: "tag" },
      ]);
      const ext = makeLink(EXAMPLE_HOST);
      expect(resolvePtiloSmartSuggestions(ext)).toEqual([
        {
          kind: "keyword",
          value: ext,
          label: `外部链接 ${ext}`,
          glyph: "link",
        },
      ]);
    });

    test("returns empty array for blank or unroutable inputs", () => {
      expect(resolvePtiloSmartSuggestions("")).toEqual([]);
      expect(resolvePtiloSmartSuggestions("   ")).toEqual([]);
      expect(resolvePtiloSmartSuggestions("123")).toEqual([]);
      expect(resolvePtiloSmartSuggestions("普通关键词")).toEqual([]);
    });
  });

  describe("chipsFromSearchQuery and commitDraftIntoChips", () => {
    test("splits whitespace-delimited tokens and deduplicates while preserving order", () => {
      expect(chipsFromSearchQuery("  原神   风景  原神\t少女  ")).toEqual([
        "原神",
        "风景",
        "少女",
      ]);
      expect(chipsFromSearchQuery("   ")).toEqual([]);
    });

    test("appends only new draft tokens without mutating the input array", () => {
      const existing = ["原神", "风景"];
      const next = commitDraftIntoChips(existing, " 风景  立绘 立绘 ");
      expect(next).toEqual(["原神", "风景", "立绘"]);
      expect(existing).toEqual(["原神", "风景"]);
      expect(commitDraftIntoChips(existing, "   ")).toEqual(["原神", "风景"]);
    });
  });
});

import type { PtiloRecommendBatchInfo } from "../../../workbench/pages/PtiloRecommendPage";
import type { LivePtiloArtwork, LiveTrendingTag } from "../../../workbench/src/ptiloBackend";

import rank1 from "./assets/rank_1.png";
import rank2 from "./assets/rank_2.png";
import rank3 from "./assets/rank_3.png";
import rank4 from "./assets/rank_4.png";
import rank5 from "./assets/rank_5.png";
import rank6 from "./assets/rank_6.png";
import rank7 from "./assets/rank_7.png";
import rank8 from "./assets/rank_8.png";

import work1 from "./assets/work_1.png";
import work2 from "./assets/work_2.png";
import work3 from "./assets/work_3.png";
import work4 from "./assets/work_4.png";
import work5 from "./assets/work_5.png";
import work6 from "./assets/work_6.png";
import work7 from "./assets/work_7.png";
import work8 from "./assets/work_8.png";

export const RANKING_SAMPLE: readonly LivePtiloArtwork[] = [
  { id: "illust:101", illustId: 101, authorId: 1, title: "【創作】合コンに…", artistName: "蒼川なな", artistRelation: "neutral", bookmarkCount: 4100, cover: rank1, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 19200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:102", illustId: 102, authorId: 2, title: "大切", artistName: "幸永", artistRelation: "neutral", bookmarkCount: 3800, cover: rank2, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 16500, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "黑白" }] },
  { id: "illust:103", illustId: 103, authorId: 3, title: "メリークリスマス🎄", artistName: "からめる", artistRelation: "neutral", bookmarkCount: 3200, cover: rank3, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 14100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "圣诞" }] },
  { id: "illust:104", illustId: 104, authorId: 4, title: "🎄", artistName: "kieed", artistRelation: "neutral", bookmarkCount: 2900, cover: rank4, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 12900, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "ミク" }] },
  { id: "illust:105", illustId: 105, authorId: 5, title: "じいさんばあさん若…", artistName: "新挑限", artistRelation: "neutral", bookmarkCount: 2600, cover: rank5, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 11200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:106", illustId: 106, authorId: 6, title: "男の娘とクリスマス…", artistName: "az./万丈梓", artistRelation: "neutral", bookmarkCount: 2400, cover: rank6, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 10100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "原创" }] },
  { id: "illust:107", illustId: 107, authorId: 7, title: "紅い森", artistName: "あすてろid", artistRelation: "neutral", bookmarkCount: 2100, cover: rank7, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 9400, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "风景" }] },
  { id: "illust:108", illustId: 108, authorId: 8, title: "兄者さん＆…", artistName: "ケースワベ", artistRelation: "neutral", bookmarkCount: 1900, cover: rank8, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 8700, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "立绘" }] },
];

export const DESKTOP_WORKS_SAMPLE: readonly LivePtiloArtwork[] = [
  { id: "illust:201", illustId: 201, authorId: 11, title: "メイドケイちゃん", artistName: "佐伯ソラ", artistRelation: "followed", bookmarkCount: 2900, cover: work1, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 900, height: 1450, totalViews: 15200, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "メイド" }] },
  { id: "illust:202", illustId: 202, authorId: 12, title: "空崎ヒナ", artistName: "ナグス", artistRelation: "neutral", bookmarkCount: 105, cover: work2, previewUrl: "", pageUrls: [], pagePreviewUrls: [work2, work2], width: 1000, height: 1020, totalViews: 1800, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 3, tags: [{ name: "空崎阳奈（蔚蓝档案）" }] },
  { id: "illust:203", illustId: 203, authorId: 13, title: "What if: Married to Dra...", artistName: "Niwasa", artistRelation: "neutral", bookmarkCount: 2000, cover: work3, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1060, totalViews: 9100, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:204", illustId: 204, authorId: 14, title: "千夏サービス?", artistName: "Skai_kun", artistRelation: "followed", bookmarkCount: 4300, cover: work4, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 920, height: 1400, totalViews: 21000, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "萝莉" }] },
  { id: "illust:205", illustId: 205, authorId: 15, title: "26/12/15", artistName: "蒼井千代", artistRelation: "neutral", bookmarkCount: 130, cover: work5, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1200, height: 920, totalViews: 2200, createDate: "2026-12-15", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "原创" }] },
  { id: "illust:206", illustId: 206, authorId: 16, title: "星夜の魔導士", artistName: "夜凪", artistRelation: "neutral", bookmarkCount: 3100, cover: work6, previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 950, height: 1300, totalViews: 13500, createDate: "2026-12-25", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "魔法" }] },
  { id: "illust:207", illustId: 207, authorId: 17, title: "夏の午後", artistName: "桐生", artistRelation: "neutral", bookmarkCount: 890, cover: work7, previewUrl: "", pageUrls: [], pagePreviewUrls: [work7, work7], width: 1000, height: 1240, totalViews: 4200, createDate: "2026-12-24", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 2, tags: [{ name: "风景" }] },
  { id: "illust:208", illustId: 208, authorId: 18, title: "メイド", artistName: "黒崎", artistRelation: "neutral", bookmarkCount: 740, cover: work8, previewUrl: "", pageUrls: [], pagePreviewUrls: [work8, work8], width: 940, height: 1350, totalViews: 3800, createDate: "2026-12-24", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 2, tags: [{ name: "足控" }] },
];

export const MOBILE_WORKS_SAMPLE: readonly LivePtiloArtwork[] = [
  { ...DESKTOP_WORKS_SAMPLE[0], title: "女仆凯酱", artistName: "佐伯ソラ" },
  { ...DESKTOP_WORKS_SAMPLE[1], title: "空崎雏", artistName: "纳グス" },
  { ...DESKTOP_WORKS_SAMPLE[2], title: "假如：与龙血树结…", artistName: "新" },
  { ...DESKTOP_WORKS_SAMPLE[3], title: "千夏服务?", artistName: "Skai_kun" },
  { ...DESKTOP_WORKS_SAMPLE[4], title: "26/12/15", artistName: "蒼井千代" },
  { ...DESKTOP_WORKS_SAMPLE[5], title: "星夜魔导士", artistName: "夜凪" },
];

export const TRENDING_TAGS_SAMPLE: readonly LiveTrendingTag[] = [
  { jp: "#オリジナル", zh: "原创", family: "green", previews: [work1] },
  { jp: "#風景", zh: "风景", family: "blue", previews: [work5] },
  { jp: "#女の子", zh: "女孩", family: "yellow", previews: [work4] },
  { jp: "#ブルーアーカイブ", zh: "蔚蓝档案", family: "red", previews: [work2] },
];

export const BATCHES_SAMPLE: readonly PtiloRecommendBatchInfo[] = [
  {
    id: "rec-batch-001",
    label: "今日推荐 · 插画批次",
    createdAt: "2026-12-27 18:20",
    count: DESKTOP_WORKS_SAMPLE.length,
    pageCount: 2,
    complete: true,
    source: "local-history",
    previews: [work1, work2, work3],
  },
  {
    id: "rec-batch-002",
    label: "昨日回顾 · 精选插画",
    createdAt: "2026-12-26 21:05",
    count: 30,
    pageCount: 3,
    complete: true,
    source: "shaft-first-page",
    previews: [work4, work5, work6],
  },
];

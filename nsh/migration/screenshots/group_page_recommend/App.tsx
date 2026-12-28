import { mount } from "nsh";
import {
  PtiloRecommendPage,
  type PtiloRecommendBatchInfo,
} from "../../../workbench/pages/PtiloRecommendPage";
import { createFreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";

function gradCover(top: string, mid: string, bottom: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0.5" y2="1">` +
    `<stop offset="0%" stop-color="${top}"/>` +
    `<stop offset="55%" stop-color="${mid}"/>` +
    `<stop offset="100%" stop-color="${bottom}"/>` +
    `</linearGradient></defs>` +
    `<rect width="360" height="480" fill="url(#g)"/>` +
    `<circle cx="260" cy="120" r="95" fill="#ffffff" fill-opacity="0.14"/>` +
    `<circle cx="90" cy="300" r="120" fill="#000000" fill-opacity="0.14"/>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const RANKING_SAMPLE: readonly LivePtiloArtwork[] = [
  { id: "illust:101", illustId: 101, authorId: 1, title: "【創作】合コンに…", artistName: "蒼川なな", artistRelation: "neutral", bookmarkCount: 4100, cover: gradCover("#D5D7DA", "#9CA2AA", "#4A4F57"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 19200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:102", illustId: 102, authorId: 2, title: "大切", artistName: "幸永", artistRelation: "neutral", bookmarkCount: 3800, cover: gradCover("#CFD5DC", "#8F99A6", "#3E4754"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 16500, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "黑白" }] },
  { id: "illust:103", illustId: 103, authorId: 3, title: "メリークリスマス", artistName: "からめる", artistRelation: "neutral", bookmarkCount: 3200, cover: gradCover("#D4E4E8", "#7E9DA6", "#3C4E55"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 14100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "圣诞" }] },
  { id: "illust:104", illustId: 104, authorId: 4, title: "初音ミク", artistName: "kieed", artistRelation: "neutral", bookmarkCount: 2900, cover: gradCover("#223429", "#17241C", "#0D1510"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 12900, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "ミク" }] },
  { id: "illust:105", illustId: 105, authorId: 5, title: "じいさんばあさん若…", artistName: "新挑限", artistRelation: "neutral", bookmarkCount: 2600, cover: gradCover("#E3E5E8", "#B2B7BF", "#565B63"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 11200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:106", illustId: 106, authorId: 6, title: "男の娘とクリスマス…", artistName: "az./万丈梓", artistRelation: "neutral", bookmarkCount: 2400, cover: gradCover("#E7D0CC", "#B88F88", "#5E433E"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 10100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "原创" }] },
  { id: "illust:107", illustId: 107, authorId: 7, title: "紅い森", artistName: "あすてろid", artistRelation: "neutral", bookmarkCount: 2100, cover: gradCover("#7E4942", "#51302D", "#261817"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 9400, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "风景" }] },
  { id: "illust:108", illustId: 108, authorId: 8, title: "兄者さん＆", artistName: "ケースワベ", artistRelation: "neutral", bookmarkCount: 1900, cover: gradCover("#C9CED4", "#8B939D", "#3B4047"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1200, totalViews: 8700, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "立绘" }] },
];

const WORKS_SAMPLE: readonly LivePtiloArtwork[] = [
  { id: "illust:201", illustId: 201, authorId: 11, title: "メイドケイちゃん", artistName: "佐伯ソラ", artistRelation: "followed", bookmarkCount: 2900, cover: gradCover("#E3DCE8", "#ABA0B8", "#50475E"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 900, height: 1450, totalViews: 15200, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "メイド" }] },
  { id: "illust:202", illustId: 202, authorId: 12, title: "空崎ヒナ", artistName: "ナグス", artistRelation: "neutral", bookmarkCount: 105, cover: gradCover("#EFE7ED", "#C5B0C2", "#5A4758"), previewUrl: "", pageUrls: [], pagePreviewUrls: [gradCover("#EFE7ED", "#C5B0C2", "#5A4758"), gradCover("#DFD4E3", "#9F8FA8", "#473A4F")], width: 1000, height: 1020, totalViews: 1800, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 3, tags: [{ name: "空崎阳奈（蔚蓝档案）" }] },
  { id: "illust:203", illustId: 203, authorId: 13, title: "What if: Married to Dra...", artistName: "Niwasa", artistRelation: "neutral", bookmarkCount: 2000, cover: gradCover("#C8D4DA", "#7C93A0", "#354550"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1060, totalViews: 9100, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:204", illustId: 204, authorId: 14, title: "千夏サービス?", artistName: "Skai_kun", artistRelation: "followed", bookmarkCount: 4300, cover: gradCover("#DCE2D5", "#93A385", "#404B37"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 920, height: 1400, totalViews: 21000, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true, pageCount: 1, tags: [{ name: "ロリ" }] },
  { id: "illust:205", illustId: 205, authorId: 15, title: "26/12/15", artistName: "蒼井千代", artistRelation: "neutral", bookmarkCount: 130, cover: gradCover("#5A4A6B", "#392E47", "#1C1626"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1100, height: 1020, totalViews: 2200, createDate: "2026-12-15", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "原创" }] },
  { id: "illust:206", illustId: 206, authorId: 16, title: "桜色の約束", artistName: "白石めい", artistRelation: "neutral", bookmarkCount: 1400, cover: gradCover("#EBD5DC", "#BA8C9A", "#573C45"), previewUrl: "", pageUrls: [], pagePreviewUrls: [gradCover("#EBD5DC", "#BA8C9A", "#573C45"), gradCover("#DCC3CD", "#A47B8A", "#4A313C")], width: 1000, height: 1200, totalViews: 6400, createDate: "2026-12-25", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 2, tags: [{ name: "原创" }] },
  { id: "illust:207", illustId: 207, authorId: 17, title: "星夜の魔導士", artistName: "夜凪", artistRelation: "neutral", bookmarkCount: 3100, cover: gradCover("#70507C", "#4B355C", "#241930"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 950, height: 1300, totalViews: 13500, createDate: "2026-12-25", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "魔法" }] },
  { id: "illust:208", illustId: 208, authorId: 18, title: "夏の午後", artistName: "桐生", artistRelation: "neutral", bookmarkCount: 890, cover: gradCover("#D9CBB9", "#A8927B", "#4F4235"), previewUrl: "", pageUrls: [], pagePreviewUrls: [gradCover("#D9CBB9", "#A8927B", "#4F4235"), gradCover("#CBBAA5", "#967F69", "#46382C")], width: 1000, height: 1240, totalViews: 4200, createDate: "2026-12-24", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 2, tags: [{ name: "风景" }] },
  { id: "illust:209", illustId: 209, authorId: 19, title: "メイド", artistName: "黒崎", artistRelation: "neutral", bookmarkCount: 740, cover: gradCover("#DECBC1", "#A88D80", "#4A3C36"), previewUrl: "", pageUrls: [], pagePreviewUrls: [gradCover("#DECBC1", "#A88D80", "#4A3C36"), gradCover("#CBB5AA", "#94786B", "#40312B")], width: 940, height: 1350, totalViews: 3800, createDate: "2026-12-24", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 2, tags: [{ name: "メイド" }] },
  { id: "illust:210", illustId: 210, authorId: 20, title: "青嵐", artistName: "水瀬", artistRelation: "neutral", bookmarkCount: 1650, cover: gradCover("#C4D9DF", "#7B9FA9", "#374B52"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1200, height: 1000, totalViews: 7600, createDate: "2026-12-23", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "风景" }] },
];

const BATCHES_SAMPLE: readonly PtiloRecommendBatchInfo[] = [
  {
    id: "rec-batch-001",
    label: "今日推荐 · 插画批次",
    createdAt: "2026-12-27 18:20",
    count: WORKS_SAMPLE.length,
    pageCount: 2,
    complete: true,
    source: "local-history",
    previews: WORKS_SAMPLE.slice(0, 3).map((w) => w.cover),
  },
  {
    id: "rec-batch-002",
    label: "昨日回顾 · 精选插画",
    createdAt: "2026-12-26 21:05",
    count: 30,
    pageCount: 3,
    complete: true,
    source: "shaft-first-page",
    previews: WORKS_SAMPLE.slice(3, 6).map((w) => w.cover),
  },
];

const sharedStore = createFreyaSharedStore();

export function DesktopRecommendHarness() {
  return (
    <PtiloRecommendPage
      store={sharedStore}
      viewportWidth={1920}
      isDark={() => true}
      rankingItems={RANKING_SAMPLE}
      initialWorks={WORKS_SAMPLE}
      initialBatches={BATCHES_SAMPLE}
    />
  );
}

mount(DesktopRecommendHarness);

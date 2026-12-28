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
];

const WORKS_SAMPLE: readonly LivePtiloArtwork[] = [
  { id: "illust:201", illustId: 201, authorId: 11, title: "女仆凯酱", artistName: "佐伯ソラ", artistRelation: "followed", bookmarkCount: 2900, cover: gradCover("#E3DCE8", "#ABA0B8", "#50475E"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 900, height: 1450, totalViews: 15200, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "女仆" }] },
  { id: "illust:202", illustId: 202, authorId: 12, title: "空崎雏", artistName: "纳グス", artistRelation: "neutral", bookmarkCount: 105, cover: gradCover("#EFE7ED", "#C5B0C2", "#5A4758"), previewUrl: "", pageUrls: [], pagePreviewUrls: [gradCover("#EFE7ED", "#C5B0C2", "#5A4758"), gradCover("#DFD4E3", "#9F8FA8", "#473A4F")], width: 1000, height: 1020, totalViews: 1800, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 3, tags: [{ name: "空崎阳奈（蔚蓝档案）" }] },
  { id: "illust:203", illustId: 203, authorId: 13, title: "假如：与龙血树结…", artistName: "新", artistRelation: "neutral", bookmarkCount: 2000, cover: gradCover("#C8D4DA", "#7C93A0", "#354550"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 1000, height: 1060, totalViews: 9100, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "漫画" }] },
  { id: "illust:204", illustId: 204, authorId: 14, title: "千夏服务?", artistName: "Skai_kun", artistRelation: "followed", bookmarkCount: 4300, cover: gradCover("#DCE2D5", "#93A385", "#404B37"), previewUrl: "", pageUrls: [], pagePreviewUrls: [], width: 920, height: 1400, totalViews: 21000, createDate: "2026-12-26", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true, pageCount: 1, tags: [{ name: "萝莉" }] },
];

const BATCHES_SAMPLE: readonly PtiloRecommendBatchInfo[] = [
  {
    id: "rec-batch-m01",
    label: "今日推荐 · 移动端批次",
    createdAt: "2026-12-27 18:20",
    count: WORKS_SAMPLE.length,
    pageCount: 1,
    complete: true,
    source: "local-history",
    previews: WORKS_SAMPLE.slice(0, 3).map((w) => w.cover),
  },
];

const sharedStore = createFreyaSharedStore();

export function MobileRecommendHarness() {
  return (
    <PtiloRecommendPage
      store={sharedStore}
      viewportWidth={585}
      isDark={() => true}
      rankingItems={RANKING_SAMPLE}
      initialWorks={WORKS_SAMPLE}
      initialBatches={BATCHES_SAMPLE}
    />
  );
}

mount(MobileRecommendHarness);

/**
 * Exact 1:1 TypeScript port of Flutter `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart`.
 *
 * All 30 built-in sites (+ `tbib` & `furbooru` + aliases) ported with identical
 * 24×24 geometric primitives, vertices, radii, arcs, and roles.
 */

import { AppGlyphs } from "./app_glyphs";
import {
  createGlyph,
  glyphArc,
  glyphBox,
  glyphCircle,
  glyphLink,
  glyphPolyline,
  glyphVertex,
  type Glyph,
} from "./glyph";

/** Canonical list of 30 built-in site keys (Pixiv + 27 QuickJS external sites + Telegram + X). */
export const PTILO_BUILT_IN_SITE_KEYS: readonly string[] = [
  "pixiv",
  "danbooru",
  "gelbooru",
  "pawchive",
  "yandere",
  "konachan",
  "aibooru",
  "safebooru",
  "rule34",
  "realbooru",
  "e621",
  "wallhaven",
  "anime_pictures",
  "kemono",
  "coomer",
  "zerochan",
  "sankaku",
  "philomena",
  "szurubooru",
  "hydrus",
  "shimmie2",
  "eshuushuu",
  "nozomi",
  "hybooru",
  "rule34us",
  "paheal",
  "arena",
  "fapello",
  "telegram",
  "x",
];

// Danbooru: 对照 danbooru.svg 的三层叠放圆角卡片轮廓
const gSiteDanbooru = createGlyph([
  glyphBox(3.8, 7.4, 15.8, 19.6, 2.6),
  glyphPolyline(
    [
      glyphVertex(7.4, 7.4),
      glyphVertex(7.4, 5.2, 1.8),
      glyphVertex(18.6, 5.2, 2.2),
      glyphVertex(18.6, 16.4, 1.8),
      glyphVertex(15.8, 16.4),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(11.0, 5.2),
      glyphVertex(11.0, 3.6, 1.2),
      glyphVertex(20.4, 3.6, 1.8),
      glyphVertex(20.4, 13.0, 1.2),
      glyphVertex(18.6, 13.0),
    ],
    { role: "detail" },
  ),
]);

// AIBooru: 对照 aibooru.svg 的叠放卡片 + 中心 AI 四角星芒
const gSiteAibooru = createGlyph([
  glyphBox(3.8, 7.2, 16.0, 19.6, 2.6),
  glyphPolyline(
    [
      glyphVertex(8.0, 7.2),
      glyphVertex(8.0, 4.4, 2.0),
      glyphVertex(19.6, 4.4, 2.4),
      glyphVertex(19.6, 16.0, 2.0),
      glyphVertex(16.0, 16.0),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(9.9, 10.2),
      glyphVertex(11.0, 12.3),
      glyphVertex(13.1, 13.4),
      glyphVertex(11.0, 14.5),
      glyphVertex(9.9, 16.6),
      glyphVertex(8.8, 14.5),
      glyphVertex(6.7, 13.4),
      glyphVertex(8.8, 12.3),
    ],
    { closed: true, role: "detail" },
  ),
]);

// Gelbooru: 对照 gelbooru.png 的厚重几何 G 字轮廓（顶横 + 圆弧 + 右内折杠）
const gSiteGelbooru = createGlyph([
  glyphArc(11.8, 12.2, 7.6, Math.PI * 0.2, Math.PI * 1.55, { role: "line" }),
  glyphPolyline(
    [
      glyphVertex(12.2, 12.2),
      glyphVertex(19.4, 12.2, 1.0),
      glyphVertex(19.4, 19.4),
    ],
    { role: "line" },
  ),
  glyphPolyline([glyphVertex(12.0, 4.6), glyphVertex(19.4, 4.6)], { role: "line" }),
]);

// Pawchive: 对照 pawchive.png 的肉垫主掌 + 四枚圆润趾垫
const gSitePawchive = createGlyph([
  glyphPolyline(
    [
      glyphVertex(11.6, 12.2, 2.6),
      glyphVertex(15.6, 19.2, 2.6),
      glyphVertex(10.6, 18.0, 2.0),
      glyphVertex(5.2, 17.6, 2.4),
    ],
    { closed: true },
  ),
  glyphCircle(5.8, 9.6, 2.0),
  glyphCircle(10.8, 6.2, 2.1),
  glyphCircle(16.2, 8.4, 2.1),
  glyphCircle(18.8, 14.2, 2.0),
]);

// Yande.re: 标志性优雅 Y 字 + 丝带交叉饰点
const gSiteYandere = createGlyph([
  glyphPolyline(
    [
      glyphVertex(5.2, 4.8),
      glyphVertex(12.0, 12.2, 1.2),
      glyphVertex(18.8, 4.8),
    ],
    { role: "line" },
  ),
  glyphPolyline([glyphVertex(12.0, 12.2), glyphVertex(12.0, 19.6)], { role: "line" }),
  glyphCircle(12.0, 5.2, 1.3, { role: "detail", solid: true }),
]);

// Konachan: 清晰几何 K 字 + 缎带角饰
const gSiteKonachan = createGlyph([
  glyphPolyline([glyphVertex(6.2, 4.6), glyphVertex(6.2, 19.4)], { role: "line" }),
  glyphPolyline(
    [
      glyphVertex(17.6, 4.8),
      glyphVertex(7.4, 12.2, 0.8),
      glyphVertex(17.8, 19.4),
    ],
    { role: "line" },
  ),
  glyphCircle(17.8, 12.0, 1.3, { role: "detail", solid: true }),
]);

// Safebooru: 柔和盾徽轮廓 + 中心 S 安全印记
const gSiteSafebooru = createGlyph([
  glyphPolyline(
    [
      glyphVertex(12.0, 3.6, 1.6),
      glyphVertex(19.6, 6.6, 2.0),
      glyphVertex(18.6, 15.2, 3.0),
      glyphVertex(12.0, 20.6, 1.8),
      glyphVertex(5.4, 15.2, 3.0),
      glyphVertex(4.4, 6.6, 2.0),
    ],
    { closed: true },
  ),
  glyphPolyline(
    [
      glyphVertex(14.6, 9.0),
      glyphVertex(9.8, 9.0, 1.4),
      glyphVertex(9.8, 12.0, 1.4),
      glyphVertex(14.2, 12.0, 1.4),
      glyphVertex(14.2, 15.2, 1.4),
      glyphVertex(9.4, 15.2),
    ],
    { role: "detail" },
  ),
]);

// TBIB: 对照 tbib.png 的方框内粗体 B 轮廓
const gSiteTbib = createGlyph([
  glyphBox(3.6, 3.6, 20.4, 20.4, 3.0),
  glyphPolyline([glyphVertex(8.6, 7.2), glyphVertex(8.6, 16.8)], { role: "detail" }),
  glyphPolyline(
    [
      glyphVertex(8.6, 7.2),
      glyphVertex(14.0, 7.2, 2.0),
      glyphVertex(14.0, 11.8, 2.0),
      glyphVertex(8.6, 11.8),
    ],
    { role: "detail" },
  ),
  glyphPolyline(
    [
      glyphVertex(8.6, 11.8),
      glyphVertex(15.0, 11.8, 2.2),
      glyphVertex(15.0, 16.8, 2.2),
      glyphVertex(8.6, 16.8),
    ],
    { role: "detail" },
  ),
]);

// Rule34: 对照 rule34.png 的经典 34 数字徽章
const gSiteRule34 = createGlyph([
  glyphPolyline(
    [
      glyphVertex(4.4, 6.8),
      glyphVertex(9.8, 6.8, 1.8),
      glyphVertex(9.8, 11.8, 1.6),
      glyphVertex(6.0, 11.8),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(6.0, 11.8),
      glyphVertex(10.2, 11.8, 1.8),
      glyphVertex(10.2, 17.4, 1.8),
      glyphVertex(4.4, 17.4),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(17.8, 17.4),
      glyphVertex(17.8, 6.8, 0.5),
      glyphVertex(13.2, 14.0, 0.5),
      glyphVertex(19.8, 14.0),
    ],
    { role: "line" },
  ),
]);

// Realbooru: 对照 realbooru.png 的 RB 双字母组合
const gSiteRealbooru = createGlyph([
  glyphPolyline(
    [
      glyphVertex(4.2, 18.2),
      glyphVertex(4.2, 5.8),
      glyphVertex(9.4, 5.8, 2.2),
      glyphVertex(9.4, 12.0, 2.2),
      glyphVertex(4.2, 12.0),
    ],
    { role: "line" },
  ),
  glyphPolyline([glyphVertex(7.6, 12.0), glyphVertex(10.4, 18.2)], { role: "line" }),
  glyphPolyline(
    [
      glyphVertex(13.6, 18.2),
      glyphVertex(13.6, 5.8),
      glyphVertex(18.8, 5.8, 2.0),
      glyphVertex(18.8, 11.6, 2.0),
      glyphVertex(13.6, 11.6),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(13.6, 11.6),
      glyphVertex(19.6, 11.6, 2.2),
      glyphVertex(19.6, 18.2, 2.2),
      glyphVertex(13.6, 18.2),
    ],
    { role: "line" },
  ),
]);

// e621 / e926: 对照 e621.png 的六边形 + 右上双狐耳 + 中心 e
const gSiteE621 = createGlyph([
  glyphPolyline(
    [
      glyphVertex(7.4, 6.8, 1.4),
      glyphVertex(14.8, 6.8, 1.4),
      glyphVertex(18.4, 13.0, 1.4),
      glyphVertex(14.8, 19.4, 1.4),
      glyphVertex(7.4, 19.4, 1.4),
      glyphVertex(3.8, 13.0, 1.4),
    ],
    { closed: true },
  ),
  glyphArc(11.1, 13.2, 2.8, Math.PI * 0.25, Math.PI * 1.75, { role: "detail" }),
  glyphPolyline([glyphVertex(8.5, 13.2), glyphVertex(13.8, 13.2)], { role: "detail" }),
  glyphPolyline(
    [glyphVertex(11.6, 4.8), glyphVertex(13.4, 2.6, 0.5), glyphVertex(14.4, 5.0)],
    { role: "line" },
  ),
  glyphPolyline(
    [glyphVertex(17.6, 6.8), glyphVertex(20.6, 7.6, 0.5), glyphVertex(19.2, 10.0)],
    { role: "line" },
  ),
]);

// Wallhaven: 对照 wallhaven.png 的圆角壁纸画框 + W/H 折线徽记
const gSiteWallhaven = createGlyph([
  glyphBox(3.4, 3.8, 20.6, 20.2, 3.4),
  glyphPolyline(
    [
      glyphVertex(6.8, 16.0),
      glyphVertex(9.4, 8.2, 0.6),
      glyphVertex(12.0, 14.2, 0.6),
      glyphVertex(14.6, 8.2, 0.6),
      glyphVertex(17.2, 16.0),
    ],
    { role: "detail" },
  ),
]);

// Anime-Pictures: 对照 anime_pictures.png 的猫耳妹妹轮廓 + 笑眼
const gSiteAnimePictures = createGlyph([
  glyphPolyline(
    [
      glyphVertex(4.8, 11.4, 1.2),
      glyphVertex(4.2, 5.2, 1.0),
      glyphVertex(9.2, 7.6, 1.2),
      glyphVertex(14.8, 7.6, 1.2),
      glyphVertex(19.8, 5.2, 1.0),
      glyphVertex(19.2, 11.4, 1.2),
      glyphVertex(17.6, 17.6, 2.6),
      glyphVertex(12.0, 20.2, 2.4),
      glyphVertex(6.4, 17.6, 2.6),
    ],
    { closed: true },
  ),
  glyphArc(9.0, 13.6, 1.6, Math.PI * 1.1, Math.PI * 0.8, { role: "detail" }),
  glyphArc(15.0, 13.6, 1.6, Math.PI * 1.1, Math.PI * 0.8, { role: "detail" }),
]);

// Kemono: 对照 kemono.png 的尖耳狐头 + 斜向眼罩带
const gSiteKemono = createGlyph([
  glyphPolyline(
    [
      glyphVertex(4.2, 4.4, 0.9),
      glyphVertex(9.6, 7.8, 1.0),
      glyphVertex(14.4, 7.8, 1.0),
      glyphVertex(19.8, 4.4, 0.9),
      glyphVertex(18.6, 13.4, 2.0),
      glyphVertex(12.0, 20.4, 1.4),
      glyphVertex(5.4, 13.4, 2.0),
    ],
    { closed: true },
  ),
  glyphPolyline([glyphVertex(7.4, 9.6), glyphVertex(16.6, 12.6)], { role: "detail" }),
  glyphCircle(13.2, 12.6, 1.5, { role: "detail", solid: true }),
]);

// Coomer: 独立辨识的 C 弯月 + 创作者双星点（与 Kemono 清晰区分）
const gSiteCoomer = createGlyph([
  glyphArc(12.2, 12.0, 7.6, Math.PI * 0.3, Math.PI * 1.4, { role: "line" }),
  glyphCircle(16.4, 12.0, 1.7, { role: "detail", solid: true }),
  glyphCircle(19.4, 8.0, 1.1, { role: "detail", solid: true }),
]);

// Zerochan: 对照 zerochan.png 的 ZC 双字母轮廓
const gSiteZerochan = createGlyph([
  glyphPolyline(
    [
      glyphVertex(3.8, 6.4),
      glyphVertex(11.0, 6.4, 0.6),
      glyphVertex(3.8, 17.6, 0.6),
      glyphVertex(11.0, 17.6),
    ],
    { role: "line" },
  ),
  glyphArc(16.6, 12.0, 5.2, Math.PI * 0.28, Math.PI * 1.44, { role: "line" }),
]);

// Sankaku: 对照 sankaku.png 的右下角开口空心三角形
const gSiteSankaku = createGlyph([
  glyphPolyline(
    [
      glyphVertex(17.8, 15.2),
      glyphVertex(12.0, 4.6, 1.2),
      glyphVertex(3.8, 19.2, 1.2),
      glyphVertex(20.2, 19.2),
    ],
    { role: "line" },
  ),
]);

// Philomena / Derpibooru: 对照 derpibooru.svg 的新月弧 + 魔法星杖
const gSiteDerpibooru = createGlyph([
  glyphArc(12.6, 13.6, 7.2, -Math.PI * 0.32, Math.PI * 1.15, { role: "line" }),
  glyphPolyline([glyphVertex(6.0, 18.8), glyphVertex(11.2, 9.8)], { role: "line" }),
  glyphPolyline(
    [
      glyphVertex(12.6, 4.0),
      glyphVertex(13.8, 6.8),
      glyphVertex(16.6, 8.0),
      glyphVertex(13.8, 9.2),
      glyphVertex(12.6, 12.0),
      glyphVertex(11.4, 9.2),
      glyphVertex(8.6, 8.0),
      glyphVertex(11.4, 6.8),
    ],
    { closed: true, role: "detail" },
  ),
]);

// Furbooru: 对照 furbooru.svg 的狐耳与卷尾弧
const gSiteFurbooru = createGlyph([
  glyphPolyline(
    [
      glyphVertex(5.2, 4.4, 0.8),
      glyphVertex(9.2, 9.0, 1.2),
      glyphVertex(16.4, 10.6, 2.0),
      glyphVertex(14.0, 16.4, 2.4),
      glyphVertex(6.2, 14.8, 2.0),
    ],
    { closed: true },
  ),
  glyphArc(13.2, 14.6, 6.4, Math.PI * 0.05, Math.PI * 0.85, { role: "line" }),
]);

// Szurubooru: 菱形标签框 + 几何 S（自托管图库语义）
const gSiteSzurubooru = createGlyph([
  glyphBox(4.0, 4.0, 20.0, 20.0, 4.0),
  glyphPolyline(
    [
      glyphVertex(15.2, 8.4),
      glyphVertex(9.4, 8.4, 1.6),
      glyphVertex(9.4, 12.0, 1.6),
      glyphVertex(14.6, 12.0, 1.6),
      glyphVertex(14.6, 15.6, 1.6),
      glyphVertex(8.8, 15.6),
    ],
    { role: "detail" },
  ),
]);

// Hydrus: 多头网络节点拓扑（呼应 Hydrus Network）
const gSiteHydrus = createGlyph([
  glyphCircle(12.0, 12.0, 2.8),
  glyphCircle(12.0, 4.8, 1.8),
  glyphCircle(5.4, 17.6, 1.8),
  glyphCircle(18.6, 17.6, 1.8),
  glyphLink({ x: 12.0, y: 12.0 }, { x: 12.0, y: 4.8 }, 2.2),
  glyphLink({ x: 12.0, y: 12.0 }, { x: 5.4, y: 17.6 }, 2.2),
  glyphLink({ x: 12.0, y: 12.0 }, { x: 18.6, y: 17.6 }, 2.2),
]);

// Shimmie2: 双重几何波纹 / S2 徽记
const gSiteShimmie2 = createGlyph([
  glyphPolyline(
    [
      glyphVertex(10.8, 6.8),
      glyphVertex(5.2, 6.8, 1.8),
      glyphVertex(5.2, 12.0, 1.8),
      glyphVertex(10.8, 12.0, 1.8),
      glyphVertex(10.8, 17.4, 1.8),
      glyphVertex(5.0, 17.4),
    ],
    { role: "line" },
  ),
  glyphPolyline(
    [
      glyphVertex(14.0, 8.6),
      glyphVertex(16.6, 6.8, 1.4),
      glyphVertex(19.2, 8.8, 1.6),
      glyphVertex(14.0, 17.4, 0.5),
      glyphVertex(19.4, 17.4),
    ],
    { role: "line" },
  ),
]);

// E-Shuushuu: 清晰 E 字 + 侧边双条装饰
const gSiteEshuushuu = createGlyph([
  glyphBox(3.8, 4.2, 20.2, 19.8, 3.6),
  glyphPolyline(
    [
      glyphVertex(15.6, 8.2),
      glyphVertex(8.8, 8.2, 0.8),
      glyphVertex(8.8, 15.8, 0.8),
      glyphVertex(15.6, 15.8),
    ],
    { role: "detail" },
  ),
  glyphPolyline([glyphVertex(8.8, 12.0), glyphVertex(14.2, 12.0)], { role: "detail" }),
]);

// Nozomi: 对照 nozomi.png 的醒目几何 N 字轮廓
const gSiteNozomi = createGlyph([
  glyphPolyline(
    [
      glyphVertex(5.6, 19.2),
      glyphVertex(5.6, 4.8, 0.8),
      glyphVertex(18.4, 19.2, 0.8),
      glyphVertex(18.4, 4.8),
    ],
    { role: "line" },
  ),
]);

// Hybooru: 几何 H 字 + 中心节点
const gSiteHybooru = createGlyph([
  glyphPolyline([glyphVertex(6.0, 4.8), glyphVertex(6.0, 19.2)], { role: "line" }),
  glyphPolyline([glyphVertex(18.0, 4.8), glyphVertex(18.0, 19.2)], { role: "line" }),
  glyphPolyline([glyphVertex(6.0, 12.0), glyphVertex(18.0, 12.0)], { role: "line" }),
  glyphCircle(12.0, 12.0, 1.6, { role: "detail", solid: true }),
]);

// Rule34.us: 对照 rule34us.png 的曲线 R + 弧尾徽记
const gSiteRule34Us = createGlyph([
  glyphPolyline(
    [
      glyphVertex(5.8, 19.0),
      glyphVertex(5.8, 5.4, 1.0),
      glyphVertex(13.6, 5.4, 3.0),
      glyphVertex(13.6, 12.4, 3.0),
      glyphVertex(5.8, 12.4),
    ],
    { role: "line" },
  ),
  glyphPolyline([glyphVertex(10.8, 12.4), glyphVertex(15.6, 19.0)], { role: "line" }),
  glyphCircle(18.4, 17.6, 1.5, { role: "detail", solid: true }),
]);

// Paheal: 对照 paheal.png 的等距 3D 立方体轮廓
const gSitePaheal = createGlyph([
  glyphPolyline(
    [
      glyphVertex(12.0, 3.6, 1.0),
      glyphVertex(19.6, 7.8, 1.0),
      glyphVertex(19.6, 16.2, 1.0),
      glyphVertex(12.0, 20.4, 1.0),
      glyphVertex(4.4, 16.2, 1.0),
      glyphVertex(4.4, 7.8, 1.0),
    ],
    { closed: true },
  ),
  glyphPolyline(
    [glyphVertex(4.6, 8.0), glyphVertex(12.0, 12.0, 0.5), glyphVertex(19.4, 8.0)],
    { role: "detail" },
  ),
  glyphPolyline([glyphVertex(12.0, 12.0), glyphVertex(12.0, 20.2)], { role: "detail" }),
]);

// Are.na: 对照 arena.png 的经典双六角星 ** 轮廓
const gSiteArena = createGlyph([
  glyphPolyline([glyphVertex(7.4, 6.2), glyphVertex(7.4, 17.8)], { role: "line" }),
  glyphPolyline([glyphVertex(2.8, 9.1), glyphVertex(12.0, 14.9)], { role: "line" }),
  glyphPolyline([glyphVertex(2.8, 14.9), glyphVertex(12.0, 9.1)], { role: "line" }),
  glyphPolyline([glyphVertex(16.6, 6.2), glyphVertex(16.6, 17.8)], { role: "line" }),
  glyphPolyline([glyphVertex(12.0, 9.1), glyphVertex(21.2, 14.9)], { role: "line" }),
  glyphPolyline([glyphVertex(12.0, 14.9), glyphVertex(21.2, 9.1)], { role: "line" }),
]);

// Fapello: 简洁圆角框内几何 F 轮廓
const gSiteFapello = createGlyph([
  glyphBox(3.8, 4.0, 20.2, 20.0, 3.6),
  glyphPolyline(
    [glyphVertex(15.6, 8.2), glyphVertex(9.2, 8.2, 0.8), glyphVertex(9.2, 16.2)],
    { role: "detail" },
  ),
  glyphPolyline([glyphVertex(9.2, 12.2), glyphVertex(14.4, 12.2)], { role: "detail" }),
]);

// Telegram: 对照 telegram.svg 的经典斜飞纸飞机轮廓与中轴折痕
const gSiteTelegram = createGlyph([
  glyphPolyline(
    [
      glyphVertex(3.0, 11.4, 1.0),
      glyphVertex(20.6, 4.6, 1.1),
      glyphVertex(17.6, 19.4, 1.1),
      glyphVertex(10.2, 14.0, 0.6),
    ],
    { closed: true },
  ),
  glyphPolyline([glyphVertex(10.2, 14.0), glyphVertex(16.0, 8.6)], { role: "detail" }),
]);

// X: 对照 x.svg 的标志性双线斜带 + 贯穿单斜杠几何 X 轮廓
const gSiteX = createGlyph([
  glyphPolyline(
    [
      glyphVertex(3.8, 4.6, 0.8),
      glyphVertex(8.8, 4.6, 0.8),
      glyphVertex(20.2, 19.4, 0.8),
      glyphVertex(15.2, 19.4, 0.8),
    ],
    { closed: true },
  ),
  glyphPolyline([glyphVertex(4.4, 19.4), glyphVertex(10.6, 13.4)], { role: "line" }),
  glyphPolyline([glyphVertex(13.4, 10.6), glyphVertex(19.6, 4.6)], { role: "line" }),
]);

function normalizeSiteKeyForGlyph(rawKey: string): string {
  let key = rawKey.trim().toLowerCase();
  if (key.startsWith("site:")) key = key.slice(5);
  if (key.startsWith("booru.")) key = key.slice(6);
  if (key.startsWith("prisma.")) key = key.slice(7);
  if (key.startsWith("module:")) key = key.slice(7);
  if (key === "ptilo") return "pixiv";
  if (key === "yande.re") return "yandere";
  if (key === "konachan.net") return "konachan";
  if (key === "konachan.com") return "konachan_com";
  return key;
}

/**
 * Resolves the exact 24×24 unified site `Glyph` matching Flutter's `ptiloSiteGlyphForKey`,
 * plus `rossi` (`AppGlyphs.openBook`) and multi-source (`AppGlyphs.layers`).
 */
export function ptiloSiteGlyphForKey(rawKey: string): Glyph | undefined {
  const key = normalizeSiteKeyForGlyph(rawKey);
  if (key.startsWith("multi:")) return AppGlyphs.layers;
  switch (key) {
    case "pixiv":
      return AppGlyphs.pixiv;
    case "rossi":
      return AppGlyphs.openBook;
    case "danbooru":
      return gSiteDanbooru;
    case "aibooru":
      return gSiteAibooru;
    case "gelbooru":
      return gSiteGelbooru;
    case "pawchive":
    case "pawarchive":
      return gSitePawchive;
    case "yandere":
      return gSiteYandere;
    case "konachan":
    case "konachan_com":
      return gSiteKonachan;
    case "safebooru":
      return gSiteSafebooru;
    case "tbib":
      return gSiteTbib;
    case "rule34":
      return gSiteRule34;
    case "realbooru":
      return gSiteRealbooru;
    case "e621":
    case "e926":
      return gSiteE621;
    case "wallhaven":
      return gSiteWallhaven;
    case "anime_pictures":
    case "anime-pictures":
      return gSiteAnimePictures;
    case "kemono":
      return gSiteKemono;
    case "coomer":
      return gSiteCoomer;
    case "zerochan":
      return gSiteZerochan;
    case "sankaku":
      return gSiteSankaku;
    case "philomena":
    case "derpibooru":
      return gSiteDerpibooru;
    case "furbooru":
      return gSiteFurbooru;
    case "szurubooru":
      return gSiteSzurubooru;
    case "hydrus":
      return gSiteHydrus;
    case "shimmie2":
    case "shimmie":
      return gSiteShimmie2;
    case "eshuushuu":
    case "e-shuushuu":
    case "e_shuushuu":
      return gSiteEshuushuu;
    case "nozomi":
      return gSiteNozomi;
    case "hybooru":
      return gSiteHybooru;
    case "rule34us":
    case "rule34_us":
      return gSiteRule34Us;
    case "paheal":
    case "rule34_paheal":
      return gSitePaheal;
    case "arena":
    case "are.na":
    case "are_na":
      return gSiteArena;
    case "fapello":
      return gSiteFapello;
    case "telegram":
    case "tg":
      return gSiteTelegram;
    case "x":
    case "twitter":
      return gSiteX;
    default:
      return undefined;
  }
}

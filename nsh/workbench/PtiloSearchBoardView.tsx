/**
 * Ptilo Search Super Board ("搜索小组件看板") — 1:1 visual & structural match to
 * `vendor/ptilo/flutter/test/failures/ptilo_energy_search_dark_masterImage.png`
 * and `vendor/ptilo/flutter/lib/features/search/ptilo_search_super_board.dart`.
 *
 * Includes:
 * - Independent 3-row Search Header (`搜索 / 本地` dual segment + action strip + media lens pills)
 * - Board section header (`搜索小组件看板` + `定制布局`)
 * - 5 Bento widget cards:
 *   1. `搜索与筛选` (Energy-glow search pill + blue `搜索` button + `插画/画师/小说` + `筛选 (1)` + `仅全年龄`)
 *   2. `搜索预设` (2-col left on desktop)
 *   3. `搜索历史与置顶` (2-col right on desktop)
 *   4. `收藏标签`
 *   5. `热门标签趋势` (6 high-res artwork cards)
 * - Filtered search results view with `返回看板` button
 */

import { Canvas, Image, Scroll, signal, Text, View } from "nsh";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../packages/venire-ui/src/components/cards";

import art0 from "./assets/art_0.jpg";
import art1 from "./assets/art_1.jpg";
import art2 from "./assets/art_2.jpg";
import art3 from "./assets/art_3.jpg";
import art4 from "./assets/art_4.jpg";
import art5 from "./assets/art_5.jpg";

type SearchHeaderMode = "search" | "local";
type SearchMediaPill = "all" | "illust" | "manga" | "ugoira" | "novel";
type SearchCategoryTab = "illust" | "artist" | "novel";
type SearchInputMode = "智能" | "精确" | "画师" | "ID";

export interface PtiloSearchBoardViewProps {
  compact: boolean;
  isDark: () => boolean;
  onToggleTheme: () => void;
  artworks: readonly PtiloOverlayArtworkData[];
  bookmarkedIds: () => readonly string[];
  onToggleBookmark: (id: string) => void;
  onOpenDetail: (id: string) => void;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
}

const SOURCE_OPTIONS = ["Pixiv", "Danbooru", "Gelbooru", "Yande.re", "Konachan"] as const;
const ACTION_PILLS = ["本地采集池", "图源显隐", "标签工作台", "关注与订阅"] as const;
const MEDIA_PILLS: readonly { id: SearchMediaPill; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];
const CATEGORY_TABS: readonly { id: SearchCategoryTab; label: string }[] = [
  { id: "illust", label: "插画" },
  { id: "artist", label: "画师" },
  { id: "novel", label: "小说" },
];
const INPUT_MODES: readonly SearchInputMode[] = ["智能", "精确", "画师", "ID"];

const TRENDING_CARDS = [
  { id: "owl", label: "白面鸮", jp: "#フィリオプシス", count: "2.4w", image: art0, accent: "#3186FF" },
  { id: "scenery", label: "風景", jp: "#风景", count: "18.2w", image: art1, accent: "#00B853" },
  { id: "impasto", label: "厚涂", jp: "#厚塗り", count: "9.8w", image: art2, accent: "#A855F7" },
  { id: "rain", label: "雨夜", jp: "#雨の夜", count: "4.6w", image: art3, accent: "#38BDF8" },
  { id: "arknights", label: "明日方舟", jp: "#アークナイツ", count: "14.5w", image: art4, accent: "#F59E0B" },
  { id: "orig", label: "原创", jp: "#オリジナル", count: "32.1w", image: art5, accent: "#F43F5E" },
] as const;

/** Compact inline vector glyph helper for icons not in base VenireGlyphName. */
function MiniIcon(props: {
  kind:
    | "search"
    | "local"
    | "layout"
    | "chevron"
    | "bolt"
    | "chart"
    | "palette"
    | "book"
    | "user"
    | "sliders"
    | "bookmark"
    | "clock"
    | "heart"
    | "dots"
    | "close"
    | "back";
  color: string;
  size?: number;
}) {
  const dim = props.size ?? 14;
  return (
    <Canvas
      class={`w-[${dim}px] h-[${dim}px]`}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        cx.strokeStyle = props.color;
        cx.fillStyle = props.color;
        cx.lineWidth = 2 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";

        switch (props.kind) {
          case "search":
            cx.beginPath();
            cx.arc(10.5 * u, 10.5 * u, 6.2 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(15.2 * u, 15.2 * u);
            cx.lineTo(20 * u, 20 * u);
            cx.stroke();
            break;
          case "local":
            cx.beginPath();
            cx.rect(4.5 * u, 5 * u, 15 * u, 4.5 * u);
            cx.rect(4.5 * u, 10.5 * u, 15 * u, 4.5 * u);
            cx.rect(4.5 * u, 16 * u, 15 * u, 3 * u);
            cx.stroke();
            break;
          case "layout":
            cx.beginPath();
            cx.rect(4 * u, 4.5 * u, 16 * u, 15 * u);
            cx.moveTo(14.5 * u, 4.5 * u);
            cx.lineTo(14.5 * u, 19.5 * u);
            cx.stroke();
            break;
          case "chevron":
            cx.beginPath();
            cx.moveTo(6.5 * u, 9.5 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.lineTo(17.5 * u, 9.5 * u);
            cx.stroke();
            break;
          case "bolt":
            cx.beginPath();
            cx.moveTo(13.5 * u, 3.5 * u);
            cx.lineTo(6 * u, 13 * u);
            cx.lineTo(12 * u, 13 * u);
            cx.lineTo(10.5 * u, 20.5 * u);
            cx.lineTo(18 * u, 11 * u);
            cx.lineTo(12 * u, 11 * u);
            cx.closePath();
            cx.fill();
            break;
          case "chart":
            cx.beginPath();
            cx.moveTo(4 * u, 17 * u);
            cx.lineTo(9.5 * u, 11.5 * u);
            cx.lineTo(13.5 * u, 15 * u);
            cx.lineTo(20 * u, 7.5 * u);
            cx.stroke();
            cx.beginPath();
            cx.arc(9.5 * u, 11.5 * u, 1.4 * u, 0, Math.PI * 2);
            cx.arc(20 * u, 7.5 * u, 1.4 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "palette":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(9.5 * u, 9.5 * u, 1.4 * u, 0, Math.PI * 2);
            cx.arc(14.5 * u, 9 * u, 1.4 * u, 0, Math.PI * 2);
            cx.arc(8.5 * u, 14 * u, 1.4 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "user":
            cx.beginPath();
            cx.arc(12 * u, 8.2 * u, 3.6 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(5.5 * u, 19.5 * u);
            cx.quadraticCurveTo(12 * u, 13.5 * u, 18.5 * u, 19.5 * u);
            cx.stroke();
            break;
          case "book":
            cx.beginPath();
            cx.rect(5 * u, 4.5 * u, 14 * u, 15 * u);
            cx.moveTo(9 * u, 4.5 * u);
            cx.lineTo(9 * u, 19.5 * u);
            cx.stroke();
            break;
          case "sliders":
            cx.beginPath();
            cx.moveTo(5 * u, 8 * u);
            cx.lineTo(19 * u, 8 * u);
            cx.moveTo(5 * u, 16 * u);
            cx.lineTo(19 * u, 16 * u);
            cx.stroke();
            cx.beginPath();
            cx.arc(14.5 * u, 8 * u, 2.2 * u, 0, Math.PI * 2);
            cx.arc(9.5 * u, 16 * u, 2.2 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "bookmark":
            cx.beginPath();
            cx.moveTo(6.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 19.5 * u);
            cx.lineTo(12 * u, 15.2 * u);
            cx.lineTo(6.5 * u, 19.5 * u);
            cx.closePath();
            cx.stroke();
            break;
          case "clock":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(12 * u, 7.2 * u);
            cx.lineTo(12 * u, 12 * u);
            cx.lineTo(15.8 * u, 14.2 * u);
            cx.stroke();
            break;
          case "heart":
            cx.beginPath();
            cx.moveTo(12 * u, 19.2 * u);
            cx.bezierCurveTo(5 * u, 14.5 * u, 4.2 * u, 8.2 * u, 8.2 * u, 6.2 * u);
            cx.bezierCurveTo(10.5 * u, 5.2 * u, 12 * u, 7.5 * u, 12 * u, 7.5 * u);
            cx.bezierCurveTo(12 * u, 7.5 * u, 13.5 * u, 5.2 * u, 15.8 * u, 6.2 * u);
            cx.bezierCurveTo(19.8 * u, 8.2 * u, 19 * u, 14.5 * u, 12 * u, 19.2 * u);
            cx.closePath();
            cx.fill();
            break;
          case "dots":
            cx.beginPath();
            cx.arc(12 * u, 6 * u, 1.5 * u, 0, Math.PI * 2);
            cx.arc(12 * u, 12 * u, 1.5 * u, 0, Math.PI * 2);
            cx.arc(12 * u, 18 * u, 1.5 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "close":
            cx.beginPath();
            cx.moveTo(7 * u, 7 * u);
            cx.lineTo(17 * u, 17 * u);
            cx.moveTo(17 * u, 7 * u);
            cx.lineTo(7 * u, 17 * u);
            cx.stroke();
            break;
          case "back":
            cx.beginPath();
            cx.moveTo(14.5 * u, 6 * u);
            cx.lineTo(8.5 * u, 12 * u);
            cx.lineTo(14.5 * u, 18 * u);
            cx.stroke();
            break;
        }
      }}
    />
  );
}

/** Multi-stop Energy halo drawn cleanly behind the search pill. */
function EnergySearchHalo(props: { isDark: () => boolean }) {
  return (
    <Canvas
      class="absolute left-0 right-0 top-[-8px] bottom-[-10px]"
      draw={(cx, sz) => {
        const w = sz.width;
        const h = sz.height;
        const dark = props.isDark();
        const alphaScale = dark ? 1 : 0.5;
        const rx = (frac: number) => Math.max(12, Math.min(w * 0.28, h * frac));

        const gBlue = cx.createRadialGradient(w * 0.22, h * 0.62, 2, w * 0.22, h * 0.62, rx(1.05));
        gBlue.addColorStop(0, `rgba(49, 134, 255, ${(0.38 * alphaScale).toFixed(2)})`);
        gBlue.addColorStop(0.6, `rgba(49, 134, 255, ${(0.12 * alphaScale).toFixed(2)})`);
        gBlue.addColorStop(1, "rgba(49, 134, 255, 0)");
        cx.fillStyle = gBlue;
        cx.fillRect(0, 0, w, h);

        const gPink = cx.createRadialGradient(w * 0.48, h * 0.68, 2, w * 0.48, h * 0.68, rx(1.15));
        gPink.addColorStop(0, `rgba(236, 72, 153, ${(0.32 * alphaScale).toFixed(2)})`);
        gPink.addColorStop(0.6, `rgba(236, 72, 153, ${(0.10 * alphaScale).toFixed(2)})`);
        gPink.addColorStop(1, "rgba(236, 72, 153, 0)");
        cx.fillStyle = gPink;
        cx.fillRect(0, 0, w, h);

        const gViolet = cx.createRadialGradient(w * 0.72, h * 0.64, 2, w * 0.72, h * 0.64, rx(1.05));
        gViolet.addColorStop(0, `rgba(139, 92, 246, ${(0.28 * alphaScale).toFixed(2)})`);
        gViolet.addColorStop(0.6, `rgba(139, 92, 246, ${(0.08 * alphaScale).toFixed(2)})`);
        gViolet.addColorStop(1, "rgba(139, 92, 246, 0)");
        cx.fillStyle = gViolet;
        cx.fillRect(0, 0, w, h);
      }}
    />
  );
}

export function PtiloSearchBoardView(props: PtiloSearchBoardViewProps) {
  const headerMode = signal<SearchHeaderMode>("search");
  const sourceIdx = signal(0);
  const mediaPill = signal<SearchMediaPill>("all");
  const categoryTab = signal<SearchCategoryTab>("illust");
  const inputModeIdx = signal(0);
  const showResults = signal(false);
  const activeQuery = signal("");
  const historyHidden = signal(false);
  const activeFilters = signal<readonly string[]>(["仅全年龄"]);
  const pinnedTags = signal<readonly string[]>(["白面鸮", "厚涂", "雨夜"]);
  const historyTags = signal<readonly string[]>(["明日方舟", "#風景"]);
  const favoriteTags = signal<readonly string[]>(["白面鸮", "厚涂", "風景"]);
  const customizing = signal(false);

  const dark = () => props.isDark();
  const rootBg = () => (dark() ? "#08090C" : "#F6F8FB");
  const cardBg = () => (dark() ? "#101217" : "#FFFFFF");
  const cardBorder = () => (dark() ? "#222732" : "#E2E7F0");
  const pillBg = () => (dark() ? "#1B1F27" : "#ECEFF5");
  const pillBorder = () => (dark() ? "#2A303C" : "#D6DCE6");
  const inputBg = () => (dark() ? "#151820" : "#FFFFFF");
  const inputBorder = () => (dark() ? "#2A3140" : "#D0D7E5");
  const bluePillBg = () => (dark() ? "#1D3557" : "#E3EEFF");
  const bluePillBorder = () => (dark() ? "#3566A8" : "#9BC2FF");
  const bluePillText = () => (dark() ? "#A9CCFF" : "#1D5ED7");
  const accentBlue = "#3186FF";
  const textPrimary = () => (dark() ? "#F2F4F8" : "#14171D");
  const textSecondary = () => (dark() ? "#9BA3B4" : "#5A6272");
  const textMuted = () => (dark() ? "#737C8E" : "#7A8294");
  const iconBadgeBg = () => (dark() ? "#1A2B45" : "#E6F0FF");
  const iconBadgeColor = () => (dark() ? "#7DB2FF" : "#2563EB");

  const runSearch = (queryText: string) => {
    activeQuery.set(queryText.trim());
    showResults.set(true);
  };

  const filteredArtworks = () => {
    const q = activeQuery().trim().toLowerCase().replace(/^#/, "");
    if (!q) return props.artworks;
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = props.artworks.filter((art) => {
      const hay = [
        art.title,
        art.artistName,
        ...(art.tags ?? []).map((t) => t.name),
      ]
        .join(" ")
        .toLowerCase();
      return terms.some((t) => hay.includes(t));
    });
    return hits.length > 0 ? hits : props.artworks;
  };

  const renderWidgetIcon = (kind: "chart" | "bookmark" | "clock" | "heart" | "palette") => (
    <View
      class="w-[30px] h-[30px] rounded-[9px] items-center justify-center shrink-0"
      style={{ backgroundColor: iconBadgeBg() }}
    >
      <MiniIcon kind={kind} color={iconBadgeColor()} size={15} />
    </View>
  );

  return (
    <View class="flex-1 flex-col" style={{ backgroundColor: rootBg() }}>
      {/* ============ INDEPENDENT 3-ROW SEARCH HEADER (matches golden) ============ */}
      <View
        class={props.compact ? "px-[14px] pb-[10px] gap-[10px]" : "px-[22px] pt-[14px] pb-[12px] gap-[10px]"}
        style={{
          paddingTop: props.compact ? 42 : 14,
          backgroundColor: rootBg(),
        }}
      >
        {/* Row 1: Dual Segmented `搜索 / 本地` + Right Layout Button */}
        <View class="flex-row items-center justify-between gap-[10px]">
          <View class="flex-row items-center rounded-full overflow-hidden" style={{ backgroundColor: pillBg() }}>
            <View
              role="button"
              accessibilityLabel="搜索"
              onPress={() => headerMode.set("search")}
              class={props.compact ? "h-[36px] px-[22px] flex-row items-center gap-[6px] rounded-full" : "h-[38px] px-[40px] flex-row items-center gap-[8px] rounded-full"}
              style={{
                backgroundColor: headerMode() === "search" ? bluePillBg() : "transparent",
                borderWidth: headerMode() === "search" ? 1 : 0,
                borderColor: headerMode() === "search" ? bluePillBorder() : "transparent",
              }}
            >
              <MiniIcon
                kind="search"
                color={headerMode() === "search" ? bluePillText() : textSecondary()}
                size={14}
              />
              <Text
                class="text-[13px] leading-[17px] font-bold"
                style={{ color: headerMode() === "search" ? textPrimary() : textSecondary() }}
              >
                搜索
              </Text>
            </View>

            <View
              role="button"
              accessibilityLabel="本地"
              onPress={() => headerMode.set("local")}
              class={props.compact ? "h-[36px] px-[22px] flex-row items-center gap-[6px] rounded-full" : "h-[38px] px-[40px] flex-row items-center gap-[8px] rounded-full"}
              style={{
                backgroundColor: headerMode() === "local" ? bluePillBg() : "transparent",
                borderWidth: headerMode() === "local" ? 1 : 0,
                borderColor: headerMode() === "local" ? bluePillBorder() : "transparent",
              }}
            >
              <MiniIcon
                kind="local"
                color={headerMode() === "local" ? bluePillText() : textSecondary()}
                size={14}
              />
              <Text
                class="text-[13px] leading-[17px] font-bold"
                style={{ color: headerMode() === "local" ? textPrimary() : textSecondary() }}
              >
                本地
              </Text>
            </View>
          </View>

          <View class="flex-row items-center gap-[8px]">
            {props.compact ? (
              <View
                role="button"
                onPress={props.onToggleTheme}
                class="h-[34px] px-[10px] rounded-full items-center justify-center"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <Text class="text-[12px] leading-[15px] font-bold" style={{ color: textPrimary() }}>
                  {dark() ? "浅色" : "深色"}
                </Text>
              </View>
            ) : null}
            <View
              role="button"
              accessibilityLabel="切换布局"
              onPress={() => customizing.update((v) => !v)}
              class="w-[34px] h-[34px] rounded-full items-center justify-center"
              style={{
                backgroundColor: customizing() ? bluePillBg() : pillBg(),
                borderWidth: 1,
                borderColor: customizing() ? bluePillBorder() : pillBorder(),
              }}
            >
              <MiniIcon
                kind="layout"
                color={customizing() ? bluePillText() : textSecondary()}
                size={15}
              />
            </View>
          </View>
        </View>

        {/* Row 2: Action Strip (`Pixiv ▾`, `本地采集池`, `图源显隐`, `标签工作台`, `关注与订阅`) */}
        <Scroll horizontal={true}>
          <View class="flex-row items-center gap-[8px]">
            <View
              role="button"
              onPress={() => sourceIdx.update((i) => (i + 1) % SOURCE_OPTIONS.length)}
              class="h-[34px] px-[14px] rounded-full flex-row items-center gap-[6px]"
              style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
            >
              <Text class="text-[13px] leading-[17px] font-bold" style={{ color: textPrimary() }}>
                {SOURCE_OPTIONS[sourceIdx()]}
              </Text>
              <MiniIcon kind="chevron" color={textSecondary()} size={12} />
            </View>

            {ACTION_PILLS.map((label) => (
              <View
                role="button"
                onPress={() => runSearch(label)}
                class="h-[34px] px-[14px] rounded-full items-center justify-center"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <Text class="text-[12.5px] leading-[16px] font-semibold" style={{ color: textPrimary() }}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </Scroll>

        {/* Row 3: Media Filter Pills (`全部`, `插画`, `漫画`, `动图`, `小说`) */}
        <Scroll horizontal={true}>
          <View class="flex-row items-center gap-[6px]">
            {MEDIA_PILLS.map((item) => {
              const active = mediaPill() === item.id;
              return (
                <View
                  role="button"
                  onPress={() => mediaPill.set(item.id)}
                  class="h-[28px] px-[13px] rounded-full items-center justify-center"
                  style={{
                    backgroundColor: active ? bluePillBg() : pillBg(),
                    borderWidth: 1,
                    borderColor: active ? bluePillBorder() : pillBorder(),
                  }}
                >
                  <Text
                    class="text-[12px] leading-[15px] font-bold"
                    style={{ color: active ? bluePillText() : textSecondary() }}
                  >
                    {item.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Scroll>
      </View>

      {/* ============ SCROLLABLE CONTENT: BOARD OR FILTERED RESULTS ============ */}
      <Scroll class="flex-1">
        {showResults() ? (
          <View class={props.compact ? "px-[14px] pt-[8px] pb-[106px] gap-[14px]" : "px-[22px] pt-[8px] pb-[28px] gap-[14px]"}>
            <View class="flex-row items-center justify-between gap-[10px]">
              <View class="flex-row items-center gap-[10px]">
                <View
                  role="button"
                  onPress={() => showResults.set(false)}
                  class="h-[32px] px-[12px] rounded-full flex-row items-center gap-[4px]"
                  style={{ backgroundColor: bluePillBg(), borderWidth: 1, borderColor: bluePillBorder() }}
                >
                  <MiniIcon kind="back" color={bluePillText()} size={13} />
                  <Text class="text-[12px] leading-[15px] font-bold" style={{ color: bluePillText() }}>
                    返回看板
                  </Text>
                </View>
                <Text class="text-[15px] leading-[20px] font-extrabold" style={{ color: textPrimary() }}>
                  {activeQuery() ? `搜索结果 · ${activeQuery()}` : "搜索结果"}
                </Text>
              </View>
              <Text class="text-[11px] leading-[15px]" style={{ color: textMuted() }}>
                {`${filteredArtworks().length} 项 · 轻触卡片打开详情`}
              </Text>
            </View>

            <View class={props.compact ? "flex-row flex-wrap gap-[10px]" : "flex-row flex-wrap gap-[12px]"}>
              {filteredArtworks().map((art) => (
                <PtiloOverlayArtworkCard
                  artwork={art}
                  width={props.compact ? props.mobileCardWidth() : undefined}
                  height={props.compact ? props.mobileCardHeight() : undefined}
                  bookmarked={() => props.bookmarkedIds().includes(art.id)}
                  isDark={props.isDark}
                  onOpenDetail={() => props.onOpenDetail(art.id)}
                  onToggleBookmark={() => props.onToggleBookmark(art.id)}
                />
              ))}
            </View>
          </View>
        ) : (
          <View class={props.compact ? "px-[14px] pt-[6px] pb-[110px] gap-[12px]" : "px-[22px] pt-[6px] pb-[28px] gap-[12px]"}>
            {/* Section Title Row: Blue vertical bar + `搜索小组件看板` + `定制布局` */}
            <View class="flex-row items-center justify-between pt-[2px] pb-[2px]">
              <View class="flex-row items-center gap-[8px]">
                <View class="w-[3px] h-[15px] rounded-full" style={{ backgroundColor: accentBlue }} />
                <Text class="text-[14.5px] leading-[19px] font-bold" style={{ color: textPrimary() }}>
                  搜索小组件看板
                </Text>
              </View>
              <View
                role="button"
                onPress={() => customizing.update((v) => !v)}
                class="h-[30px] px-[12px] rounded-full flex-row items-center gap-[6px]"
                style={{
                  backgroundColor: customizing() ? bluePillBg() : pillBg(),
                  borderWidth: 1,
                  borderColor: customizing() ? bluePillBorder() : pillBorder(),
                }}
              >
                <MiniIcon kind="layout" color={customizing() ? bluePillText() : textSecondary()} size={13} />
                <Text
                  class="text-[12px] leading-[15px] font-semibold"
                  style={{ color: customizing() ? bluePillText() : textSecondary() }}
                >
                  定制布局
                </Text>
              </View>
            </View>

            {/* WIDGET 1: 搜索与筛选 */}
            <View
              class="rounded-[18px] p-[16px] gap-[14px]"
              style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: cardBorder() }}
            >
              <View class="flex-row items-center gap-[10px]">
                {renderWidgetIcon("chart")}
                <View class="flex-col gap-[1px]">
                  <Text class="text-[14px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                    搜索与筛选
                  </Text>
                  <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                    关键词、分类与筛选条件
                  </Text>
                </View>
              </View>

              {/* Energy-glow Search Pill */}
              <View class="relative">
                <EnergySearchHalo isDark={props.isDark} />
                <View
                  class="h-[50px] rounded-full flex-row items-center px-[7px] gap-[8px]"
                  style={{
                    backgroundColor: inputBg(),
                    borderWidth: 1,
                    borderColor: inputBorder(),
                  }}
                >
                  <View
                    role="button"
                    onPress={() => inputModeIdx.update((i) => (i + 1) % INPUT_MODES.length)}
                    class="h-[34px] px-[11px] rounded-full flex-row items-center gap-[4px] shrink-0"
                    style={{
                      backgroundColor: dark() ? "#1E2635" : "#EEF3FB",
                      borderWidth: 1,
                      borderColor: dark() ? "#2D394F" : "#D4DFEF",
                    }}
                  >
                    <MiniIcon kind="bolt" color={bluePillText()} size={12} />
                    <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
                      {INPUT_MODES[inputModeIdx()]}
                    </Text>
                    <MiniIcon kind="chevron" color={textSecondary()} size={11} />
                  </View>

                  <View class="flex-1 overflow-hidden">
                    <Text
                      class="text-[13.5px] leading-[18px]"
                      numberOfLines={1}
                      style={{ color: activeQuery() ? textPrimary() : textMuted() }}
                    >
                      {activeQuery()
                        ? activeQuery()
                        : props.compact
                          ? "搜索标签、作品或ID…"
                          : "搜索标签、作品名或角色，或输入ID与网址…"}
                    </Text>
                  </View>

                  <View
                    role="button"
                    accessibilityLabel="提交搜索"
                    onPress={() => runSearch(activeQuery())}
                    class="h-[36px] px-[20px] rounded-full items-center justify-center shrink-0"
                    style={{ backgroundColor: accentBlue }}
                  >
                    <Text class="text-[13px] leading-[16px] font-bold" style={{ color: "#FFFFFF" }}>
                      搜索
                    </Text>
                  </View>
                </View>
              </View>

              {/* Full-width 3-way Segmented Tabs (`插画 / 画师 / 小说`) + Right `筛选 (1)` */}
              <View class="flex-row items-center gap-[8px]">
                <View class="flex-1 flex-row items-center gap-[4px]">
                  {CATEGORY_TABS.map((tab) => {
                    const active = categoryTab() === tab.id;
                    return (
                      <View
                        role="button"
                        onPress={() => categoryTab.set(tab.id)}
                        class="flex-1 h-[38px] rounded-full flex-row items-center justify-center gap-[6px]"
                        style={{
                          backgroundColor: active ? bluePillBg() : pillBg(),
                          borderWidth: 1,
                          borderColor: active ? bluePillBorder() : pillBorder(),
                        }}
                      >
                        <MiniIcon
                          kind={tab.id === "illust" ? "palette" : tab.id === "artist" ? "user" : "book"}
                          color={active ? bluePillText() : textSecondary()}
                          size={14}
                        />
                        <Text
                          class="text-[13px] leading-[16px] font-bold"
                          style={{ color: active ? bluePillText() : textPrimary() }}
                        >
                          {tab.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <View
                  role="button"
                  onPress={() => {
                    if (activeFilters().length === 0) {
                      activeFilters.set(["仅全年龄"]);
                    }
                  }}
                  class="h-[38px] px-[14px] rounded-full flex-row items-center gap-[6px] shrink-0"
                  style={{
                    backgroundColor: bluePillBg(),
                    borderWidth: 1,
                    borderColor: bluePillBorder(),
                  }}
                >
                  <MiniIcon kind="sliders" color={bluePillText()} size={14} />
                  <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: bluePillText() }}>
                    {`筛选 (${activeFilters().length})`}
                  </Text>
                </View>
              </View>

              {/* Active Filter Chips */}
              {activeFilters().length > 0 ? (
                <View class="flex-row flex-wrap items-center gap-[8px]">
                  {activeFilters().map((f) => (
                    <View
                      role="button"
                      onPress={() => activeFilters.update((prev) => prev.filter((x) => x !== f))}
                      class="h-[28px] px-[11px] rounded-full flex-row items-center gap-[6px]"
                      style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                    >
                      <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
                        {f}
                      </Text>
                      <MiniIcon kind="close" color={textSecondary()} size={11} />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {/* ROW 2: 2-Column Bento Split (`搜索预设` + `搜索历史与置顶`) */}
            <View class={props.compact ? "flex-col gap-[12px]" : "flex-row gap-[12px]"}>
              {/* WIDGET 2: 搜索预设 */}
              <View
                class={props.compact ? "rounded-[18px] p-[16px] gap-[14px]" : "flex-1 rounded-[18px] p-[16px] gap-[14px]"}
                style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: cardBorder() }}
              >
                <View class="flex-row items-center justify-between gap-[8px]">
                  <View class="flex-row items-center gap-[10px]">
                    {renderWidgetIcon("bookmark")}
                    <View class="flex-col gap-[1px]">
                      <Text class="text-[14px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                        搜索预设
                      </Text>
                      <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                        共 2 个预设 · 1 个更新
                      </Text>
                    </View>
                  </View>
                  <View
                    class="h-[24px] px-[10px] rounded-full items-center justify-center"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                      1 更新
                    </Text>
                  </View>
                </View>

                <View class="flex-row flex-wrap items-center gap-[8px]">
                  <View
                    role="button"
                    onPress={() => runSearch("白面鸮")}
                    class="h-[34px] pl-[12px] pr-[8px] rounded-full flex-row items-center gap-[6px]"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                      白面鸮 · 1000+
                    </Text>
                    <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                      128篇
                    </Text>
                    <View
                      class="h-[20px] px-[7px] rounded-full items-center justify-center"
                      style={{ backgroundColor: accentBlue }}
                    >
                      <Text class="text-[10.5px] leading-[13px] font-bold" style={{ color: "#FFFFFF" }}>
                        +3
                      </Text>
                    </View>
                    <MiniIcon kind="dots" color={textSecondary()} size={12} />
                  </View>

                  <View
                    role="button"
                    onPress={() => runSearch("明日方舟 风景")}
                    class="h-[34px] pl-[12px] pr-[8px] rounded-full flex-row items-center gap-[6px]"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                      明日方舟 风景
                    </Text>
                    <MiniIcon kind="dots" color={textSecondary()} size={12} />
                  </View>
                </View>
              </View>

              {/* WIDGET 3: 搜索历史与置顶 */}
              <View
                class={props.compact ? "rounded-[18px] p-[16px] gap-[12px]" : "flex-1 rounded-[18px] p-[16px] gap-[12px]"}
                style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: cardBorder() }}
              >
                <View class="flex-row items-center justify-between gap-[8px]">
                  <View class="flex-row items-center gap-[10px]">
                    {renderWidgetIcon("clock")}
                    <View class="flex-col gap-[1px]">
                      <Text class="text-[14px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                        搜索历史与置顶
                      </Text>
                      <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                        {`置顶 ${pinnedTags().length} 条 · 历史 ${historyTags().length} 条`}
                      </Text>
                    </View>
                  </View>
                  <View
                    class="h-[24px] px-[10px] rounded-full items-center justify-center"
                    style={{ backgroundColor: bluePillBg(), borderWidth: 1, borderColor: bluePillBorder() }}
                  >
                    <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: bluePillText() }}>
                      {`${pinnedTags().length} 置顶`}
                    </Text>
                  </View>
                </View>

                <View class="flex-row items-center justify-end gap-[6px]">
                  <View
                    role="button"
                    onPress={() => historyHidden.update((v) => !v)}
                    class="h-[24px] px-[10px] rounded-full items-center justify-center"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                      {historyHidden() ? "显示" : "显隐"}
                    </Text>
                  </View>
                  <View
                    role="button"
                    onPress={() => historyTags.set([])}
                    class="h-[24px] px-[10px] rounded-full items-center justify-center"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                      清空
                    </Text>
                  </View>
                </View>

                {!historyHidden() ? (
                  <View class="flex-row flex-wrap items-center gap-[6px]">
                    {pinnedTags().map((tag) => (
                      <View
                        role="button"
                        onPress={() => runSearch(tag)}
                        class="h-[28px] px-[10px] rounded-full flex-row items-center gap-[5px]"
                        style={{
                          backgroundColor: bluePillBg(),
                          borderWidth: 1,
                          borderColor: bluePillBorder(),
                        }}
                      >
                        <MiniIcon kind="bookmark" color={bluePillText()} size={11} />
                        <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: bluePillText() }}>
                          {tag}
                        </Text>
                        <MiniIcon kind="close" color={bluePillText()} size={10} />
                      </View>
                    ))}
                    {historyTags().map((tag) => (
                      <View
                        role="button"
                        onPress={() => runSearch(tag)}
                        class="h-[28px] px-[10px] rounded-full flex-row items-center gap-[5px]"
                        style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                      >
                        <Text class="text-[12px] leading-[15px] font-medium" style={{ color: textPrimary() }}>
                          {tag}
                        </Text>
                        <MiniIcon kind="bookmark" color={textSecondary()} size={11} />
                        <MiniIcon kind="close" color={textSecondary()} size={10} />
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>

            {/* WIDGET 4: 收藏标签 */}
            <View
              class="rounded-[18px] p-[16px] gap-[12px]"
              style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: cardBorder() }}
            >
              <View class="flex-row items-center justify-between">
                <View class="flex-row items-center gap-[10px]">
                  {renderWidgetIcon("heart")}
                  <Text class="text-[14px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                    收藏标签
                  </Text>
                </View>
                <View
                  class="w-[26px] h-[24px] rounded-full items-center justify-center"
                  style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                >
                  <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                    {String(favoriteTags().length)}
                  </Text>
                </View>
              </View>

              <View class="flex-row flex-wrap items-center gap-[8px]">
                {favoriteTags().map((tag) => (
                  <View
                    role="button"
                    onPress={() => runSearch(tag)}
                    class="h-[30px] px-[12px] rounded-full flex-row items-center gap-[5px]"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <Text class="text-[12px] leading-[15px] font-bold" style={{ color: textSecondary() }}>
                      #
                    </Text>
                    <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
                      {tag}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* WIDGET 5: 热门标签趋势 */}
            <View
              class="rounded-[18px] p-[16px] gap-[12px]"
              style={{ backgroundColor: cardBg(), borderWidth: 1, borderColor: cardBorder() }}
            >
              <View class="flex-row items-center justify-between gap-[8px]">
                <View class="flex-row items-center gap-[10px]">
                  {renderWidgetIcon("palette")}
                  <View class="flex-col gap-[1px]">
                    <Text class="text-[14px] leading-[18px] font-bold" style={{ color: textPrimary() }}>
                      热门标签趋势
                    </Text>
                    <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                      全站实时热门标签 · 点击快速检索
                    </Text>
                  </View>
                </View>
                <View
                  class="h-[24px] px-[10px] rounded-full items-center justify-center"
                  style={{ backgroundColor: bluePillBg(), borderWidth: 1, borderColor: bluePillBorder() }}
                >
                  <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: bluePillText() }}>
                    6 个趋势
                  </Text>
                </View>
              </View>

              <Scroll horizontal={true}>
                <View class="flex-row gap-[10px]">
                  {TRENDING_CARDS.map((card) => (
                    <View
                      role="button"
                      onPress={() => runSearch(card.label)}
                      class="w-[152px] h-[100px] rounded-[14px] overflow-hidden relative"
                      style={{
                        borderWidth: 1,
                        borderColor: dark() ? "rgba(255,255,255,0.12)" : "rgba(20,23,29,0.12)",
                      }}
                    >
                      <Image
                        src={card.image}
                        class="w-full h-full object-cover"
                      />
                      <View
                        class="absolute inset-x-0 bottom-0 px-[10px] py-[8px] flex-col gap-[1px]"
                        style={{ backgroundColor: "rgba(8,10,15,0.68)" }}
                      >
                        <View class="flex-row items-center justify-between">
                          <Text class="text-[13px] leading-[16px] font-extrabold" style={{ color: "#FFFFFF" }}>
                            {card.label}
                          </Text>
                          <View
                            class="px-[6px] py-[1px] rounded-full"
                            style={{ backgroundColor: card.accent }}
                          >
                            <Text class="text-[9.5px] leading-[12px] font-bold" style={{ color: "#FFFFFF" }}>
                              {card.count}
                            </Text>
                          </View>
                        </View>
                        <Text class="text-[10.5px] leading-[13px]" style={{ color: "rgba(255,255,255,0.78)" }}>
                          {card.jp}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </Scroll>
            </View>
          </View>
        )}
      </Scroll>
    </View>
  );
}

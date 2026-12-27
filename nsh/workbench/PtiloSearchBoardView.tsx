/**
 * Ptilo Search Super Board ("搜索小组件看板") — 1:1 aligned to the live Flutter baselines:
 * - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
 * - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`
 * - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-edit.png`
 * - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-filter.png`
 */

import { Canvas, Scroll, signal, Text, View } from "nsh";
import { Input } from "nsh/base";
import { homedir } from "os";
import { run as runProcess } from "process";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../packages/venire-ui/src/components/cards";

type SearchHeaderMode = "search" | "local";
type SearchMediaPill = "all" | "illust" | "manga" | "ugoira" | "novel";
type SearchCategoryTab = "works" | "artist" | "novel";
type SearchInputMode = "智能" | "精确" | "画师" | "ID";
type GroupMode = "grouped" | "timeline";

export interface PtiloSearchBoardViewProps {
  compact: boolean;
  isDark: () => boolean;
  onToggleTheme: () => void;
  onPressBack?: () => void;
  artworks: () => readonly PtiloOverlayArtworkData[];
  bookmarkedIds: () => readonly string[];
  onToggleBookmark: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onSearchRemote?: (opts: {
    query: string;
    source: string;
    mediaPill: SearchMediaPill;
    sortLabel: string;
  }) => Promise<readonly PtiloOverlayArtworkData[]>;
  mobileCardWidth: () => number;
  mobileCardHeight: () => number;
}

const SOURCE_OPTIONS = ["Pixiv", "Danbooru", "Gelbooru", "Yande.re", "Konachan"] as const;
const MEDIA_PILLS: readonly { id: SearchMediaPill; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];
const CATEGORY_TABS: readonly { id: SearchCategoryTab; label: string }[] = [
  { id: "works", label: "作品" },
  { id: "artist", label: "画师" },
  { id: "novel", label: "小说" },
];
const INPUT_MODES: readonly SearchInputMode[] = ["智能", "精确", "画师", "ID"];

interface PresetGroup {
  readonly category: string;
  readonly icon: "role" | "design" | "hash";
  readonly items: readonly { label: string; count: string }[];
}

const PRESET_GROUPS: readonly PresetGroup[] = [
  {
    category: "角色",
    icon: "role",
    items: [
      { label: "白面鸮（明日方舟）", count: "2834篇" },
      { label: "佩丽卡（终末地）", count: "1665篇" },
    ],
  },
  {
    category: "场景",
    icon: "design",
    items: [
      { label: "玻璃花房 · 逆光", count: "420篇" },
    ],
  },
  {
    category: "通用",
    icon: "hash",
    items: [
      { label: "厚涂 · 10000users入り", count: "2413篇" },
      { label: "雨夜霓虹站台", count: "360篇" },
      { label: "海岸物语 日常漫画", count: "128篇" },
      { label: "原创风景 4K壁纸", count: "892篇" },
    ],
  },
];

interface HistoryGroup {
  readonly category: string;
  readonly icon: "role" | "anime" | "game" | "hash" | "tag";
  readonly items: readonly { label: string; pinned?: boolean }[];
}

const INITIAL_HISTORY_GROUPS: readonly HistoryGroup[] = [
  {
    category: "角色",
    icon: "role",
    items: [{ label: "白面鸮（明日方舟）", pinned: true }],
  },
  {
    category: "动画",
    icon: "anime",
    items: [{ label: "魔卡少女樱" }],
  },
  {
    category: "游戏",
    icon: "game",
    items: [{ label: "蔚蓝档案" }, { label: "明日方舟：终末地" }],
  },
  {
    category: "通用",
    icon: "hash",
    items: [{ label: "厚涂风景" }],
  },
  {
    category: "未分类",
    icon: "tag",
    items: [
      { label: "雨夜电车" },
      { label: "玻璃温室" },
      { label: "scenery [Danbooru]" },
    ],
  },
];

type IconKind =
  | "clover"
  | "search"
  | "local"
  | "translate"
  | "chevron"
  | "user"
  | "sliders"
  | "grid"
  | "moreH"
  | "globe"
  | "category"
  | "timeline"
  | "layout"
  | "bolt"
  | "palette"
  | "book"
  | "clock"
  | "bookmark"
  | "dotsV"
  | "close"
  | "back"
  | "panel"
  | "check"
  | "role"
  | "design"
  | "hash"
  | "anime"
  | "game"
  | "tag";

function SearchIcon(props: { kind: IconKind; color: string; size?: number }) {
  const dim = props.size ?? 14;
  return (
    <Canvas
      class={`w-[${dim}px] h-[${dim}px] shrink-0`}
      draw={(cx, sz) => {
        const s = Math.min(sz.width, sz.height);
        const u = s / 24;
        cx.strokeStyle = props.color;
        cx.fillStyle = props.color;
        cx.lineWidth = 1.9 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";

        switch (props.kind) {
          case "clover": {
            const pts = [
              [12, 6.5],
              [17.5, 12],
              [12, 17.5],
              [6.5, 12],
            ];
            for (const [px, py] of pts) {
              cx.beginPath();
              cx.arc(px * u, py * u, 4.4 * u, 0, Math.PI * 2);
              cx.fill();
            }
            cx.fillStyle = "#10130E";
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 2.2 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          }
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
            cx.rect(5 * u, 6.5 * u, 14 * u, 4 * u);
            cx.rect(5 * u, 13.5 * u, 14 * u, 4 * u);
            cx.fill();
            break;
          case "translate":
            cx.beginPath();
            cx.moveTo(4 * u, 7 * u);
            cx.lineTo(13 * u, 7 * u);
            cx.moveTo(8.5 * u, 4.5 * u);
            cx.lineTo(8.5 * u, 7 * u);
            cx.moveTo(11 * u, 7 * u);
            cx.quadraticCurveTo(9.5 * u, 13 * u, 5 * u, 16 * u);
            cx.moveTo(6.5 * u, 10 * u);
            cx.lineTo(11.5 * u, 15 * u);
            cx.moveTo(13.5 * u, 19 * u);
            cx.lineTo(16.5 * u, 11 * u);
            cx.lineTo(19.5 * u, 19 * u);
            cx.moveTo(14.6 * u, 16.5 * u);
            cx.lineTo(18.4 * u, 16.5 * u);
            cx.stroke();
            break;
          case "chevron":
            cx.beginPath();
            cx.moveTo(6.5 * u, 9.5 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.lineTo(17.5 * u, 9.5 * u);
            cx.stroke();
            break;
          case "user":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.2 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(12 * u, 9.5 * u, 2.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(7.5 * u, 17.8 * u);
            cx.quadraticCurveTo(12 * u, 14.2 * u, 16.5 * u, 17.8 * u);
            cx.stroke();
            break;
          case "sliders":
            cx.beginPath();
            cx.moveTo(4.5 * u, 8 * u);
            cx.lineTo(19.5 * u, 8 * u);
            cx.moveTo(4.5 * u, 16 * u);
            cx.lineTo(19.5 * u, 16 * u);
            cx.stroke();
            cx.beginPath();
            cx.arc(15 * u, 8 * u, 2.1 * u, 0, Math.PI * 2);
            cx.arc(9 * u, 16 * u, 2.1 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "grid":
            for (const gy of [7, 12, 17]) {
              for (const gx of [7, 12, 17]) {
                cx.beginPath();
                cx.arc(gx * u, gy * u, 1.45 * u, 0, Math.PI * 2);
                cx.fill();
              }
            }
            break;
          case "moreH":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.2 * u, 0, Math.PI * 2);
            cx.stroke();
            for (const mx of [8.5, 12, 15.5]) {
              cx.beginPath();
              cx.arc(mx * u, 12 * u, 1.2 * u, 0, Math.PI * 2);
              cx.fill();
            }
            break;
          case "globe":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(4.5 * u, 12 * u);
            cx.lineTo(19.5 * u, 12 * u);
            cx.moveTo(12 * u, 4 * u);
            cx.quadraticCurveTo(15.5 * u, 12 * u, 12 * u, 20 * u);
            cx.moveTo(12 * u, 4 * u);
            cx.quadraticCurveTo(8.5 * u, 12 * u, 12 * u, 20 * u);
            cx.stroke();
            break;
          case "category":
            cx.beginPath();
            cx.moveTo(12 * u, 5 * u);
            cx.lineTo(15.5 * u, 10.5 * u);
            cx.lineTo(8.5 * u, 10.5 * u);
            cx.closePath();
            cx.stroke();
            cx.beginPath();
            cx.arc(8 * u, 16.5 * u, 2.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.rect(13.5 * u, 14 * u, 5 * u, 5 * u);
            cx.stroke();
            break;
          case "timeline":
            cx.beginPath();
            cx.moveTo(4 * u, 16 * u);
            cx.lineTo(9.5 * u, 10.5 * u);
            cx.lineTo(13.5 * u, 14 * u);
            cx.lineTo(20 * u, 7.5 * u);
            cx.stroke();
            break;
          case "layout":
            cx.beginPath();
            cx.rect(4.5 * u, 4.5 * u, 6.2 * u, 6.2 * u);
            cx.rect(4.5 * u, 13.3 * u, 6.2 * u, 6.2 * u);
            cx.rect(13.3 * u, 13.3 * u, 6.2 * u, 6.2 * u);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(16.4 * u, 5 * u);
            cx.lineTo(16.4 * u, 10.2 * u);
            cx.moveTo(13.8 * u, 7.6 * u);
            cx.lineTo(19 * u, 7.6 * u);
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
          case "palette":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.fill();
            cx.fillStyle = "#293D16";
            cx.beginPath();
            cx.arc(9 * u, 9.5 * u, 1.4 * u, 0, Math.PI * 2);
            cx.arc(14.5 * u, 9 * u, 1.4 * u, 0, Math.PI * 2);
            cx.arc(9 * u, 14.5 * u, 1.4 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "book":
            cx.beginPath();
            cx.rect(5 * u, 5 * u, 14 * u, 14 * u);
            cx.moveTo(9.5 * u, 5 * u);
            cx.lineTo(9.5 * u, 19 * u);
            cx.stroke();
            break;
          case "clock":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(12 * u, 7.5 * u);
            cx.lineTo(12 * u, 12 * u);
            cx.lineTo(15.5 * u, 14.2 * u);
            cx.stroke();
            break;
          case "bookmark":
            cx.beginPath();
            cx.moveTo(7 * u, 4.5 * u);
            cx.lineTo(17 * u, 4.5 * u);
            cx.lineTo(17 * u, 19.5 * u);
            cx.lineTo(12 * u, 15.5 * u);
            cx.lineTo(7 * u, 19.5 * u);
            cx.closePath();
            cx.stroke();
            break;
          case "dotsV":
            for (const dy of [6, 12, 18]) {
              cx.beginPath();
              cx.arc(12 * u, dy * u, 1.4 * u, 0, Math.PI * 2);
              cx.fill();
            }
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
            cx.moveTo(15 * u, 6 * u);
            cx.lineTo(8.5 * u, 12 * u);
            cx.lineTo(15 * u, 18 * u);
            cx.stroke();
            break;
          case "panel":
            cx.beginPath();
            cx.rect(4 * u, 5.5 * u, 16 * u, 13 * u);
            cx.moveTo(13.5 * u, 5.5 * u);
            cx.lineTo(13.5 * u, 18.5 * u);
            cx.stroke();
            break;
          case "check":
            cx.beginPath();
            cx.moveTo(5.5 * u, 12.5 * u);
            cx.lineTo(10 * u, 17 * u);
            cx.lineTo(18.5 * u, 7.5 * u);
            cx.stroke();
            break;
          case "role":
            cx.beginPath();
            cx.arc(9 * u, 11 * u, 4 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(15.5 * u, 12.5 * u, 3.5 * u, 0, Math.PI * 2);
            cx.stroke();
            break;
          case "design":
            cx.beginPath();
            cx.moveTo(6 * u, 18 * u);
            cx.lineTo(18 * u, 6 * u);
            cx.moveTo(6 * u, 6 * u);
            cx.lineTo(18 * u, 18 * u);
            cx.stroke();
            break;
          case "hash":
            cx.beginPath();
            cx.moveTo(9 * u, 5 * u);
            cx.lineTo(7.5 * u, 19 * u);
            cx.moveTo(16.5 * u, 5 * u);
            cx.lineTo(15 * u, 19 * u);
            cx.moveTo(5 * u, 9.5 * u);
            cx.lineTo(19 * u, 9.5 * u);
            cx.moveTo(4.5 * u, 14.5 * u);
            cx.lineTo(18.5 * u, 14.5 * u);
            cx.stroke();
            break;
          case "anime":
            cx.beginPath();
            cx.rect(4.5 * u, 6.5 * u, 15 * u, 11 * u);
            cx.moveTo(9 * u, 4.5 * u);
            cx.lineTo(12 * u, 6.5 * u);
            cx.lineTo(15 * u, 4.5 * u);
            cx.stroke();
            break;
          case "game":
            cx.beginPath();
            cx.rect(4.5 * u, 8 * u, 15 * u, 9 * u);
            cx.moveTo(8 * u, 12.5 * u);
            cx.lineTo(11 * u, 12.5 * u);
            cx.moveTo(9.5 * u, 11 * u);
            cx.lineTo(9.5 * u, 14 * u);
            cx.stroke();
            break;
          case "tag":
            cx.beginPath();
            cx.moveTo(5 * u, 6 * u);
            cx.lineTo(14.5 * u, 6 * u);
            cx.lineTo(19.5 * u, 12 * u);
            cx.lineTo(14.5 * u, 18 * u);
            cx.lineTo(5 * u, 18 * u);
            cx.closePath();
            cx.stroke();
            break;
        }
      }}
    />
  );
}

export function PtiloSearchBoardView(props: PtiloSearchBoardViewProps) {
  const headerMode = signal<SearchHeaderMode>("search");
  const sourceIdx = signal(0);
  const mediaPill = signal<SearchMediaPill>("all");
  const categoryTab = signal<SearchCategoryTab>("works");
  const inputModeIdx = signal(0);
  const presetGroupMode = signal<GroupMode>("grouped");
  const historyGroupMode = signal<GroupMode>("grouped");
  const historyHidden = signal(false);
  const translateOn = signal(true);
  const customizing = signal(false);
  const filterOpen = signal(false);
  const filterSort = signal("最新");
  const filterUsers = signal("不限");
  const filterBookmarks = signal("300+");
  const showResults = signal(false);
  const activeQuery = signal("");
  const queryDraft = signal("");
  const presetGroups = signal<readonly PresetGroup[]>(PRESET_GROUPS);
  const historyGroups = signal<readonly HistoryGroup[]>(INITIAL_HISTORY_GROUPS);
  const hydratedFreya = signal(false);

  // Dynamically hydrate from local ~/.freya/projects/ptilo/database/ptilo_rust.db when permitted
  if (!hydratedFreya()) {
    hydratedFreya.set(true);
    try {
      const home = homedir();
      if (home) {
        const dbPath = `${home}/.freya/projects/ptilo/database/ptilo_rust.db`;
        void runProcess("sqlite3", [
          "-readonly",
          "-json",
          dbPath,
          "SELECT name, query, collectedCount FROM ptilo_search_presets ORDER BY sortOrder ASC, updatedAt DESC LIMIT 12;",
        ])
          .then((res) => {
            if (res.code !== 0 || !res.stdout.trim()) return;
            const rows = JSON.parse(res.stdout) as Array<{
              name?: string;
              query?: string;
              collectedCount?: number;
            }>;
            if (!Array.isArray(rows) || rows.length === 0) return;
            const mapped = rows
              .filter((r) => (r.name || r.query || "").trim().length > 0)
              .map((r) => ({
                label: (r.name || r.query || "").trim(),
                count: `${r.collectedCount ?? 0}篇`,
              }));
            if (mapped.length > 0) {
              presetGroups.set([
                { category: "本地预设", icon: "hash", items: mapped },
              ]);
            }
          })
          .catch(() => {});

        void runProcess("sqlite3", [
          "-readonly",
          "-json",
          dbPath,
          "SELECT term, isPinned FROM ptilo_search_history_by_provider ORDER BY isPinned DESC, updatedAt DESC LIMIT 14;",
        ])
          .then((res) => {
            if (res.code !== 0 || !res.stdout.trim()) return;
            const rows = JSON.parse(res.stdout) as Array<{
              term?: string;
              isPinned?: number;
            }>;
            if (!Array.isArray(rows) || rows.length === 0) return;
            const pinned = rows
              .filter((r) => r.isPinned === 1 && (r.term || "").trim())
              .map((r) => ({ label: (r.term || "").trim(), pinned: true }));
            const recent = rows
              .filter((r) => r.isPinned !== 1 && (r.term || "").trim())
              .map((r) => ({ label: (r.term || "").trim() }));
            const next: HistoryGroup[] = [];
            if (pinned.length > 0) {
              next.push({ category: "置顶", icon: "role", items: pinned });
            }
            if (recent.length > 0) {
              next.push({ category: "最近搜索", icon: "tag", items: recent });
            }
            if (next.length > 0) {
              historyGroups.set(next);
            }
          })
          .catch(() => {});
      }
    } catch {
      // Fallback to clean default presets/history when sandboxed or on mobile
    }
  }
  const previewArtworkId = signal<string | null>(null);
  const removedHistory = signal<readonly string[]>([]);
  const remoteResults = signal<readonly PtiloOverlayArtworkData[] | null>(null);
  const searching = signal(false);
  const searchError = signal<string | null>(null);
  let searchSeq = 0;

  const dark = () => props.isDark();
  const rootBg = () => (dark() ? "#10130E" : "#F6F8F3");
  const sidePaneBg = () => (dark() ? "#151912" : "#EDF2E7");
  const pillBg = () => (dark() ? "#1E231B" : "#E8EDE3");
  const pillBorder = () => (dark() ? "#2D3428" : "#D3DCCB");
  const activePillBg = () => (dark() ? "#2E3D21" : "#D6E8C4");
  const activePillText = () => (dark() ? "#C6E5A6" : "#25490F");
  const searchCardBg = () => (dark() ? "#283D16" : "#E3F0D6");
  const searchInputBg = () => (dark() ? "#222A1C" : "#FFFFFF");
  const searchBtnBg = () => (dark() ? "#A7D37C" : "#3E6B1E");
  const searchBtnText = () => (dark() ? "#142307" : "#FFFFFF");
  const historyCardBg = () => (dark() ? "#123C3C" : "#E1F2F2");
  const historyChipBg = () => (dark() ? "#1B2422" : "#FFFFFF");
  const pinnedChipBg = () => (dark() ? "#39551E" : "#CBE3B2");
  const pinnedChipText = () => (dark() ? "#D9F2BE" : "#1F3F0A");
  const textPrimary = () => (dark() ? "#EFF3EB" : "#161B13");
  const textSecondary = () => (dark() ? "#9DA696" : "#566050");
  const textMuted = () => (dark() ? "#788173" : "#737D6D");
  const accentGreen = () => (dark() ? "#A7D37C" : "#3E6B1E");
  const catTeal = () => (dark() ? "#74C7C7" : "#1B6E6E");

  const runSearch = (queryText: string) => {
    const trimmed = queryText.trim();
    queryDraft.set(trimmed);
    activeQuery.set(trimmed);
    showResults.set(true);
    searchError.set(null);

    if (props.onSearchRemote) {
      const seq = ++searchSeq;
      searching.set(true);
      void props
        .onSearchRemote({
          query: trimmed,
          source: SOURCE_OPTIONS[sourceIdx()],
          mediaPill: mediaPill(),
          sortLabel: filterSort(),
        })
        .then((items) => {
          if (seq !== searchSeq) return;
          remoteResults.set(items);
        })
        .catch((err) => {
          if (seq !== searchSeq) return;
          searchError.set(err instanceof Error ? err.message : String(err));
        })
        .finally(() => {
          if (seq === searchSeq) searching.set(false);
        });
    }
  };

  const filteredArtworks = () => {
    const remote = remoteResults();
    if (remote && showResults()) return remote;
    const list = props.artworks();
    const q = activeQuery().trim().toLowerCase().replace(/^#/, "");
    if (!q) return list;
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = list.filter((art) => {
      const hay = [
        art.title,
        art.artistName,
        ...(art.tags ?? []).map((t) => t.name),
      ]
        .join(" ")
        .toLowerCase();
      return terms.some((t) => hay.includes(t));
    });
    return hits.length > 0 ? hits : list;
  };

  const previewArtwork = () => {
    const id = previewArtworkId();
    if (!id) return null;
    return (
      remoteResults()?.find((a) => a.id === id) ??
      props.artworks().find((a) => a.id === id) ??
      null
    );
  };

  return (
    <View class="flex-1 flex-row relative" style={{ backgroundColor: rootBg() }}>
      {/* ============ MAIN SEARCH COLUMN ============ */}
      <View class="flex-1 flex-col overflow-hidden">
        {/* Top Header Block matching `tab-search.png` */}
        <View
          class={props.compact ? "px-[14px] pb-[8px] gap-[10px]" : "px-[18px] pt-[12px] pb-[10px] gap-[10px]"}
          style={{ paddingTop: props.compact ? 42 : 12, backgroundColor: rootBg() }}
        >
          {/* Row 1: Title (`搜索`) + Mobile quick actions */}
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[10px]">
              {props.compact ? (
                <View
                  role="button"
                  onPress={() => {
                    if (showResults() || headerMode() === "local") {
                      showResults.set(false);
                      headerMode.set("search");
                    } else if (props.onPressBack) {
                      props.onPressBack();
                    }
                  }}
                  class="w-[32px] h-[32px] rounded-full items-center justify-center"
                  style={{ backgroundColor: activePillBg() }}
                >
                  <SearchIcon kind="back" color={activePillText()} size={15} />
                </View>
              ) : (
                <SearchIcon kind="clover" color={accentGreen()} size={22} />
              )}
              <Text class="text-[20px] leading-[24px] font-extrabold" style={{ color: textPrimary() }}>
                搜索
              </Text>
            </View>

            {props.compact ? (
              <View class="flex-row items-center gap-[6px]">
                <View
                  role="button"
                  onPress={props.onToggleTheme}
                  class="h-[30px] px-[10px] rounded-full items-center justify-center"
                  style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                >
                  <Text class="text-[11.5px] leading-[15px] font-bold" style={{ color: textPrimary() }}>
                    {dark() ? "浅色" : "深色"}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Row 2: Compact Icon Segmented `搜索/本地` + Right Utility Cluster (`文A ▾`, `👤`, `🎛`, `⊞`, `⋯`) */}
          <View class="flex-row items-center justify-between gap-[8px]">
            <View
              class="flex-row items-center rounded-full overflow-hidden"
              style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
            >
              <View
                role="button"
                accessibilityLabel="搜索模式"
                onPress={() => headerMode.set("search")}
                class="w-[42px] h-[34px] items-center justify-center rounded-full"
                style={{ backgroundColor: headerMode() === "search" ? activePillBg() : "transparent" }}
              >
                <SearchIcon
                  kind="search"
                  color={headerMode() === "search" ? activePillText() : textSecondary()}
                  size={15}
                />
              </View>
              <View
                role="button"
                accessibilityLabel="本地"
                onPress={() => headerMode.set("local")}
                class="w-[42px] h-[34px] items-center justify-center rounded-full"
                style={{ backgroundColor: headerMode() === "local" ? activePillBg() : "transparent" }}
              >
                <SearchIcon
                  kind="local"
                  color={headerMode() === "local" ? activePillText() : textSecondary()}
                  size={15}
                />
              </View>
            </View>

            <View class="flex-row items-center gap-[8px]">
              {/* Translate toggle + chevron */}
              <View
                class="flex-row items-center rounded-full overflow-hidden"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <View
                  role="button"
                  onPress={() => translateOn.update((v) => !v)}
                  class="w-[34px] h-[34px] items-center justify-center rounded-full"
                  style={{ backgroundColor: translateOn() ? activePillBg() : "transparent" }}
                >
                  <SearchIcon
                    kind="translate"
                    color={translateOn() ? activePillText() : textSecondary()}
                    size={15}
                  />
                </View>
                <View class="w-[28px] h-[34px] items-center justify-center">
                  <SearchIcon kind="chevron" color={textSecondary()} size={12} />
                </View>
              </View>

              {/* Connected 4-icon utility pill */}
              <View
                class="flex-row items-center rounded-full overflow-hidden"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <View class="w-[34px] h-[34px] items-center justify-center">
                  <SearchIcon kind="user" color={textSecondary()} size={15} />
                </View>
                <View
                  role="button"
                  accessibilityLabel="打开搜索筛选"
                  onPress={() => filterOpen.update((v) => !v)}
                  class="w-[34px] h-[34px] items-center justify-center"
                  style={{ backgroundColor: filterOpen() ? activePillBg() : "transparent" }}
                >
                  <SearchIcon
                    kind="sliders"
                    color={filterOpen() ? activePillText() : textSecondary()}
                    size={15}
                  />
                </View>
                <View class="w-[34px] h-[34px] items-center justify-center">
                  <SearchIcon kind="grid" color={textSecondary()} size={15} />
                </View>
                <View class="w-[34px] h-[34px] items-center justify-center">
                  <SearchIcon kind="moreH" color={textSecondary()} size={15} />
                </View>
              </View>
            </View>
          </View>

          {/* Row 3: Single-row Source + Media Lens Strip (`图源`, `Pixiv ▾`, `全部`, `插画`, `漫画`, `动图`, `小说`) */}
          <Scroll horizontal={true}>
            <View class="flex-row items-center gap-[7px]">
              <View
                role="button"
                onPress={() => filterOpen.update((v) => !v)}
                class="h-[32px] px-[12px] rounded-full flex-row items-center gap-[5px]"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <SearchIcon kind="sliders" color={textSecondary()} size={13} />
                <Text class="text-[12.5px] leading-[16px] font-semibold" style={{ color: textPrimary() }}>
                  图源
                </Text>
              </View>

              <View
                role="button"
                onPress={() => sourceIdx.update((i) => (i + 1) % SOURCE_OPTIONS.length)}
                class="h-[32px] px-[13px] rounded-full flex-row items-center gap-[5px]"
                style={{ backgroundColor: activePillBg() }}
              >
                <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: activePillText() }}>
                  {SOURCE_OPTIONS[sourceIdx()]}
                </Text>
                <SearchIcon kind="chevron" color={activePillText()} size={11} />
              </View>

              {MEDIA_PILLS.map((item) => {
                const active = mediaPill() === item.id;
                return (
                  <View
                    role="button"
                    onPress={() => mediaPill.set(item.id)}
                    class="h-[32px] px-[13px] rounded-full items-center justify-center"
                    style={{
                      backgroundColor: active ? activePillBg() : pillBg(),
                      borderWidth: active ? 0 : 1,
                      borderColor: pillBorder(),
                    }}
                  >
                    <Text
                      class="text-[12.5px] leading-[16px] font-bold"
                      style={{ color: active ? activePillText() : textPrimary() }}
                    >
                      {item.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Scroll>
        </View>

        {/* Scrollable Board / Local / Results Content */}
        <Scroll class="flex-1">
          {showResults() || headerMode() === "local" ? (
            <View class={props.compact ? "px-[14px] pt-[6px] pb-[28px] gap-[12px]" : "px-[18px] pt-[6px] pb-[24px] gap-[12px]"}>
              <View class="flex-row items-center justify-between gap-[8px]">
                <View class="flex-row items-center gap-[8px]">
                  <View
                    role="button"
                    onPress={() => {
                      showResults.set(false);
                      headerMode.set("search");
                    }}
                    class="h-[30px] px-[11px] rounded-full flex-row items-center gap-[4px]"
                    style={{ backgroundColor: activePillBg() }}
                  >
                    <SearchIcon kind="back" color={activePillText()} size={13} />
                    <Text class="text-[12px] leading-[15px] font-bold" style={{ color: activePillText() }}>
                      返回看板
                    </Text>
                  </View>
                  <Text class="text-[15px] leading-[20px] font-extrabold" style={{ color: textPrimary() }}>
                    {headerMode() === "local"
                      ? "本地采集池"
                      : activeQuery()
                        ? `搜索结果 · ${activeQuery()}`
                        : "搜索结果"}
                  </Text>
                </View>
                <Text class="text-[11px] leading-[15px]" style={{ color: textMuted() }}>
                  {searching()
                    ? `正在通过 Rust 后端搜索 ${SOURCE_OPTIONS[sourceIdx()]}…`
                    : searchError()
                      ? `回退本地 · ${searchError()}`
                      : `${filteredArtworks().length} 项`}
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
                    onOpenDetail={() => {
                      if (props.compact) {
                        props.onOpenDetail(art.id);
                      } else {
                        previewArtworkId.set(art.id);
                      }
                    }}
                    onToggleBookmark={() => props.onToggleBookmark(art.id)}
                  />
                ))}
              </View>
            </View>
          ) : (
            <View class={props.compact ? "px-[14px] pt-[4px] pb-[28px] gap-[14px]" : "px-[18px] pt-[4px] pb-[28px] gap-[14px]"}>
              {/* Section Header: Accent bar + `搜索小组件看板` + `定制布局` */}
              <View class="flex-row items-center justify-between gap-[8px]">
                <View class="flex-row items-center gap-[8px]">
                  <View class="w-[3px] h-[16px] rounded-full" style={{ backgroundColor: accentGreen() }} />
                  <Text class="text-[15px] leading-[20px] font-extrabold" style={{ color: textPrimary() }}>
                    搜索小组件看板
                  </Text>
                </View>

                {customizing() ? (
                  <View class="flex-row items-center gap-[8px]">
                    <View
                      role="button"
                      onPress={() => removedHistory.set([])}
                      class="h-[32px] px-[12px] rounded-full items-center justify-center"
                      style={{ borderWidth: 1, borderColor: pillBorder() }}
                    >
                      <Text class="text-[12px] leading-[15px] font-semibold" style={{ color: textPrimary() }}>
                        恢复默认
                      </Text>
                    </View>
                    <View
                      role="button"
                      onPress={() => customizing.set(false)}
                      class="h-[32px] px-[13px] rounded-full flex-row items-center gap-[5px]"
                      style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                    >
                      <SearchIcon kind="check" color={textPrimary()} size={13} />
                      <Text class="text-[12px] leading-[15px] font-bold" style={{ color: textPrimary() }}>
                        完成编辑
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View
                    role="button"
                    onPress={() => customizing.set(true)}
                    class="h-[32px] px-[13px] rounded-full flex-row items-center gap-[6px]"
                    style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                  >
                    <SearchIcon kind="layout" color={textPrimary()} size={13} />
                    <Text class="text-[12.5px] leading-[16px] font-semibold" style={{ color: textPrimary() }}>
                      定制布局
                    </Text>
                  </View>
                )}
              </View>

              {/* WIDGET 1: Tinted Search & Category Surface (exact match to `tab-search.png`, no outer title header) */}
              <View
                class="rounded-[22px] p-[14px] gap-[10px]"
                style={{
                  backgroundColor: searchCardBg(),
                  borderWidth: customizing() ? 1 : 0,
                  borderColor: accentGreen(),
                }}
              >
                {customizing() ? (
                  <View class="flex-row items-center gap-[6px]">
                    <View
                      class="h-[24px] px-[10px] rounded-full flex-row items-center gap-[6px]"
                      style={{ backgroundColor: "#161B13" }}
                    >
                      <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textPrimary() }}>
                        搜索与筛选
                      </Text>
                      <Text class="text-[10.5px] leading-[13px] font-semibold" style={{ color: accentGreen() }}>
                        4x2
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Search Input Pill */}
                <View
                  class="h-[48px] rounded-full flex-row items-center px-[7px] gap-[8px]"
                  style={{ backgroundColor: searchInputBg() }}
                >
                  <View
                    role="button"
                    onPress={() => inputModeIdx.update((i) => (i + 1) % INPUT_MODES.length)}
                    class="h-[34px] px-[11px] rounded-full flex-row items-center gap-[4px] shrink-0"
                    style={{ backgroundColor: dark() ? "#2D3627" : "#EDF3E6" }}
                  >
                    <SearchIcon kind="bolt" color={accentGreen()} size={13} />
                    {!props.compact ? (
                      <Text class="text-[12.5px] leading-[16px] font-semibold" style={{ color: textPrimary() }}>
                        {INPUT_MODES[inputModeIdx()]}
                      </Text>
                    ) : null}
                    <SearchIcon kind="chevron" color={textSecondary()} size={11} />
                  </View>

                  <SearchIcon kind="search" color={textSecondary()} size={15} />

                  <Input
                    testID="ptilo-search-input"
                    value={queryDraft()}
                    placeholder={
                      props.compact
                        ? "搜索标签、作品名…"
                        : "搜索标签、作品名或角色，或输入ID与网址..."
                    }
                    returnKeyType="search"
                    onChange={(e) => queryDraft.set(e.value)}
                    onSubmit={(e) => runSearch(e.text)}
                    class="flex-1 text-[13.5px] leading-[18px]"
                    style={{ color: textPrimary(), backgroundColor: "transparent" }}
                  />

                  {queryDraft().length > 0 ? (
                    <View
                      role="button"
                      accessibilityLabel="清空搜索词"
                      onPress={() => {
                        queryDraft.set("");
                        activeQuery.set("");
                      }}
                      class="w-[24px] h-[24px] rounded-full items-center justify-center shrink-0"
                      style={{ backgroundColor: pillBg() }}
                    >
                      <SearchIcon kind="close" color={textSecondary()} size={11} />
                    </View>
                  ) : null}

                  <View
                    role="button"
                    accessibilityLabel="提交搜索"
                    onPress={() => runSearch(queryDraft())}
                    class="h-[34px] px-[18px] rounded-full items-center justify-center shrink-0"
                    style={{ backgroundColor: searchBtnBg() }}
                  >
                    <Text class="text-[13px] leading-[16px] font-extrabold" style={{ color: searchBtnText() }}>
                      搜索
                    </Text>
                  </View>
                </View>

                {/* Left-aligned Compact Segmented `作品 / 画师 / 小说` */}
                <View class="flex-row items-center gap-[4px]">
                  {CATEGORY_TABS.map((tab) => {
                    const active = categoryTab() === tab.id;
                    return (
                      <View
                        role="button"
                        onPress={() => categoryTab.set(tab.id)}
                        class="h-[34px] px-[14px] rounded-full flex-row items-center gap-[6px]"
                        style={{
                          backgroundColor: active
                            ? dark() ? "#3B5226" : "#CBE3B2"
                            : dark() ? "#222C1B" : "#D6E6C6",
                        }}
                      >
                        <SearchIcon
                          kind={tab.id === "works" ? "palette" : tab.id === "artist" ? "user" : "book"}
                          color={active ? activePillText() : textPrimary()}
                          size={14}
                        />
                        <Text
                          class="text-[12.5px] leading-[16px] font-bold"
                          style={{ color: active ? activePillText() : textPrimary() }}
                        >
                          {tab.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* ROW 2: Desktop 2-Column Split / Mobile Stacked (`搜索预设` + `搜索历史与置顶`) */}
              <View class={props.compact ? "flex-col gap-[16px]" : "flex-row items-start gap-[16px]"}>
                {/* LEFT: 搜索预设 (clean cardless surface, matching `tab-search.png`) */}
                <View
                  class={props.compact ? "flex-col gap-[10px]" : "flex-1 flex-col gap-[10px]"}
                  style={{
                    padding: customizing() ? 12 : 2,
                    borderRadius: customizing() ? 18 : 0,
                    borderWidth: customizing() ? 1 : 0,
                    borderColor: accentGreen(),
                  }}
                >
                  {/* Preset controls row */}
                  <View class="flex-row flex-wrap items-center gap-[6px]">
                    <View
                      role="button"
                      onPress={() => sourceIdx.update((i) => (i + 1) % SOURCE_OPTIONS.length)}
                      class="h-[30px] px-[11px] rounded-full flex-row items-center gap-[5px]"
                      style={{ backgroundColor: activePillBg() }}
                    >
                      <SearchIcon kind="globe" color={activePillText()} size={13} />
                      <Text class="text-[12px] leading-[15px] font-bold" style={{ color: activePillText() }}>
                        {SOURCE_OPTIONS[sourceIdx()]}
                      </Text>
                      <SearchIcon kind="chevron" color={activePillText()} size={11} />
                    </View>

                    <View
                      role="button"
                      onPress={() => presetGroupMode.set("grouped")}
                      class="h-[28px] px-[10px] rounded-full flex-row items-center gap-[5px]"
                      style={{
                        backgroundColor: presetGroupMode() === "grouped" ? activePillBg() : pillBg(),
                      }}
                    >
                      <SearchIcon
                        kind="category"
                        color={presetGroupMode() === "grouped" ? activePillText() : textSecondary()}
                        size={12}
                      />
                      <Text
                        class="text-[11.5px] leading-[15px] font-semibold"
                        style={{
                          color: presetGroupMode() === "grouped" ? activePillText() : textSecondary(),
                        }}
                      >
                        分类中
                      </Text>
                    </View>

                    <View
                      role="button"
                      onPress={() => presetGroupMode.set("timeline")}
                      class="h-[28px] px-[10px] rounded-full flex-row items-center gap-[5px]"
                      style={{
                        backgroundColor: presetGroupMode() === "timeline" ? activePillBg() : pillBg(),
                      }}
                    >
                      <SearchIcon
                        kind="timeline"
                        color={presetGroupMode() === "timeline" ? activePillText() : textSecondary()}
                        size={12}
                      />
                      <Text
                        class="text-[11.5px] leading-[15px] font-semibold"
                        style={{
                          color: presetGroupMode() === "timeline" ? activePillText() : textSecondary(),
                        }}
                      >
                        时间线
                      </Text>
                    </View>
                  </View>

                  {/* Categorized Preset Chips */}
                  {presetGroups().map((group) => (
                    <View class="gap-[6px]">
                      <View class="flex-row items-center gap-[6px]">
                        <SearchIcon kind={group.icon} color={catTeal()} size={13} />
                        <Text class="text-[12px] leading-[15px] font-bold" style={{ color: catTeal() }}>
                          {group.category}
                        </Text>
                        <Text class="text-[11.5px] leading-[15px]" style={{ color: textMuted() }}>
                          {String(group.items.length)}
                        </Text>
                      </View>

                      <View class="flex-row flex-wrap gap-[7px]">
                        {group.items.map((item) => (
                          <View
                            role="button"
                            onPress={() => runSearch(item.label.split("（")[0])}
                            class="h-[34px] pl-[12px] pr-[8px] rounded-full flex-row items-center gap-[6px]"
                            style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
                          >
                            <Text class="text-[12.5px] leading-[16px] font-semibold" style={{ color: textPrimary() }}>
                              {item.label}
                            </Text>
                            <SearchIcon kind="book" color={textSecondary()} size={11} />
                            <Text class="text-[11px] leading-[14px]" style={{ color: textSecondary() }}>
                              {item.count}
                            </Text>
                            <SearchIcon kind="dotsV" color={textMuted()} size={11} />
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>

                {/* RIGHT: 搜索历史与置顶 (Teal-tinted Bento card matching `tab-search.png`) */}
                <View
                  class={props.compact ? "rounded-[22px] p-[14px] gap-[10px]" : "flex-1 rounded-[22px] p-[14px] gap-[10px]"}
                  style={{
                    backgroundColor: historyCardBg(),
                    borderWidth: customizing() ? 1 : 0,
                    borderColor: accentGreen(),
                  }}
                >
                  <View class="flex-row items-center justify-between gap-[8px]">
                    <View class="flex-row items-center gap-[7px]">
                      <SearchIcon kind="clock" color={catTeal()} size={15} />
                      <Text class="text-[14px] leading-[18px] font-extrabold" style={{ color: textPrimary() }}>
                        搜索历史与置顶
                      </Text>
                    </View>
                    <View
                      class="h-[22px] px-[9px] rounded-full items-center justify-center"
                      style={{ backgroundColor: historyChipBg() }}
                    >
                      <Text class="text-[11px] leading-[14px] font-bold" style={{ color: textPrimary() }}>
                        {`${historyGroups().reduce((acc, g) => acc + g.items.filter((i) => i.pinned).length, 0)} 置顶`}
                      </Text>
                    </View>
                  </View>

                  <View class="flex-row flex-wrap items-center gap-[6px]">
                    <View
                      role="button"
                      onPress={() => historyGroupMode.set("grouped")}
                      class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
                      style={{
                        backgroundColor: historyGroupMode() === "grouped" ? pinnedChipBg() : historyChipBg(),
                      }}
                    >
                      <SearchIcon
                        kind="category"
                        color={historyGroupMode() === "grouped" ? pinnedChipText() : textSecondary()}
                        size={11}
                      />
                      <Text
                        class="text-[11px] leading-[14px] font-semibold"
                        style={{
                          color: historyGroupMode() === "grouped" ? pinnedChipText() : textSecondary(),
                        }}
                      >
                        分类中
                      </Text>
                    </View>

                    <View
                      role="button"
                      onPress={() => historyGroupMode.set("timeline")}
                      class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[4px]"
                      style={{
                        backgroundColor: historyGroupMode() === "timeline" ? pinnedChipBg() : historyChipBg(),
                      }}
                    >
                      <SearchIcon
                        kind="timeline"
                        color={historyGroupMode() === "timeline" ? pinnedChipText() : textSecondary()}
                        size={11}
                      />
                      <Text
                        class="text-[11px] leading-[14px] font-semibold"
                        style={{
                          color: historyGroupMode() === "timeline" ? pinnedChipText() : textSecondary(),
                        }}
                      >
                        时间线
                      </Text>
                    </View>

                    <View
                      role="button"
                      onPress={() => historyHidden.update((v) => !v)}
                      class="h-[26px] px-[9px] rounded-full items-center justify-center"
                      style={{ backgroundColor: historyChipBg() }}
                    >
                      <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                        {historyHidden() ? "显示" : "显隐"}
                      </Text>
                    </View>

                    <View
                      role="button"
                      onPress={() =>
                        removedHistory.set(
                          historyGroups().flatMap((g) => g.items.filter((i) => !i.pinned).map((i) => i.label)),
                        )
                      }
                      class="h-[26px] px-[9px] rounded-full items-center justify-center"
                      style={{ backgroundColor: historyChipBg() }}
                    >
                      <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                        清空
                      </Text>
                    </View>
                  </View>

                  {!historyHidden() ? (
                    <View class="gap-[9px]">
                      {historyGroups().map((group) => {
                        const visibleItems = group.items.filter(
                          (item) => !removedHistory().includes(item.label),
                        );
                        if (visibleItems.length === 0) return null;
                        return (
                          <View class="gap-[5px]">
                            <View class="flex-row items-center gap-[5px]">
                              <SearchIcon kind={group.icon} color={catTeal()} size={12} />
                              <Text class="text-[11.5px] leading-[14px] font-bold" style={{ color: catTeal() }}>
                                {group.category}
                              </Text>
                              <Text class="text-[11px] leading-[14px]" style={{ color: textMuted() }}>
                                {String(visibleItems.length)}
                              </Text>
                            </View>
                            <View class="flex-row flex-wrap gap-[6px]">
                              {visibleItems.map((item) => (
                                <View
                                  role="button"
                                  onPress={() => runSearch(item.label.split("（")[0])}
                                  class="h-[30px] px-[10px] rounded-full flex-row items-center gap-[5px]"
                                  style={{
                                    backgroundColor: item.pinned ? pinnedChipBg() : historyChipBg(),
                                  }}
                                >
                                  {item.pinned ? (
                                    <SearchIcon kind="bookmark" color={pinnedChipText()} size={11} />
                                  ) : null}
                                  <Text
                                    class="text-[12px] leading-[15px] font-semibold"
                                    style={{ color: item.pinned ? pinnedChipText() : textPrimary() }}
                                  >
                                    {item.label}
                                  </Text>
                                  {!item.pinned ? (
                                    <SearchIcon kind="bookmark" color={textSecondary()} size={11} />
                                  ) : null}
                                  <SearchIcon
                                    kind="close"
                                    color={item.pinned ? pinnedChipText() : textSecondary()}
                                    size={10}
                                  />
                                </View>
                              ))}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          )}
        </Scroll>
      </View>

      {/* ============ DESKTOP RIGHT DOCKED PREVIEW PANE (matches `desktop/tab-search.png`) ============ */}
      {!props.compact ? (
        <View
          class="w-[268px] my-[10px] mr-[12px] rounded-[22px] p-[16px] items-center justify-center shrink-0"
          style={{ backgroundColor: sidePaneBg(), borderWidth: 1, borderColor: pillBorder() }}
        >
          {previewArtwork() ? (
            <View class="w-full flex-col gap-[12px]">
              <PtiloOverlayArtworkCard
                artwork={previewArtwork()!}
                width={234}
                height={312}
                bookmarked={() => props.bookmarkedIds().includes(previewArtwork()!.id)}
                isDark={props.isDark}
                onOpenDetail={() => props.onOpenDetail(previewArtwork()!.id)}
                onToggleBookmark={() => props.onToggleBookmark(previewArtwork()!.id)}
              />
              <View
                role="button"
                onPress={() => props.onOpenDetail(previewArtwork()!.id)}
                class="h-[34px] rounded-full items-center justify-center"
                style={{ backgroundColor: searchBtnBg() }}
              >
                <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: searchBtnText() }}>
                  打开完整详情
                </Text>
              </View>
            </View>
          ) : (
            <View class="items-center gap-[10px] px-[12px]">
              <View
                class="w-[46px] h-[46px] rounded-full items-center justify-center"
                style={{ backgroundColor: activePillBg() }}
              >
                <SearchIcon kind="panel" color={activePillText()} size={20} />
              </View>
              <Text class="text-[15px] leading-[20px] font-extrabold" style={{ color: textPrimary() }}>
                尚未选择作品
              </Text>
              <Text
                class="text-[12px] leading-[17px]"
                style={{ color: textSecondary(), textAlign: "center" }}
              >
                点击任意插画，就在这里查看标题、画师、标签与评论。
              </Text>
              <View
                class="mt-[4px] h-[28px] px-[12px] rounded-full items-center justify-center"
                style={{ backgroundColor: pillBg(), borderWidth: 1, borderColor: pillBorder() }}
              >
                <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: textSecondary() }}>
                  拖拽边缘调宽 · 轻点握把收起
                </Text>
              </View>
            </View>
          )}
        </View>
      ) : null}

      {/* ============ FILTER MODAL OVERLAY (matches `search-filter.png`) ============ */}
      {filterOpen() ? (
        <View
          class="absolute inset-0 items-center justify-center p-[20px]"
          style={{ backgroundColor: "rgba(0,0,0,0.62)" }}
        >
          <View
            class="w-full max-w-[540px] rounded-[24px] p-[18px] gap-[14px]"
            style={{ backgroundColor: sidePaneBg(), borderWidth: 1, borderColor: pillBorder() }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[8px]">
                <Text class="text-[17px] leading-[22px] font-extrabold" style={{ color: textPrimary() }}>
                  搜索筛选
                </Text>
                <View class="h-[22px] px-[9px] rounded-full items-center justify-center" style={{ backgroundColor: activePillBg() }}>
                  <Text class="text-[11px] leading-[14px] font-bold" style={{ color: activePillText() }}>
                    已开 3 项
                  </Text>
                </View>
              </View>
              <View
                role="button"
                onPress={() => filterOpen.set(false)}
                class="w-[30px] h-[30px] rounded-full items-center justify-center"
                style={{ backgroundColor: activePillBg() }}
              >
                <SearchIcon kind="close" color={activePillText()} size={14} />
              </View>
            </View>

            <View class="gap-[6px]">
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textSecondary() }}>
                排序方式
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {["按热度", "最新", "最早", "男性向", "女性向"].map((opt) => (
                  <View
                    role="button"
                    onPress={() => filterSort.set(opt)}
                    class="h-[30px] px-[12px] rounded-full items-center justify-center"
                    style={{ backgroundColor: filterSort() === opt ? activePillBg() : pillBg() }}
                  >
                    <Text
                      class="text-[12px] leading-[15px] font-bold"
                      style={{ color: filterSort() === opt ? activePillText() : textPrimary() }}
                    >
                      {opt}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <View class="gap-[6px]">
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textSecondary() }}>
                users入り 热度门槛
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {["不限", "1k", "5k", "10k", "50k", "100k"].map((opt) => (
                  <View
                    role="button"
                    onPress={() => filterUsers.set(opt)}
                    class="h-[30px] px-[12px] rounded-full items-center justify-center"
                    style={{ backgroundColor: filterUsers() === opt ? activePillBg() : pillBg() }}
                  >
                    <Text
                      class="text-[12px] leading-[15px] font-bold"
                      style={{ color: filterUsers() === opt ? activePillText() : textPrimary() }}
                    >
                      {opt}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <View class="gap-[6px]">
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: textSecondary() }}>
                收藏数区间
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {["不限", "50+", "100+", "300+", "1000+"].map((opt) => (
                  <View
                    role="button"
                    onPress={() => filterBookmarks.set(opt)}
                    class="h-[30px] px-[12px] rounded-full items-center justify-center"
                    style={{ backgroundColor: filterBookmarks() === opt ? activePillBg() : pillBg() }}
                  >
                    <Text
                      class="text-[12px] leading-[15px] font-bold"
                      style={{ color: filterBookmarks() === opt ? activePillText() : textPrimary() }}
                    >
                      {opt}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
              <View
                role="button"
                onPress={() => filterOpen.set(false)}
                class="h-[34px] px-[16px] rounded-full items-center justify-center"
                style={{ backgroundColor: pillBg() }}
              >
                <Text class="text-[12.5px] leading-[16px] font-bold" style={{ color: textPrimary() }}>
                  关闭
                </Text>
              </View>
              <View
                role="button"
                onPress={() => {
                  filterOpen.set(false);
                  runSearch(activeQuery());
                }}
                class="h-[34px] px-[18px] rounded-full items-center justify-center"
                style={{ backgroundColor: searchBtnBg() }}
              >
                <Text class="text-[12.5px] leading-[16px] font-extrabold" style={{ color: searchBtnText() }}>
                  应用并搜索
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

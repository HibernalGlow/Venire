import { Canvas } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";

export type PtiloTagCategoryTone =
  | "character"
  | "work"
  | "medium"
  | "craft"
  | "meta"
  | "general";

export type SearchCategoryIconName =
  | "theater_comedy_rounded"
  | "badge_rounded"
  | "copyright_rounded"
  | "live_tv_rounded"
  | "menu_book_rounded"
  | "auto_stories_rounded"
  | "sports_esports_rounded"
  | "local_library_rounded"
  | "threed_rotation_rounded"
  | "lightbulb_rounded"
  | "brush_rounded"
  | "design_services_rounded"
  | "palette_rounded"
  | "music_note_rounded"
  | "event_rounded"
  | "format_quote_rounded"
  | "info_outline_rounded"
  | "tag_rounded"
  | "sell_outlined"
  | "label_outline_rounded";

export interface PtiloTagCategoryInfo {
  readonly token: string;
  readonly label: string;
  readonly icon: SearchCategoryIconName;
  readonly tone: PtiloTagCategoryTone;
}

export interface PtiloSearchCategoryGroup<T> {
  readonly token: string | null;
  readonly items: readonly T[];
}

export interface PtiloSearchTimelineBucket<T> {
  readonly key: string;
  readonly label: string;
  readonly items: readonly T[];
}

const CATEGORY_MAP: Record<string, Omit<PtiloTagCategoryInfo, "token">> = {
  character: { label: "角色", icon: "theater_comedy_rounded", tone: "character" },
  person: { label: "真人", icon: "badge_rounded", tone: "character" },
  copyright: { label: "作品", icon: "copyright_rounded", tone: "work" },
  anime: { label: "动画", icon: "live_tv_rounded", tone: "medium" },
  manga: { label: "漫画", icon: "menu_book_rounded", tone: "medium" },
  novel: { label: "小说", icon: "auto_stories_rounded", tone: "medium" },
  game: { label: "游戏", icon: "sports_esports_rounded", tone: "medium" },
  doujin: { label: "同人", icon: "local_library_rounded", tone: "medium" },
  figure: { label: "手办", icon: "threed_rotation_rounded", tone: "medium" },
  original: { label: "原创", icon: "lightbulb_rounded", tone: "work" },
  artist: { label: "画师", icon: "brush_rounded", tone: "craft" },
  design: { label: "设计", icon: "design_services_rounded", tone: "craft" },
  art: { label: "美术", icon: "palette_rounded", tone: "craft" },
  music: { label: "音乐", icon: "music_note_rounded", tone: "craft" },
  event: { label: "活动", icon: "event_rounded", tone: "craft" },
  quote: { label: "台词", icon: "format_quote_rounded", tone: "craft" },
  meta: { label: "元标签", icon: "info_outline_rounded", tone: "meta" },
  general: { label: "通用", icon: "tag_rounded", tone: "general" },
};

export function ptiloTagCategoryInfo(token: string): PtiloTagCategoryInfo {
  const known = CATEGORY_MAP[token];
  if (known) return { token, ...known };
  return { token, label: token, icon: "sell_outlined", tone: "meta" };
}

export function ptiloTagCategoryColor(
  scheme: VenireDetailScheme,
  tone: PtiloTagCategoryTone,
): string {
  switch (tone) {
    case "character":
    case "craft":
      return scheme.tertiary;
    case "work":
      return scheme.primary;
    case "medium":
      return scheme.secondary;
    case "meta":
    case "general":
      return scheme.onSurfaceVariant;
  }
}

export function resolveSearchCategoryHeader(
  token: string | null | undefined,
  scheme: VenireDetailScheme,
): { readonly label: string; readonly icon: SearchCategoryIconName; readonly color: string } {
  if (token == null) {
    return {
      label: "未分类",
      icon: "label_outline_rounded",
      color: scheme.onSurfaceVariant,
    };
  }
  const info = ptiloTagCategoryInfo(token);
  return {
    label: info.label,
    icon: info.icon,
    color: ptiloTagCategoryColor(scheme, info.tone),
  };
}

/** Exact port of `ptiloFormatSearchTimelineTime` in `ptilo_search_grouping_widgets.dart`. */
export function ptiloFormatSearchTimelineTime(timestampMs: number, now?: Date): string {
  if (timestampMs <= 0) return "";
  const ref = now ?? new Date();
  const dt = new Date(timestampMs);
  const todayStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  if (dt.getTime() >= todayStart) return `${hh}:${mm}`;
  if (dt.getTime() >= yesterdayStart) return `昨天 ${hh}:${mm}`;
  const mo = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  if (dt.getFullYear() === ref.getFullYear()) return `${mo}/${dd} ${hh}:${mm}`;
  return `${dt.getFullYear()}/${mo}/${dd}`;
}

export function SearchCategoryIcon(props: {
  readonly name: () => SearchCategoryIconName;
  readonly size: number;
  readonly color: () => string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        cx.lineWidth = 2 * u;
        cx.strokeStyle = cx.fillStyle = props.color();
        cx.lineCap = "round";
        cx.lineJoin = "round";
        switch (props.name()) {
          case "theater_comedy_rounded":
            cx.beginPath();
            cx.arc(9.5 * u, 11 * u, 5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(15.5 * u, 13 * u, 4.5 * u, 0, Math.PI * 2);
            cx.stroke();
            break;
          case "tag_rounded":
            cx.beginPath();
            cx.moveTo(9 * u, 4 * u);
            cx.lineTo(7 * u, 20 * u);
            cx.moveTo(17 * u, 4 * u);
            cx.lineTo(15 * u, 20 * u);
            cx.moveTo(4 * u, 9.5 * u);
            cx.lineTo(20 * u, 9.5 * u);
            cx.moveTo(4 * u, 14.5 * u);
            cx.lineTo(20 * u, 14.5 * u);
            cx.stroke();
            break;
          case "live_tv_rounded":
            cx.strokeRect(3.5 * u, 7 * u, 17 * u, 12.5 * u);
            cx.beginPath();
            cx.moveTo(8.5 * u, 3.5 * u);
            cx.lineTo(12 * u, 7 * u);
            cx.lineTo(15.5 * u, 3.5 * u);
            cx.stroke();
            break;
          case "sports_esports_rounded":
            cx.strokeRect(3.5 * u, 7.5 * u, 17 * u, 9.5 * u);
            cx.beginPath();
            cx.moveTo(7 * u, 12.2 * u);
            cx.lineTo(10.5 * u, 12.2 * u);
            cx.moveTo(8.75 * u, 10.5 * u);
            cx.lineTo(8.75 * u, 14 * u);
            cx.stroke();
            break;
          case "menu_book_rounded":
          case "auto_stories_rounded":
          case "local_library_rounded":
            cx.strokeRect(4 * u, 5 * u, 16 * u, 14 * u);
            cx.beginPath();
            cx.moveTo(12 * u, 5 * u);
            cx.lineTo(12 * u, 19 * u);
            cx.stroke();
            break;
          case "copyright_rounded":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 4 * u, 0.55, Math.PI * 2 - 0.55);
            cx.stroke();
            break;
          case "brush_rounded":
          case "design_services_rounded":
          case "palette_rounded":
            cx.beginPath();
            cx.moveTo(5 * u, 19 * u);
            cx.lineTo(18 * u, 6 * u);
            cx.moveTo(14 * u, 5 * u);
            cx.lineTo(19 * u, 10 * u);
            cx.stroke();
            break;
          case "label_outline_rounded":
          case "sell_outlined":
          default:
            cx.beginPath();
            cx.moveTo(4 * u, 6.5 * u);
            cx.lineTo(14.5 * u, 6.5 * u);
            cx.lineTo(20 * u, 12 * u);
            cx.lineTo(14.5 * u, 17.5 * u);
            cx.lineTo(4 * u, 17.5 * u);
            cx.closePath();
            cx.stroke();
            break;
        }
      }}
    />
  );
}

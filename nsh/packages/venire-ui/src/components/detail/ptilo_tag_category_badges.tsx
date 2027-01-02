// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart

import { View } from "nsh";
import { Chip, Icon } from "nsh-m3";
import {
  THEATER_COMEDY, BADGE, COPYRIGHT, LIVE_TV, MENU_BOOK, AUTO_STORIES,
  SPORTS_ESPORTS, LOCAL_LIBRARY, ICON_3D_ROTATION, LIGHTBULB, BRUSH,
  DESIGN_SERVICES, PALETTE, MUSIC_NOTE, EVENT, FORMAT_QUOTE, INFO, TAG, SELL, LABEL,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { tr } from "../../i18n/nsh_i18n";
import { DetailGlyph } from "./DetailGlyph";

export type PtiloTagCategoryTone =
  | "character"
  | "work"
  | "medium"
  | "craft"
  | "meta"
  | "general";

export interface PtiloTagCategoryInfo {
  readonly token: string;
  readonly label: string;
  readonly glyph: string;
  readonly tone: PtiloTagCategoryTone;
}

export const ptiloTagCategoryDisplayOrder = [
  "character",
  "person",
  "copyright",
  "anime",
  "manga",
  "novel",
  "game",
  "doujin",
  "figure",
  "original",
  "artist",
  "design",
  "art",
  "music",
  "event",
  "quote",
  "meta",
  "general",
] as const;

const CATEGORY_MAP: Record<string, Omit<PtiloTagCategoryInfo, "token" | "label">> = {
  character: { glyph: THEATER_COMEDY, tone: "character" },
  person: { glyph: BADGE, tone: "character" },
  copyright: { glyph: COPYRIGHT, tone: "work" },
  anime: { glyph: LIVE_TV, tone: "medium" },
  manga: { glyph: MENU_BOOK, tone: "medium" },
  novel: { glyph: AUTO_STORIES, tone: "medium" },
  game: { glyph: SPORTS_ESPORTS, tone: "medium" },
  doujin: { glyph: LOCAL_LIBRARY, tone: "medium" },
  figure: { glyph: ICON_3D_ROTATION, tone: "medium" },
  original: { glyph: LIGHTBULB, tone: "work" },
  artist: { glyph: BRUSH, tone: "craft" },
  design: { glyph: DESIGN_SERVICES, tone: "craft" },
  art: { glyph: PALETTE, tone: "craft" },
  music: { glyph: MUSIC_NOTE, tone: "craft" },
  event: { glyph: EVENT, tone: "craft" },
  quote: { glyph: FORMAT_QUOTE, tone: "craft" },
  meta: { glyph: INFO, tone: "meta" },
  general: { glyph: TAG, tone: "general" },
};

function priorityOf(token: string): number {
  const idx = ptiloTagCategoryDisplayOrder.indexOf(
    token as (typeof ptiloTagCategoryDisplayOrder)[number],
  );
  return idx < 0 ? ptiloTagCategoryDisplayOrder.length : idx;
}

export function ptiloSortTagCategories(tokens: readonly string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of tokens) {
    const token = raw.trim().toLowerCase();
    if (!token || seen.has(token)) continue;
    seen.add(token);
    unique.push(token);
  }
  return unique
    .map((token, index) => ({ token, index }))
    .sort((a, b) => {
      const diff = priorityOf(a.token) - priorityOf(b.token);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .map((entry) => entry.token);
}

export function ptiloTagCategoryInfo(token: string): PtiloTagCategoryInfo {
  const normalized = token.trim().toLowerCase();
  const matched = Object.hasOwn(CATEGORY_MAP, normalized) ? CATEGORY_MAP[normalized] : undefined;
  if (matched) {
    return { token: normalized, ...matched, label:tr("detail.category_"+normalized) };
  }
  return {
    token: normalized || token,
    label: token,
    glyph: normalized ? SELL : LABEL,
    tone: "meta",
  };
}

export interface PtiloTagCategoryMarkProps {
  readonly tokens?: readonly string[];
  readonly size?: number;
  readonly color?: string;
}

export function PtiloTagCategoryMark(props: PtiloTagCategoryMarkProps) {
  const theme = useVenireExpressiveTheme();
  const sorted = ptiloSortTagCategories(props.tokens ?? []);
  if (sorted.length === 0) return null;
  const info = ptiloTagCategoryInfo(sorted[0]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Icon source={info.glyph} size={props.size ?? 12} color={props.color ?? theme().colors.onSurfaceVariant}/>
    </View>
  );
}

export interface PtiloTagCategoryChipsProps {
  readonly tokens?: readonly string[];
  readonly postCount?: number | null;
  readonly keyPrefix?: string;
}

export function PtiloTagCategoryChips(props: PtiloTagCategoryChipsProps) {
  const theme = useVenireExpressiveTheme();
  const sorted = ptiloSortTagCategories(props.tokens ?? []);
  const prefix = props.keyPrefix ?? "";

  const toneColor = (tone: PtiloTagCategoryTone) => {
    const scheme = theme().colors;
    switch (tone) {
      case "character":
      case "craft":
        return scheme.tertiary;
      case "work":
        return scheme.primary;
      case "medium":
        return scheme.secondary;
      default:
        return scheme.onSurfaceVariant;
    }
  };

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {sorted.map((token) => {
          const info = ptiloTagCategoryInfo(token);
          return (
            <Chip
              variant="assist"
              label={info.label}
              leadingIcon={(
                <Icon source={info.glyph} size={13} color={toneColor(info.tone)}/>
              )}
            />
          );
        })}
      {props.postCount != null ? (
        <Chip
          variant="assist"
          label={tr("detail.category_posts",{count:props.postCount ?? 0})}
          leadingIcon={(
            <DetailGlyph
              name="bookmark"
              size={13}
              color={() => theme().colors.onSurfaceVariant}
            />
          )}
        />
      ) : null}
    </View>
  );
}

export function Tree_PtiloTagCategoryMark_build(props: PtiloTagCategoryMarkProps) {
  return <PtiloTagCategoryMark {...props} />;
}

export function Tree_PtiloTagCategoryChips_build(props: PtiloTagCategoryChipsProps) {
  return <PtiloTagCategoryChips {...props} />;
}

// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_tag_category_badges.dart

import { Each, Show, Text, View } from "nsh";
import { Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";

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
  readonly glyph: DetailGlyphName;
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

const CATEGORY_MAP: Record<string, Omit<PtiloTagCategoryInfo, "token">> = {
  character: { label: "角色", glyph: "heart", tone: "character" },
  person: { label: "人物", glyph: "heart", tone: "character" },
  copyright: { label: "作品", glyph: "book", tone: "work" },
  anime: { label: "动画", glyph: "layers", tone: "medium" },
  manga: { label: "漫画", glyph: "openBook", tone: "medium" },
  novel: { label: "小说", glyph: "book", tone: "medium" },
  game: { label: "游戏", glyph: "sparkle", tone: "medium" },
  doujin: { label: "同人", glyph: "bookmark", tone: "medium" },
  figure: { label: "手办", glyph: "layers", tone: "medium" },
  original: { label: "原创", glyph: "sparkle", tone: "work" },
  artist: { label: "画师", glyph: "sparkle", tone: "craft" },
  design: { label: "设计", glyph: "layers", tone: "craft" },
  art: { label: "艺术", glyph: "sparkle", tone: "craft" },
  music: { label: "音乐", glyph: "sparkle", tone: "craft" },
  event: { label: "活动", glyph: "clock", tone: "craft" },
  quote: { label: "台词", glyph: "openBook", tone: "craft" },
  meta: { label: "元数据", glyph: "layers", tone: "meta" },
  general: { label: "通用", glyph: "bookmark", tone: "general" },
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
  const matched = CATEGORY_MAP[normalized];
  if (matched) {
    return { token: normalized, ...matched };
  }
  return {
    token: normalized || token,
    label: token,
    glyph: "bookmark",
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
      <DetailGlyph
        name={info.glyph}
        size={props.size ?? 12}
        color={() => props.color ?? theme().scheme.onSurfaceVariant}
      />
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
    const scheme = theme().scheme;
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
      <Each of={sorted} key={(token) => `${prefix}cat_${token}`}>
        {(token) => {
          const info = ptiloTagCategoryInfo(token);
          return (
            <Chip
              variant="assist"
              label={info.label}
              icon={() => (
                <DetailGlyph
                  name={info.glyph}
                  size={13}
                  color={() => toneColor(info.tone)}
                />
              )}
            />
          );
        }}
      </Each>
      <Show when={() => props.postCount !== null && props.postCount !== undefined}>
        <Chip
          variant="assist"
          label={`${props.postCount ?? 0} 作品`}
          icon={() => (
            <DetailGlyph
              name="bookmark"
              size={13}
              color={() => theme().scheme.onSurfaceVariant}
            />
          )}
        />
      </Show>
    </View>
  );
}

export function Tree_PtiloTagCategoryMark_build(props: PtiloTagCategoryMarkProps) {
  return <PtiloTagCategoryMark {...props} />;
}

export function Tree_PtiloTagCategoryChips_build(props: PtiloTagCategoryChipsProps) {
  return <PtiloTagCategoryChips {...props} />;
}

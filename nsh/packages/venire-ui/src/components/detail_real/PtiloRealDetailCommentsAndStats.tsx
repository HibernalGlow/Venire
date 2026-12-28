/**
 * Atomic `PtiloRealDetailCommentsCard` & `PtiloRealDetailStatsCard` — 1:1 with
 * real Ptilo captures (`detail-center.png`, `detail-dockedRight.png`,
 * `detail-dome.png`, `mobile/detail-ranking.png`).
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";

export interface RealDetailCommentItem {
  readonly id: string;
  readonly author: string;
  readonly avatarInitial: string;
  readonly date: string;
  readonly text: string;
}

export interface PtiloRealDetailCommentsCardProps {
  readonly comments: readonly RealDetailCommentItem[];
  readonly totalCount: number;
  readonly compactTeaser?: boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onOpenAll?: () => void;
}

export function PtiloRealDetailCommentsCard(
  props: PtiloRealDetailCommentsCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );

  if (props.compactTeaser) {
    const first = props.comments[0];
    return (
      <View
        role="button"
        onPress={() => props.onOpenAll?.()}
        class="h-[48px] px-[12px] flex-row items-center justify-between gap-[8px]"
        style={{
          backgroundColor: scheme().surfaceContainerLow,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
        }}
      >
        <View class="flex-row items-center gap-[8px] flex-1 min-w-0">
          <View
            class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{ backgroundColor: scheme().surfaceContainerHighest }}
          >
            <Text
              class="text-[11px] leading-[13px] font-bold"
              style={{ color: scheme().primary }}
            >
              {first?.avatarInitial ?? "评"}
            </Text>
          </View>
          <Text
            class="text-[13px] leading-[18px] font-medium truncate flex-1"
            style={{ color: scheme().onSurface }}
          >
            {first?.text ?? "暂无评论"}
          </Text>
        </View>
        <DetailGlyph
          name="chevronRight"
          size={16}
          color={() => scheme().onSurfaceVariant}
        />
      </View>
    );
  }

  return (
    <View
      class="flex-col p-[14px] gap-[8px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      {/* Header */}
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center gap-[8px]">
          <View
            class="w-[3px] h-[14px] rounded-full"
            style={{ backgroundColor: scheme().primary }}
          />
          <Text
            class="text-[14px] leading-[20px] font-extrabold"
            style={{ color: scheme().onSurface }}
          >
            作品评论
          </Text>
          <View
            class="px-[7px] py-[1px] rounded-full"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[11px] leading-[15px] font-bold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {`${props.totalCount}`}
            </Text>
          </View>
        </View>

        <View
          role="button"
          onPress={() => props.onOpenAll?.()}
          class="flex-row items-center gap-[2px]"
        >
          <Text
            class="text-[12px] leading-[16px] font-bold"
            style={{ color: scheme().primary }}
          >
            全部
          </Text>
          <DetailGlyph
            name="chevronRight"
            size={14}
            color={() => scheme().primary}
          />
        </View>
      </View>

      {/* Comment list rows */}
      <View class="flex-col gap-[6px]">
        {props.comments.map((cm) => (
          <View
            class="px-[10px] py-[8px] flex-row items-start gap-[8px]"
            style={{
              backgroundColor: detailHexAlpha(scheme().surfaceContainerHigh, 0.78),
              borderRadius: 14,
            }}
          >
            <View
              class="w-[26px] h-[26px] rounded-full items-center justify-center"
              style={{ backgroundColor: scheme().surfaceContainerHighest }}
            >
              <Text
                class="text-[11px] leading-[13px] font-bold"
                style={{ color: scheme().primary }}
              >
                {cm.avatarInitial}
              </Text>
            </View>
            <View class="flex-1 flex-col gap-[2px] min-w-0">
              <View class="flex-row items-center justify-between gap-[8px]">
                <Text
                  class="text-[12px] leading-[16px] font-bold truncate"
                  style={{ color: scheme().primary }}
                >
                  {cm.author}
                </Text>
                <Text
                  class="text-[10px] leading-[14px]"
                  style={{
                    color: detailHexAlpha(scheme().onSurfaceVariant, 0.72),
                  }}
                >
                  {cm.date}
                </Text>
              </View>
              <Text
                class="text-[12px] leading-[17px]"
                style={{ color: scheme().onSurface }}
              >
                {cm.text}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export interface PtiloRealDetailStatsCardProps {
  readonly bookmarks: number;
  readonly views: number;
  readonly pageCount: number;
  readonly resolution: string;
  readonly artworkId: string;
  readonly caption?: string;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onOpenOriginalUrl?: () => void;
}

export function PtiloRealDetailStatsCard(props: PtiloRealDetailStatsCardProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );

  const pill = (label: string, highlighted: boolean) => (
    <View
      class="px-[10px] py-[4px] rounded-full flex-row items-center gap-[4px]"
      style={{
        backgroundColor: highlighted
          ? scheme().primaryContainer
          : scheme().surfaceContainerHigh,
      }}
    >
      <Text
        class="text-[12px] leading-[16px] font-bold"
        style={{
          color: highlighted
            ? scheme().onPrimaryContainer
            : scheme().onSurfaceVariant,
        }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <View
      class="flex-col p-[12px] gap-[8px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      <View class="flex-row flex-wrap items-center gap-[6px]">
        {pill(`收藏 ${props.bookmarks}`, true)}
        {pill(`浏览 ${props.views}`, false)}
        {pill(`${props.pageCount}P`, true)}
        {pill(props.resolution, false)}
        {pill(`#${props.artworkId}`, false)}
        <View
          role="button"
          onPress={() => props.onOpenOriginalUrl?.()}
          class="px-[10px] py-[4px] rounded-full flex-row items-center gap-[4px]"
          style={{ backgroundColor: scheme().primaryContainer }}
        >
          <DetailGlyph
            name="openExternal"
            size={12}
            color={() => scheme().onPrimaryContainer}
          />
          <Text
            class="text-[12px] leading-[16px] font-bold"
            style={{ color: scheme().onPrimaryContainer }}
          >
            原网址
          </Text>
        </View>
      </View>

      {props.caption && props.caption.trim().length > 0 ? (
        <Text
          class="text-[12px] leading-[18px]"
          style={{ color: scheme().onSurface }}
        >
          {props.caption}
        </Text>
      ) : null}
    </View>
  );
}

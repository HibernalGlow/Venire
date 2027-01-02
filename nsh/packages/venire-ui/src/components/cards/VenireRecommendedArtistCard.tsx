import { Image, Text, View, type ImageAsset } from "nsh";
import { Avatar, Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../expressive/VenireSuperellipse";

const RAW_PXIMG_RE = /^https?:\/\/[^/]*pximg\.net\//i;

/**
 * Returns true only for image sources that NSH `<Image>` / `<Avatar>` can load
 * directly without hitting Pixiv's hotlink 403 block (no Referer header).
 */
export function isRenderableArtistImage(
  src: string | ImageAsset | undefined | null,
): src is string | ImageAsset {
  if (!src) return false;
  if (typeof src === "string") {
    const trimmed = src.trim();
    if (!trimmed) return false;
    return !RAW_PXIMG_RE.test(trimmed);
  }
  return true;
}

function isNonEmptyPreview(
  src: string | ImageAsset | undefined | null,
): src is string | ImageAsset {
  if (!src) return false;
  if (typeof src === "string") return src.trim().length > 0;
  return true;
}

export interface VenireRecommendedArtistCardProps {
  readonly id: string;
  readonly name: string;
  readonly subtitle?: string;
  readonly avatarUrl?: string | ImageAsset;
  readonly followed?: boolean;
  readonly previews: readonly (string | ImageAsset)[];
  readonly previewCount?: number;
  readonly width: number;
  readonly compact?: boolean;
  readonly previewGridHeight?: number;
  readonly surfaceTone?: "surfaceContainer" | "surfaceContainerLow";
  readonly emptyPreviewLabel?: string;
  readonly testIDPrefix?: string;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleFollow?: (artistId: string, artistName: string) => void;
}

export function VenireRecommendedArtistCard(
  props: VenireRecommendedArtistCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const compact = () => Boolean(props.compact);
  const bg = () =>
    props.surfaceTone === "surfaceContainerLow"
      ? c().surfaceContainerLow
      : c().surfaceContainer;
  const limit = () =>
    Math.max(1, Math.min(12, Math.round(props.previewCount ?? 6)));
  const slots = () => props.previews.filter(isNonEmptyPreview).slice(0, limit());
  const gridHeight = () => props.previewGridHeight ?? (compact() ? 124 : 96);
  const trimmedSubtitle = () => props.subtitle?.trim() ?? "";

  const previewMetrics = () => {
    const count = slots().length;
    const rows = Math.max(1, Math.ceil(count / 4));
    const columns = Math.max(1, Math.ceil(count / rows));
    const cellWidth = Math.max(
      36,
      Math.floor((props.width - 22 - 4 * (columns - 1)) / columns),
    );
    const cellHeight = Math.max(
      40,
      Math.floor((gridHeight() - 4 * (rows - 1)) / rows),
    );
    return { cellWidth, cellHeight };
  };

  const prefix = () => props.testIDPrefix?.trim() || "";
  const containerTestID = () =>
    prefix() ? `${prefix()}-previews-${props.id}` : undefined;
  const cellTestID = (idx: number) =>
    prefix() ? `${prefix()}-preview-${props.id}-${idx}` : undefined;

  return (
    <VenireSuperellipseSurface
      radius={VENIRE_SHAPE_TOKENS.extraLarge}
      fillColor={bg()}
      borderWidth={0}
      class="p-[11px] gap-[9px] shrink-0"
      style={{ width: props.width }}
    >
      <View class="flex-row items-center justify-between gap-[6px]">
        <View
          role="button"
          accessibilityLabel={`打开画师主页：${props.name}`}
          onPress={() => props.onOpenArtist?.(props.id, props.name)}
          class="flex-row items-center gap-[7px] shrink overflow-hidden"
          style={{ minWidth: 0, flexShrink: 1 }}
        >
          <View style={{ flexShrink: 0 }}>
            <Avatar
              src={isRenderableArtistImage(props.avatarUrl) ? props.avatarUrl : null}
              name={props.name}
              size={compact() ? 26 : 30}
              tone="primary"
              shape="full"
            />
          </View>
          <View style={{ minWidth: 0, flexShrink: 1, gap: 1 }}>
            <Text
              class="text-[12px] leading-[16px] font-extrabold truncate"
              style={{ color: c().onSurface, minWidth: 0, flexShrink: 1 }}
            >
              {props.name}
            </Text>
            {trimmedSubtitle().length > 0 ? (
              <Text
                class="text-[10.5px] leading-[14px] truncate"
                style={{ color: c().onSurfaceVariant, minWidth: 0, flexShrink: 1 }}
              >
                {trimmedSubtitle()}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          style={{ flexShrink: 0 }}
          accessibilityState={{ selected: Boolean(props.followed) }}
        >
          <Button
            variant={props.followed ? "tonal" : "filled"}
            size={24}
            accessibilityLabel={
              props.followed
                ? `取消关注：${props.name}`
                : `关注画师：${props.name}`
            }
            label={props.followed ? "已关注" : "+ 关注"}
            onPress={() => props.onToggleFollow?.(props.id, props.name)}
          />
        </View>
      </View>

      {slots().length > 0 ? (
        <View
          class="flex-row flex-wrap gap-[4px]"
          role="button"
          testID={containerTestID()}
          accessibilityLabel={props.name}
          onPress={() => props.onOpenArtist?.(props.id, props.name)}
        >
          {slots().map((src, i) => {
            const { cellWidth, cellHeight } = previewMetrics();
            return (
              <View
                class="rounded-[8px] overflow-hidden"
                testID={cellTestID(i)}
                style={{
                  width: cellWidth,
                  height: cellHeight,
                  backgroundColor: c().surfaceContainerHigh,
                }}
              >
                {isRenderableArtistImage(src) ? (
                  <Image
                    src={src}
                    class="w-full h-full"
                    style={{ objectFit: "cover" }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : props.emptyPreviewLabel ? (
        <View
          role="button"
          accessibilityLabel={`浏览画师 ${props.name} 的作品`}
          onPress={() => props.onOpenArtist?.(props.id, props.name)}
          style={{
            height: 56,
            borderRadius: 10,
            borderCurve: "continuous",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainerHigh,
          }}
        >
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            {props.emptyPreviewLabel}
          </Text>
        </View>
      ) : null}
    </VenireSuperellipseSurface>
  );
}

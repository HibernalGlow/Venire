/**
 * Ptilo high-reuse product components composed strictly from `@venire/ui` tokens.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "./components/expressive";
import type { VenirePalette } from "./primitives";

export interface PtiloTrendingTagSpec {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly stripA: string;
  readonly stripB: string;
  readonly stripC: string;
}

export interface PtiloArtworkCardSpec {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly artistInitial: string;
  readonly artistBadgeHighlighted?: boolean;
  readonly pages: number;
  readonly hasSeriesBadge?: boolean;
  readonly likes: number;
  readonly bookmarked: boolean;
  readonly tags: readonly { readonly label: string; readonly favorite?: boolean }[];
  readonly extraTagCount?: number;
  readonly topTone: string;
  readonly midTone: string;
  readonly bottomTone: string;
}

export interface PtiloWorkspaceBubbleSpec {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly subtitle: string;
}

export function PtiloTrendingTagCard(props: {
  item: PtiloTrendingTagSpec;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  return (
    <View role="button" onPress={props.onPress} class="w-[152px] gap-1.5">
      <View class="flex-row h-[72px] gap-1">
        <View class={`flex-[5] rounded-[12px] ${props.item.stripA}`} />
        <View class={`flex-[2] rounded-[10px] ${props.item.stripB}`} />
        <View class={`flex-[2] rounded-[10px] ${props.item.stripC}`} />
      </View>
      <View class="px-0.5 gap-0.5">
        <Text class={`text-xs font-bold ${props.palette().text}`}>{props.item.title}</Text>
        <Text class={`text-[10px] ${props.palette().muted}`}>{props.item.subtitle}</Text>
      </View>
    </View>
  );
}

export function PtiloOverlayArtworkCard(props: {
  artwork: PtiloArtworkCardSpec;
  bookmarked: () => boolean;
  onOpen: () => void;
  onToggleBookmark: () => void;
}) {
  const art = props.artwork;
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      role="button"
      onPress={props.onOpen}
      class={`w-[172px] h-[238px] rounded-[18px] overflow-hidden justify-between ${art.topTone} border`}
      style={{ borderColor: c().outlineVariant }}
    >
      {/* Top atmospheric tint + corner badges */}
      <View class="flex-row items-center justify-between p-2">
        <View
          class="px-2 py-0.5 rounded-[7px]"
          style={{ backgroundColor: c().surfaceContainerLowest }}
        >
          <Text class="text-[10px] font-bold text-[#F3F5F8]">{`${art.pages}P`}</Text>
        </View>
        {art.hasSeriesBadge ? (
          <View
            class="w-6 h-6 rounded-[7px] items-center justify-center"
            style={{ backgroundColor: c().surfaceContainerLowest }}
          >
            <Text class="text-[10px] font-bold text-[#E6E9F0]">▣</Text>
          </View>
        ) : null}
      </View>

      {/* Middle atmospheric transition */}
      <View class={`flex-1 ${art.midTone}`} />

      {/* Bottom dark overlay scrim + title + tags + artist/likes/bookmark */}
      <View class={`px-2.5 pt-3 pb-2.5 gap-1.5 ${art.bottomTone}`}>
        <Text class="text-[12px] font-bold text-[#FFFFFF]">{art.title}</Text>

        {/* Tag chip row */}
        <View class="flex-row flex-wrap items-center gap-1">
          {art.tags.map((tag) => (
            <View
              class="px-1.5 py-0.5 rounded-[6px]"
              style={{
                backgroundColor: tag.favorite ? "#3C6FB8" : c().surfaceContainer,
              }}
            >
              <Text
                class={`text-[9px] font-semibold ${
                  tag.favorite ? "text-[#FFFFFF]" : "text-[#CFD6D0]"
                }`}
              >
                {tag.label}
              </Text>
            </View>
          ))}
          {art.extraTagCount && art.extraTagCount > 0 ? (
            <View
              class="px-1.5 py-0.5 rounded-[6px]"
              style={{ backgroundColor: c().surfaceContainerHigh }}
            >
              <Text class="text-[9px] font-semibold text-[#B9C2BC]">{`+${art.extraTagCount}`}</Text>
            </View>
          ) : null}
        </View>

        {/* Artist badge + like count + bookmark heart */}
        <View class="flex-row items-center justify-between pt-0.5">
          <View class="flex-row items-center gap-1.5">
            <View
              class="flex-row items-center gap-1 px-1.5 py-0.5 rounded-full"
              style={{
                backgroundColor: art.artistBadgeHighlighted
                  ? "#2C64B8"
                  : c().surfaceContainer,
              }}
            >
              <View class="w-4 h-4 rounded-full bg-[#4B8BF5] items-center justify-center">
                <Text class="text-[8px] font-bold text-[#FFFFFF]">{art.artistInitial}</Text>
              </View>
              <Text class="text-[10px] font-semibold text-[#F0F4FA]">{art.artist}</Text>
            </View>
            <Text class="text-[10px] font-semibold text-[#F08674]">{`♥ ${art.likes}`}</Text>
          </View>

          <View
            role="button"
            onPress={props.onToggleBookmark}
            class="w-6 h-6 items-center justify-center"
          >
            <Text
              class="text-sm font-bold"
              style={{ color: props.bookmarked() ? c().tertiary : "#C5CDD4" }}
            >
              {props.bookmarked() ? "♥" : "♡"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function PtiloWorkspaceBubbleItem(props: {
  bubble: PtiloWorkspaceBubbleSpec;
  palette: () => VenirePalette;
  onSelect: () => void;
  onDismiss: () => void;
}) {
  return (
    <View
      role="button"
      onPress={props.onSelect}
      class={`flex-row items-center justify-between px-2.5 py-2 rounded-[16px] ${props.palette().bubbleBg}`}
    >
      <View class="flex-row items-center gap-2">
        <View class="w-7 h-7 rounded-full bg-[#24324A] items-center justify-center">
          <Text class="text-[9px] font-bold text-[#A9C7FF]">{props.bubble.badge}</Text>
        </View>
        <View class="gap-0.5">
          <Text class={`text-[11px] font-semibold ${props.palette().text}`}>
            {props.bubble.title}
          </Text>
          <Text class={`text-[10px] ${props.palette().muted}`}>
            {props.bubble.subtitle}
          </Text>
        </View>
      </View>
      <View
        role="button"
        onPress={props.onDismiss}
        class="w-5 h-5 items-center justify-center"
      >
        <Text class={`text-xs ${props.palette().muted}`}>×</Text>
      </View>
    </View>
  );
}

import { mount, signal, Text, View, type ImageAsset } from "nsh";
import {
  PtiloMasonryGrid,
  resolvePtiloWaterfallColumns,
  type PtiloCardInfoStyle,
} from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  PtiloOverlayArtworkCard,
  type PtiloOverlayArtworkData,
} from "../../../packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";

import art0 from "./assets/art_0.jpg";
import art1 from "./assets/art_1.jpg";
import art2 from "./assets/art_2.jpg";
import art3 from "./assets/art_3.jpg";
import art4 from "./assets/art_4.jpg";
import art5 from "./assets/art_5.jpg";

interface MasonryArtItem extends PtiloOverlayArtworkData {
  readonly width: number;
  readonly height: number;
}

const THUMBS: readonly ImageAsset[] = [art0, art1, art2, art3, art4, art5];

const ITEMS: readonly MasonryArtItem[] = [
  { id: "m1", title: "【創作】星海幻境", artistName: "蒼川なな", artistRelation: "followed", bookmarkCount: 18420, cover: THUMBS[0], pagePreviewUrls: [THUMBS[0], THUMBS[1]], pageCount: 14, rankBadge: 1, width: 1600, height: 2200, tags: [{ name: "光影构图", kind: "favorite" }, { name: "オリジナル" }] },
  { id: "m2", title: "大切", artistName: "白羽工房", bookmarkCount: 12190, cover: THUMBS[1], pageCount: 4, width: 1600, height: 1100, tags: [{ name: "オリジナル", kind: "favorite" }] },
  { id: "m3", title: "メリークリスマス", artistName: "雪軌道", bookmarkCount: 10940, cover: THUMBS[2], pageCount: 1, isAi: true, width: 1600, height: 1100, tags: [{ name: "クリスマス" }] },
  { id: "m4", title: "冬日玻璃花房", artistName: "汐月", bookmarkCount: 8740, cover: THUMBS[3], pageCount: 6, hasSeries: true, width: 1400, height: 1800, tags: [{ name: "風景", kind: "favorite" }] },
  { id: "m5", title: "Pearl", artistName: "ABP_ART", artistRelation: "followed", bookmarkCount: 11276, cover: THUMBS[4], pageCount: 2, isAnimatedGif: true, width: 1500, height: 2100, tags: [{ name: "オリジナル", kind: "favorite" }] },
  { id: "m6", title: "暮色海平线", artistName: "墨叶", bookmarkCount: 10688, cover: THUMBS[5], pageCount: 8, isAi: true, width: 1600, height: 1000, tags: [{ name: "海" }] },
  { id: "m7", title: "晨曦云海", artistName: "夜轨", bookmarkCount: 8709, cover: THUMBS[1], pageCount: 3, width: 1600, height: 1000, tags: [{ name: "风景", kind: "favorite" }] },
  { id: "m8", title: "雪国", artistName: "太郎酱", bookmarkCount: 412, cover: THUMBS[2], pageCount: 7, isAi: true, width: 1200, height: 1600, tags: [{ name: "風景", kind: "favorite" }] },
  { id: "m9", title: "朝仓小夜", artistName: "不满福", bookmarkCount: 2890, cover: THUMBS[3], pageCount: 8, isR18: true, width: 1200, height: 1600, tags: [{ name: "女の子" }] },
  { id: "m10", title: "星宫雅美", artistName: "sHu", bookmarkCount: 3560, cover: THUMBS[4], pageCount: 4, width: 1200, height: 1600, tags: [{ name: "オリジナル", kind: "favorite" }] },
  { id: "m11", title: "海岸微光", artistName: "汐月", bookmarkCount: 1980, cover: THUMBS[5], pageCount: 8, isAi: true, width: 1200, height: 1600, tags: [{ name: "海", kind: "favorite" }] },
  { id: "m12", title: "雨夜电车", artistName: "Kaito", bookmarkCount: 6420, cover: THUMBS[0], pageCount: 1, width: 1600, height: 1100, tags: [{ name: "街景" }] },
  { id: "m13", title: "晴空栈道", artistName: "Aoi", bookmarkCount: 5120, cover: THUMBS[1], pageCount: 2, width: 900, height: 1280, tags: [{ name: "蓝天", kind: "favorite" }] },
  { id: "m14", title: "夜色霓虹", artistName: "Ren", bookmarkCount: 9340, cover: THUMBS[2], pageCount: 5, width: 900, height: 1420, tags: [{ name: "赛博" }] },
  { id: "m15", title: "冬日书店", artistName: "Mina", bookmarkCount: 4230, cover: THUMBS[3], pageCount: 1, width: 1100, height: 1100, tags: [{ name: "暖光", kind: "favorite" }] },
  { id: "m16", title: "云端温室", artistName: "Nana", bookmarkCount: 7810, cover: THUMBS[4], pageCount: 3, width: 1040, height: 1040, tags: [{ name: "玻璃" }] },
  { id: "m17", title: "山间电车", artistName: "Haru", bookmarkCount: 3180, cover: THUMBS[5], pageCount: 1, width: 920, height: 1300, tags: [{ name: "旅途" }] },
  { id: "m18", title: "雨后石阶", artistName: "Yui", bookmarkCount: 4890, cover: THUMBS[0], pageCount: 2, width: 1260, height: 920, tags: [{ name: "胶片", kind: "favorite" }] },
];

const INFO_STYLES: readonly PtiloCardInfoStyle[] = ["overlay", "classic", "pure"];

function InnerGrid(props: {
  readonly width: number;
  readonly height: number;
  readonly isDark: () => boolean;
  readonly infoStyle: () => PtiloCardInfoStyle;
  readonly onToggleTheme: () => void;
  readonly onCycleStyle: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const bookmarked = signal<readonly string[]>(["m1", "m5", "m10"]);
  const spacing = FREYA_PTILO_DEFAULTS.cards.cardGridSpacingDp; // 12
  const cornerRadius = FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp; // 8
  const cardMinWidth = FREYA_PTILO_DEFAULTS.cards.cardMinWidthDp; // 210
  const pad = 16;
  const gridWidth = props.width - pad * 2;
  const cols = resolvePtiloWaterfallColumns({
    width: gridWidth,
    layoutMode: FREYA_PTILO_DEFAULTS.cards.feedLayoutMode,
    cardMinWidthDp: cardMinWidth,
    spacing,
  });

  const toggleBookmark = (id: string) => {
    bookmarked.update((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <View
      style={{
        width: props.width,
        height: props.height,
        backgroundColor: colors().surface,
        padding: pad,
        rowGap: 12,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          height: 36,
        }}
      >
        <Text
          style={{
            color: colors().onSurface,
            fontSize: 16,
            fontWeight: "700",
          }}
        >
          {`NSH-66 瀑布流 · ${props.width}×${props.height} · ${cols}列 · gap:${spacing} · r:${cornerRadius} · minW:${cardMinWidth} · ${props.infoStyle()}`}
        </Text>
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="toggle-theme"
            onPress={props.onToggleTheme}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: colors().surfaceContainerHigh,
            }}
          >
            <Text style={{ color: colors().onSurface, fontSize: 11 }}>
              {props.isDark() ? "dark" : "light"}
            </Text>
          </View>
          <View
            role="button"
            testID="cycle-style"
            accessibilityLabel="cycle-style"
            onPress={props.onCycleStyle}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: colors().primaryContainer,
            }}
          >
            <Text style={{ color: colors().onPrimaryContainer, fontSize: 11 }}>
              {props.infoStyle()}
            </Text>
          </View>
        </View>
      </View>

      <PtiloMasonryGrid
        testID="nsh66-masonry-grid"
        items={ITEMS}
        viewportWidth={gridWidth}
        layoutMode={FREYA_PTILO_DEFAULTS.cards.feedLayoutMode}
        cardMinWidthDp={cardMinWidth}
        spacing={spacing}
        aspectMode="masonry"
        getItemSize={(it) => ({ width: it.width, height: it.height })}
        renderItem={(it, geom) => (
          <PtiloOverlayArtworkCard
            artwork={it}
            width={geom.width}
            height={geom.height}
            cornerRadius={cornerRadius}
            infoStyle={props.infoStyle()}
            showTags={FREYA_PTILO_DEFAULTS.cards.cardShowTags}
            tagDisplayMode={FREYA_PTILO_DEFAULTS.cards.cardTagDisplayMode}
            showAiBadge={FREYA_PTILO_DEFAULTS.cards.cardShowAiBadge}
            compactBookmarkCount={FREYA_PTILO_DEFAULTS.cards.cardCompactBookmarkCount}
            enableMultiCarousel={FREYA_PTILO_DEFAULTS.cards.masonryMultiImageCarousel}
            bookmarked={() => bookmarked().includes(it.id)}
            onToggleBookmark={() => toggleBookmark(it.id)}
            isDark={props.isDark}
            testID={`nsh66-card-${it.id}`}
          />
        )}
      />
    </View>
  );
}

export function createNsh66MasonryView(width: number, height: number) {
  return function Nsh66MasonryView() {
    const isDark = signal(true);
    const styleIdx = signal(0);
    const infoStyle = () => INFO_STYLES[styleIdx() % INFO_STYLES.length];
    return (
      <VenireExpressiveThemeProvider
        preset="ptiloSage"
        appearanceOverride={isDark() ? "dark" : "light"}
      >
        <InnerGrid
          width={width}
          height={height}
          isDark={isDark}
          infoStyle={infoStyle}
          onToggleTheme={() => isDark.update((v) => !v)}
          onCycleStyle={() => styleIdx.update((n) => (n + 1) % INFO_STYLES.length)}
        />
      </VenireExpressiveThemeProvider>
    );
  };
}

mount(createNsh66MasonryView(1920, 1209));

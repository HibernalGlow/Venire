import { Canvas, Image, type ImageAsset, signal, Text, View } from "nsh";
import {
  PtiloMasonryGrid,
  resolvePtiloWaterfallColumns,
  type PtiloMasonryCellGeometry,
} from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

import artworkCoverMain from "./assets/FeedCardsShowcase_cover_main.png";
import tagTileA from "./assets/FeedCardsShowcase_tag_a.png";
import tagTileB from "./assets/FeedCardsShowcase_tag_b.png";
import tagTileC from "./assets/FeedCardsShowcase_tag_c.png";

const SHARED_THUMBS: readonly ImageAsset[] = [
  artworkCoverMain,
  tagTileA,
  tagTileB,
  tagTileC,
];

export interface SampleArt {
  readonly id: string;
  readonly title: string;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly thumb: ImageAsset;
}

export const ART: readonly SampleArt[] = [
  { id: "a1", title: "晨雾 · 宽幅", width: 1600, height: 900, color: "#4A6FA5", thumb: SHARED_THUMBS[0] },
  { id: "a2", title: "夜樱 · 竖幅", width: 700, height: 1200, color: "#B85C7B", thumb: SHARED_THUMBS[1] },
  { id: "a3", title: "方图 · 静物", width: 900, height: 900, color: "#5E9A87", thumb: SHARED_THUMBS[2] },
  { id: "a4", title: "长卷 · 横幅", width: 2000, height: 900, color: "#C48B4A", thumb: SHARED_THUMBS[3] },
  { id: "a5", title: "少女 · 竖幅", width: 800, height: 1280, color: "#7B6BB0", thumb: SHARED_THUMBS[0] },
  { id: "a6", title: "街景 · 宽幅", width: 1440, height: 960, color: "#4E8CA8", thumb: SHARED_THUMBS[1] },
  { id: "a7", title: "雨夜 · 竖幅", width: 720, height: 1180, color: "#9C5A68", thumb: SHARED_THUMBS[2] },
  { id: "a8", title: "海 · 超宽", width: 2400, height: 900, color: "#3E8E9C", thumb: SHARED_THUMBS[3] },
  { id: "a9", title: "未知画幅", width: 0, height: 0, color: "#7A8494", thumb: SHARED_THUMBS[0] },
  { id: "a10", title: "肖像 · 竖幅", width: 900, height: 1400, color: "#A36E9D", thumb: SHARED_THUMBS[1] },
  { id: "a11", title: "插画 · 方图", width: 1000, height: 1000, color: "#6A9E65", thumb: SHARED_THUMBS[2] },
  { id: "a12", title: "黄昏 · 横幅", width: 1600, height: 1000, color: "#C97552", thumb: SHARED_THUMBS[3] },
];

const DARK_BG = "#11140E";

function SampleCard(props: {
  readonly art: SampleArt;
  readonly geometry: PtiloMasonryCellGeometry;
}) {
  const { art, geometry } = props;
  return (
    <View
      testID={`masonry-card-${art.id}`}
      style={{
        width: geometry.width,
        height: geometry.height,
        borderRadius: 16,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: art.color,
      }}
    >
      <Image
        src={art.thumb}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      <Canvas
        style={{ width: "100%", height: "100%" }}
        draw={(ctx, size) => {
          const grad = ctx.createLinearGradient(0, size.height * 0.35, 0, size.height);
          grad.addColorStop(0, "rgba(12, 15, 11, 0)");
          grad.addColorStop(0.74, "rgba(12, 15, 11, 0.60)");
          grad.addColorStop(1.0, "rgba(10, 13, 9, 0.91)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, size.width, size.height);
        }}
      />
      <View style={{ position: "absolute", left: 10, right: 10, bottom: 8 }}>
        <Text style={{ color: "#FFFFFF", fontSize: 12.5, fontWeight: "700" }}>
          {art.title}
        </Text>
        <Text style={{ color: "rgba(255,255,255,0.78)", fontSize: 10 }}>
          {`列 ${geometry.column + 1} · 比例 ${geometry.aspectRatio.toFixed(2)}`}
        </Text>
      </View>
    </View>
  );
}

export function MasonryHarness(props: { readonly initialWidth: number }) {
  const viewportWidth = signal(props.initialWidth);
  return (
    <View
      style={{
        flex: 1,
        padding: 20,
        backgroundColor: DARK_BG,
        rowGap: 14,
      }}
    >
      <Text style={{ fontSize: 18, fontWeight: "700", color: "#E2E3D8" }}>
        {`Ptilo Masonry Grid · 宽度 ${Math.round(viewportWidth())} · 列数 ${resolvePtiloWaterfallColumns({ width: viewportWidth(), layoutMode: "masonry" })}`}
      </Text>
      <PtiloMasonryGrid
        items={ART}
        viewportWidth={viewportWidth() - 40}
        testID="masonry-grid"
        getItemSize={(art) => ({ width: art.width, height: art.height })}
        renderItem={(art, geometry) => (
          <SampleCard art={art} geometry={geometry} />
        )}
      />
    </View>
  );
}

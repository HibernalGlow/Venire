// Showcase for VenireGlobalCarousel covering populated (dots + counter + thumbnails),
// loading, error, and empty states using dynamic theme tokens.

import { ScrollView, Text, View, signal } from "nsh";
import { Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireGlobalCarousel,
  type VenireCarouselItem,
} from "./VenireGlobalCarousel";

const SAMPLE_SLIDES: readonly VenireCarouselItem[] = [
  {
    id: "slide-1",
    title: "每日精选插画",
    subtitle: "支持左右滑动手势、键盘方向键与底部缩略图联动",
    badge: "推荐",
  },
  {
    id: "slide-2",
    title: "细节原图预览",
    subtitle: "自动触发邻近页预加载回调，降低切页等待",
    badge: "详情",
  },
  {
    id: "slide-3",
    title: "多图卡片轮播",
    subtitle: "全站复用统一原语，不再耦合于单一详情页",
    badge: "组件",
  },
  {
    id: "slide-4",
    title: "动态主题配色",
    subtitle: "全部色彩读取 useVenireExpressiveTheme() 语义 Token",
    badge: "M3E",
  },
];

export function VenireGlobalCarouselShowcase() {
  const theme = useVenireExpressiveTheme();
  const [mode, setMode] = signal<"normal" | "loading" | "error" | "empty">("normal");
  const [activeIndex, setActiveIndex] = signal(0);
  const [preloaded, setPreloaded] = signal<string>("—");

  return (
    <ScrollView class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <View class="p-[16px] gap-[14px]">
        <View class="gap-[4px]">
          <Text class="text-[18px] font-semibold" style={{ color: theme().colors.onSurface }}>
            VenireGlobalCarousel（NSH-53）
          </Text>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            全站通用轮播图 · 当前页：{activeIndex() + 1} · 预加载邻近页：{preloaded()}
          </Text>
        </View>

        <View class="flex-row flex-wrap gap-[8px]">
          <Chip
            label="正常多图"
            selected={mode() === "normal"}
            onPress={() => setMode("normal")}
          />
          <Chip
            label="加载态"
            selected={mode() === "loading"}
            onPress={() => setMode("loading")}
          />
          <Chip
            label="错误态"
            selected={mode() === "error"}
            onPress={() => setMode("error")}
          />
          <Chip
            label="空态"
            selected={mode() === "empty"}
            onPress={() => setMode("empty")}
          />
        </View>

        <VenireGlobalCarousel
          items={mode() === "empty" ? [] : SAMPLE_SLIDES}
          activeIndex={activeIndex()}
          loop
          indicatorMode="both"
          showArrows
          showThumbnails
          preloadRadius={1}
          loading={mode() === "loading"}
          error={mode() === "error" ? "网络超时，无法加载轮播资源" : null}
          onIndexChange={(idx) => setActiveIndex(idx)}
          onPreloadIndices={(indices) => setPreloaded(indices.map((i) => i + 1).join(", "))}
          onRetry={() => setMode("normal")}
          onEmptyAction={() => setMode("normal")}
        />

        <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
          <View class="p-[12px] gap-[4px]">
            <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
              交互说明
            </Text>
            <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
              左右滑动 / 方向键切换 / Home 与 End 跳转首尾 / 底部缩略图联动 / 空态与错误态重试占位
            </Text>
          </View>
        </Card>
      </View>
    </ScrollView>
  );
}

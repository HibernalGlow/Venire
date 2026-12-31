/**
 * 1:1 Apples-to-apples NSH parity harness matching the real Flutter
 * `VenireBentoDetailSurface` baseline (`ptilo_detail_real_*.png`, preset: `fuyunjian`).
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  DetailGlyph,
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  VenireDetailBentoModuleCard,
  VenireDetailBentoSurface,
  VenireDetailCollapsePill,
  VenireDetailTagChip,
} from "../packages/venire-ui/src/components/detail";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";

const TAGS: ReadonlyArray<{
  label: string;
  tone: "favorite" | "accent" | "normal" | "blocked";
  selectable?: boolean;
  selected?: boolean;
}> = [
  { label: "白面鸮", tone: "favorite" },
  { label: "厚涂", tone: "favorite" },
  { label: "明日方舟", tone: "accent" },
  { label: "玻璃花房", tone: "normal", selectable: true, selected: true },
  { label: "清晨", tone: "normal" },
  { label: "原创构图", tone: "normal" },
  { label: "AI屏蔽", tone: "blocked" },
];

interface ParityState {
  readonly isDark: boolean;
  readonly wide: boolean;
}

const STATES: readonly ParityState[] = [
  { isDark: true, wide: false },
  { isDark: false, wide: false },
  { isDark: true, wide: true },
];

function DetailParityContent(props: {
  readonly cur: () => ParityState;
  readonly onNext: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isDark = () => props.cur().isDark;
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      isDark(),
      theme().amoledBlack,
    );

  const tagsCard = (
    <VenireDetailBentoModuleCard
      variant="tags"
      title="标签"
      countText="7"
      accentColor={scheme().primary}
      isDark={isDark}
    >
      <View class="flex-row flex-wrap gap-[6px]">
        {TAGS.map((t) => (
          <VenireDetailTagChip
            label={t.label}
            prefixText="#"
            tone={t.tone}
            selectable={t.selectable}
            selected={() => Boolean(t.selected)}
            isDark={isDark}
            onPress={() => {}}
          />
        ))}
      </View>
    </VenireDetailBentoModuleCard>
  );

  const galleryCard = (
    <VenireDetailBentoModuleCard
      variant="gallery"
      title="画面预览"
      countText="3"
      accentColor={scheme().secondary}
      isDark={isDark}
    >
      <View
        class="items-center justify-center"
        style={{
          height: 156,
          backgroundColor: "#3E513B",
          borderRadius: 18,
        }}
      >
        <Text
          class="text-[13px] leading-[18px] font-bold"
          style={{ color: "#FFFFFF" }}
        >
          晨雾中的白面鸮与玻璃花房 · P1
        </Text>
      </View>
    </VenireDetailBentoModuleCard>
  );

  return (
    <View
      class="flex-1 relative"
      style={{ backgroundColor: scheme().surface }}
    >
      <Scroll class="flex-1">
        <View class="p-[12px]">
          <View
            class="flex-col gap-[10px] p-[14px]"
            style={{
              backgroundColor: scheme().surfaceContainerLow,
              borderRadius: 28,
              borderWidth: 1,
              borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
            }}
          >
            {/* Header (exact 48px minHeight matching IconButton in venire_bento_detail_surface.dart) */}
            <View class="flex-row items-center justify-between h-[48px]">
              <Text
                class="text-[16px] leading-[22px] font-extrabold"
                style={{ color: scheme().onSurface }}
              >
                作品详情
              </Text>
              <View
                role="button"
                onPress={() => {}}
                class="w-[36px] h-[36px] items-center justify-center"
              >
                <DetailGlyph
                  name="close"
                  size={20}
                  color={() => scheme().onSurfaceVariant}
                />
              </View>
            </View>

            {/* Hero */}
            <VenireDetailBentoSurface variant="hero" padding={14} isDark={isDark}>
              <Text
                class="text-[16px] leading-[22px] font-extrabold"
                style={{ color: scheme().onSurface }}
              >
                晨雾中的白面鸮与玻璃花房
              </Text>
              <Text
                class="mt-[6px] text-[12px] leading-[16px]"
                style={{ color: scheme().onSurfaceVariant }}
              >
                白面鸮工房 · @ptilopsis_lab · Pixiv
              </Text>
            </VenireDetailBentoSurface>

            {/* Responsive 3:2 Split (tags | gallery) */}
            {props.cur().wide ? (
              <View class="flex-row items-start gap-[12px]">
                <View style={{ flex: 3 }}>{tagsCard}</View>
                <View style={{ flex: 2 }}>{galleryCard}</View>
              </View>
            ) : (
              <View class="flex-col gap-[10px]">
                {tagsCard}
                {galleryCard}
              </View>
            )}

            {/* Stats */}
            <VenireDetailBentoModuleCard
              variant="stats"
              title="作品信息"
              countText="2400×3200"
              accentColor={scheme().tertiary}
              isDark={isDark}
            >
              <View class="flex-row justify-around py-[2px]">
                <Text class="text-[12px] font-semibold" style={{ color: scheme().onSurface }}>
                  3.8w 浏览
                </Text>
                <Text class="text-[12px] font-semibold" style={{ color: scheme().onSurface }}>
                  4.2k 点赞
                </Text>
                <Text class="text-[12px] font-semibold" style={{ color: scheme().onSurface }}>
                  2.9k 收藏
                </Text>
                <Text class="text-[12px] font-semibold" style={{ color: scheme().onSurface }}>
                  12-18
                </Text>
              </View>
            </VenireDetailBentoModuleCard>

            {/* Collapsible Comments */}
            <VenireDetailBentoModuleCard
              variant="comments"
              title="评论"
              countText="2"
              collapsible={true}
              isDark={isDark}
            >
              <Text
                class="text-[12px] leading-[18px]"
                style={{ color: scheme().onSurface }}
              >
                夜轨：光影层次太舒服了，温室顶部的逆光处理很有空气感！
              </Text>
            </VenireDetailBentoModuleCard>

            {/* Bottom Collapse Pill */}
            <View class="items-center pt-[4px]">
              <VenireDetailCollapsePill
                label="收起详情"
                elevated={false}
                isDark={isDark}
                onPress={() => {}}
              />
            </View>
          </View>
        </View>
      </Scroll>

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button onPress={props.onNext}>NEXT_STATE</Button>
      </View>
    </View>
  );
}

function DetailParityShowcase() {
  const idx = signal(0);
  const cur = () => STATES[idx() % STATES.length];

  return (
    <VenireExpressiveThemeProvider
      preset="fuyunjian"
      appearanceOverride={cur().isDark ? "dark" : "light"}
    >
      <DetailParityContent
        cur={cur}
        onNext={() => idx.update((n) => n + 1)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(DetailParityShowcase);

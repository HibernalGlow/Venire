/**
 * NSH 1:1 visual parity showcase for `venire_bento_detail` (`PtiloImageDetailPage` Bento stack).
 * State 0 & 1 match the real `venire_bento_detail` Dart widget baseline
 * (`ptilo_detail_real_dark.png` & `ptilo_detail_real_light.png`, `VenirePalettePreset.ptiloSage`).
 * State 2+ exercise Energy/Calm themes and `6875e9883` interactive actions.
 */

import { StateFacade } from "venire-state-nshm";
import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  DetailGlyph,
  getDetailScheme,
  PtiloImageDetailPage,
  VenireDetailBentoModuleCard,
  VenireDetailBentoSurface,
  VenireDetailCollapsePill,
  VenireDetailMiniPill,
  VenireDetailTagChip,
  type PtiloArtworkDetailData,
} from "../packages/venire-ui/src/components/detail";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";

const SAMPLE_DETAIL: PtiloArtworkDetailData = {
  id: "illust:124883210",
  title: "晨雾中的白面鸮与玻璃花房",
  artistName: "白面鸮工房",
  artistHandle: "@ptilopsis_lab",
  artistInitial: "白",
  artistAccentHex: "#3186FF",
  pageCount: 3,
  likes: 4180,
  bookmarks: 2940,
  views: 38200,
  resolution: "2400×3200",
  publishDate: "12-18",
  sourceLabel: "Pixiv",
  seriesTitle: "晨雾温室录",
  pixivUserId: "9001",
  description:
    "清晨五点的玻璃温室里，雾气沿着铁艺拱门缓缓散开。尝试了更克制的冷暖对比与柔和的边缘高光。",
  pageColors: ["#3E513B", "#2C4E5A", "#4A5B2A"],
  tags: [
    { label: "白面鸮", tone: "favorite" },
    { label: "厚涂", tone: "favorite" },
    { label: "明日方舟", tone: "accent" },
    { label: "玻璃花房", tone: "normal" },
    { label: "清晨", tone: "normal" },
    { label: "原创构图", tone: "normal" },
    { label: "AI屏蔽", tone: "blocked" },
  ],
  comments: [
    {
      id: "c1",
      author: "夜轨",
      timestamp: "2小时前",
      text: "光影层次太舒服了，温室顶部的逆光处理很有空气感！",
    },
    {
      id: "c2",
      author: "墨叶",
      timestamp: "5小时前",
      text: "色彩收敛得很耐看，收藏慢慢学习。",
    },
  ],
};

function RealBentoDetailSurface(props: {
  readonly isDark: () => boolean;
  readonly selectedTags: () => readonly string[];
  readonly onToggleTag: (t: string) => void;
}) {
  const scheme = () => getDetailScheme(props.isDark(), "calm_m3e", "ptilo_sage");

  return (
    <View
      class="flex-1 flex-col px-[14px] pt-[10px]"
      style={{ backgroundColor: scheme().surface }}
    >
      {/* Top header: 作品详情 + × */}
      <View class="h-[46px] flex-row items-center justify-between mb-[16px]">
        <Text
          class="text-[18px] leading-[24px] font-bold"
          style={{ color: scheme().onSurface }}
        >
          作品详情
        </Text>
        <View class="w-[32px] h-[32px] items-center justify-center">
          <DetailGlyph name="close" size={18} color={() => scheme().onSurface} />
        </View>
      </View>

      <View class="flex-col gap-[10px]">
        {/* Hero identity card (real baseline: y=72..158, h=86) */}
        <VenireDetailBentoSurface
          variant="hero"
          padding={14}
          isDark={props.isDark}
          palette="ptilo_sage"
        >
          <Text
            class="text-[17px] leading-[23px] font-bold"
            style={{ color: scheme().onSurface }}
          >
            {SAMPLE_DETAIL.title}
          </Text>
          <View class="mt-[8px] flex-row items-center gap-[10px]">
            <View
              class="px-[10px] py-[4px] rounded-full"
              style={{ backgroundColor: scheme().primaryContainer }}
            >
              <Text
                class="text-[12px] leading-[16px] font-semibold"
                style={{ color: scheme().onPrimaryContainer }}
              >
                {SAMPLE_DETAIL.artistName}
              </Text>
            </View>
            <Text
              class="text-[12px] leading-[16px] font-medium"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {SAMPLE_DETAIL.sourceLabel ?? "Pixiv"}
            </Text>
          </View>
        </VenireDetailBentoSurface>

        {/* Tags Bento module card (real baseline: y=168..304, h=136) */}
        <VenireDetailBentoModuleCard
          variant="tags"
          title="作品标签"
          countText={`${SAMPLE_DETAIL.tags.length}`}
          leadingShape="sunny"
          accentColor={scheme().primary}
          padding={13}
          isDark={props.isDark}
          palette="ptilo_sage"
        >
          <View class="flex-row flex-wrap gap-[7px]">
            {SAMPLE_DETAIL.tags.map((tag) => (
              <VenireDetailTagChip
                label={tag.label}
                prefixText="#"
                tone={tag.tone ?? "normal"}
                selectable={tag.label === "玻璃花房"}
                selected={() => props.selectedTags().includes(tag.label)}
                isDark={props.isDark}
                palette="ptilo_sage"
                onPress={() => props.onToggleTag(tag.label)}
              />
            ))}
          </View>
        </VenireDetailBentoModuleCard>

        {/* Stats Bento module card (real baseline: y=314..394, h=80) */}
        <VenireDetailBentoModuleCard
          variant="stats"
          title="作品信息"
          countText={SAMPLE_DETAIL.resolution}
          leadingShape="clover4Leaf"
          accentColor={scheme().secondary}
          padding={14}
          isDark={props.isDark}
          palette="ptilo_sage"
        >
          <View class="flex-row flex-wrap gap-[8px]">
            <VenireDetailMiniPill
              label={`收藏 ${SAMPLE_DETAIL.bookmarks}`}
              highlighted={() => true}
              isDark={props.isDark}
              palette="ptilo_sage"
            />
            <VenireDetailMiniPill
              label={`浏览 ${SAMPLE_DETAIL.views}`}
              isDark={props.isDark}
              palette="ptilo_sage"
            />
            <VenireDetailMiniPill
              label={`${SAMPLE_DETAIL.pageCount}P`}
              highlighted={() => true}
              isDark={props.isDark}
              palette="ptilo_sage"
            />
            <VenireDetailMiniPill
              label={SAMPLE_DETAIL.publishDate}
              isDark={props.isDark}
              palette="ptilo_sage"
            />
          </View>
        </VenireDetailBentoModuleCard>

        {/* Comments / description collapsible card (real baseline: y=404..496, h=92) */}
        <VenireDetailBentoModuleCard
          variant="comments"
          title="简介与评论"
          countText={`${SAMPLE_DETAIL.comments?.length ?? 0}`}
          collapsible={true}
          collapseLabel="收起"
          accentColor={scheme().primary}
          padding={13}
          isDark={props.isDark}
          palette="ptilo_sage"
        >
          <Text
            class="text-[13px] leading-[18px]"
            style={{ color: scheme().onSurface }}
          >
            {SAMPLE_DETAIL.description ?? ""}
          </Text>
        </VenireDetailBentoModuleCard>

        {/* Centered elevated collapse pill */}
        <View class="items-center mt-[2px]">
          <VenireDetailCollapsePill
            label="收起详情"
            elevated={false}
            isDark={props.isDark}
            palette="ptilo_sage"
            onPress={() => {}}
          />
        </View>
      </View>
    </View>
  );
}

interface DetailState {
  readonly mode: "bento_real" | "full_page";
  readonly isDark: boolean;
  readonly themeMode: "energy" | "calm_m3e";
}

const DEFAULT_IS_DARK = FREYA_PTILO_DEFAULTS.appearance.brightness === "dark";
const DEFAULT_THEME_MODE = FREYA_PTILO_DEFAULTS.appearance.themeMode;

const STATES: readonly DetailState[] = [
  { mode: "bento_real", isDark: DEFAULT_IS_DARK, themeMode: DEFAULT_THEME_MODE },
  { mode: "bento_real", isDark: !DEFAULT_IS_DARK, themeMode: DEFAULT_THEME_MODE },
  { mode: "full_page", isDark: DEFAULT_IS_DARK, themeMode: DEFAULT_THEME_MODE },
  { mode: "full_page", isDark: !DEFAULT_IS_DARK, themeMode: DEFAULT_THEME_MODE },
  { mode: "full_page", isDark: true, themeMode: "energy" },
];

function DetailShowcase() {
  const idx = signal(0);
  const page = signal(0);
  const selectedTags = signal<readonly string[]>(["玻璃花房"]);
  const cur = () => STATES[idx() % STATES.length];

  return (
    <View class="flex-1 relative">
      {cur().mode === "bento_real" ? (
        <RealBentoDetailSurface
          isDark={() => cur().isDark}
          selectedTags={selectedTags}
          onToggleTag={(t) =>
            selectedTags.update((prev) =>
              prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
            )
          }
        />
      ) : (
        <PtiloImageDetailPage
          gestureBridge={StateFacade}
          artwork={SAMPLE_DETAIL}
          activePage={page}
          isBookmarked={() => true}
          isFollowed={() => true}
          isKept={() => false}
          isWatchLater={() => false}
          isTranslated={() => false}
          selectedTags={selectedTags}
          isDark={() => cur().isDark}
          themeMode={() => cur().themeMode}
          onSelectPage={(p) => page.set(p)}
          onToggleBookmark={() => {}}
          onToggleFollow={() => {}}
          onToggleKeep={() => {}}
          onToggleWatchLater={() => {}}
          onOpenSeries={() => {}}
          onOpenPixivArtist={() => {}}
          onOpenInBrowser={() => {}}
          onToggleTranslate={() => {}}
          onClose={() => {}}
        />
      )}
      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button onPress={() => idx.update((n) => n + 1)}>NEXT_STATE</Button>
      </View>
    </View>
  );
}

mount(DetailShowcase);

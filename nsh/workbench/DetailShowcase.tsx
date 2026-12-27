/**
 * NSH 1:1 visual parity & motion showcase for `PtiloImageDetailPage` (Bento Detail).
 * Renders Energy Dark / Energy Light (390x844 mobile viewport) + heart bounce keyframes.
 */

import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../packages/venire-ui/src/components/detail";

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

interface DetailState {
  readonly isDark: boolean;
  readonly bookmarked: boolean;
  readonly followed: boolean;
  readonly kept: boolean;
  readonly heartT: number;
}

const STATES: readonly DetailState[] = [
  { isDark: true, bookmarked: false, followed: false, kept: false, heartT: 0 },
  { isDark: false, bookmarked: true, followed: true, kept: true, heartT: 1 },
  { isDark: true, bookmarked: true, followed: true, kept: false, heartT: 0.45 },
];

function DetailShowcase() {
  const idx = signal(0);
  const page = signal(0);
  const selectedTags = signal<readonly string[]>(["玻璃花房"]);

  const cur = () => STATES[idx() % STATES.length];

  return (
    <View class="flex-1 relative">
      <PtiloImageDetailPage
        artwork={SAMPLE_DETAIL}
        activePage={page}
        isBookmarked={() => cur().bookmarked}
        isFollowed={() => cur().followed}
        isKept={() => cur().kept}
        selectedTags={selectedTags}
        heartBounceProgress={() => cur().heartT}
        isDark={() => cur().isDark}
        onSelectPage={(p) => page.set(p)}
        onToggleBookmark={() => {}}
        onToggleFollow={() => {}}
        onToggleKeep={() => {}}
        onToggleTag={(t) =>
          selectedTags.update((prev) =>
            prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
          )
        }
        onClose={() => {}}
      />
      <View
        class="absolute right-0 bottom-0"
        style={{ opacity: 0.01 }}
      >
        <Button onPress={() => idx.update((n) => n + 1)}>NEXT_STATE</Button>
      </View>
    </View>
  );
}

mount(DetailShowcase);

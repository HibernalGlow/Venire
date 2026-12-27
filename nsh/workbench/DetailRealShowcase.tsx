/**
 * Isolated NSH 0.11 showcase for `detail_real/` — rebuilt 1:1 against real
 * running Ptilo captures (`flutter_latest/ptilo/desktop/detail-center.png`,
 * `desktop/detail-dockedRight.png`, `mobile/detail-ranking.png`) under the real
 * `~/.freya` Material 3 Expressive (`ptiloSage` Dark) theme.
 */

import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import {
  PtiloRealDetailWorkspace,
  type PtiloRealDetailData,
} from "../packages/venire-ui/src/components/detail_real";

import COVER_MAIN from "./FeedCardsShowcase_cover_main.png";
import COVER_A from "./FeedCardsShowcase_tag_a.png";
import COVER_B from "./FeedCardsShowcase_tag_b.png";
import COVER_C from "./FeedCardsShowcase_tag_c.png";

const REAL_DATA: PtiloRealDetailData = {
  id: "153713680",
  title: "红之森",
  artistName: "小行星",
  artistInitial: "小",
  artistWorksTitle: "あすてろid 作品",
  artistWorksCount: 29,
  pageCount: 8,
  bookmarks: 1926,
  views: 12724,
  resolution: "3000×1379",
  pageImages: [
    COVER_MAIN,
    COVER_A,
    COVER_MAIN,
    COVER_B,
    COVER_C,
    COVER_A,
    COVER_B,
    COVER_C,
  ],
  tagTotalCount: 6,
  tagGroups: [
    {
      id: "game",
      label: "游戏",
      colorHex: "#C4C8BA",
      tags: [{ label: "游戏画面风", origin: "dict" }],
    },
    {
      id: "design",
      label: "设计",
      colorHex: "#7FC3E8",
      tags: [{ label: "原创", origin: "dict" }],
    },
    {
      id: "art",
      label: "美术",
      colorHex: "#8ED6C5",
      tags: [{ label: "风景", origin: "dict" }],
    },
    {
      id: "uncategorized",
      label: "未分类",
      colorHex: "#C4C8BA",
      tags: [
        { label: "暮色中的村庄遗迹", origin: "ai" },
        { label: "水山的头目", origin: "ai" },
        { label: "木风之里", origin: "ai" },
      ],
    },
  ],
  commentTotalCount: 13,
  comments: [
    {
      id: "c1",
      author: "Nao",
      avatarInitial: "N",
      date: "2026-12-26",
      text: "美丽的风景。",
    },
    {
      id: "c2",
      author: "night",
      avatarInitial: "n",
      date: "2026-12-26",
      text: "无文字内容 · 查看评论",
    },
    {
      id: "c3",
      author: "文乃屋",
      avatarInitial: "文",
      date: "2026-12-26",
      text: "无文字内容 · 查看评论",
    },
  ],
  artistWorks: [
    { id: "w1", imageUri: COVER_A, fallbackColor: "#263648", pageCount: 8 },
    { id: "w2", imageUri: COVER_B, fallbackColor: "#334252", pageCount: 8 },
    { id: "w3", imageUri: COVER_C, fallbackColor: "#42372A", pageCount: 3 },
    { id: "w4", imageUri: COVER_MAIN, fallbackColor: "#293A32", pageCount: 8 },
    { id: "w5", imageUri: COVER_A, fallbackColor: "#1F2E44" },
  ],
  relatedTotalCount: 30,
  relatedWorks: [
    { id: "r1", imageUri: COVER_MAIN, fallbackColor: "#342724" },
    { id: "r2", imageUri: COVER_B, fallbackColor: "#44302C" },
    { id: "r3", imageUri: COVER_A, fallbackColor: "#273A4A", pageCount: 8 },
    { id: "r4", imageUri: COVER_C, fallbackColor: "#3A3E46" },
  ],
};

const LAYOUTS = ["desktop_center", "desktop_expanded", "mobile"] as const;

function DetailRealShowcase() {
  const layoutIdx = signal(0);
  const activePage = signal(2); // 第 3 页 (matches desktop/detail-center.png)
  const bookmarked = signal(false);
  const followed = signal(false);
  const kept = signal(false);
  const watchLater = signal(false);
  const translated = signal(true);
  const tagsGrouped = signal(true);

  return (
    <View class="flex-1 relative">
      <PtiloRealDetailWorkspace
        data={REAL_DATA}
        layout={() => LAYOUTS[layoutIdx() % LAYOUTS.length]}
        activePage={activePage}
        isBookmarked={bookmarked}
        isFollowed={followed}
        isKept={kept}
        isWatchLater={watchLater}
        isTranslated={translated}
        tagsGrouped={tagsGrouped}
        isDark={() => true}
        themeMode={() => "calm_m3e"}
        palette="ptilo_sage"
        onSelectPage={(i) => activePage.set(i)}
        onToggleBookmark={() => bookmarked.update((v) => !v)}
        onToggleFollow={() => followed.update((v) => !v)}
        onToggleKeep={() => kept.update((v) => !v)}
        onToggleWatchLater={() => watchLater.update((v) => !v)}
        onToggleTranslate={() => translated.update((v) => !v)}
        onToggleTagsGrouped={() => tagsGrouped.update((v) => !v)}
        onToggleExpand={() => layoutIdx.update((n) => (n === 1 ? 0 : 1))}
      />

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.01 }}>
        <Button onPress={() => layoutIdx.update((n) => n + 1)}>NEXT_LAYOUT</Button>
      </View>
    </View>
  );
}

mount(DetailRealShowcase);

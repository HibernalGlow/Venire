import { signal, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  serializeQuickReviewControlConfig,
  QUICK_REVIEW_STORAGE_KEYS,
} from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import { Tree__PtiloQuickReviewControlDialCustomizerState_build } from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial";
import { PtiloQuickReviewShellPage } from "../../../workbench/pages/PtiloQuickReviewShellPage";
import type { FreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackend";

import work1 from "./assets/work_1.png";
import work2 from "./assets/work_2.png";
import work3 from "./assets/work_3.png";
import work4 from "./assets/work_4.png";
import work5 from "./assets/work_5.png";
import work6 from "./assets/work_6.png";
import work7 from "./assets/work_7.png";
import work8 from "./assets/work_8.png";

const SAMPLE_ARTWORKS: readonly LivePtiloArtwork[] = [
  { id: "qr-1", illustId: 301, authorId: 11, title: "天南星与医生", artistName: "拉皮斯", artistRelation: "followed", bookmarkCount: 4500, cover: work1, previewUrl: work1, pageUrls: [work1], pagePreviewUrls: [work1], width: 900, height: 1280, totalViews: 19200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "原创" }] },
  { id: "qr-2", illustId: 302, authorId: 12, title: "你醒了吗，还是仍在梦中？", artistName: "灰色灰", artistRelation: "followed", bookmarkCount: 574, cover: work2, previewUrl: work2, pageUrls: [work2], pagePreviewUrls: [work2], width: 1000, height: 1240, totalViews: 6100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "幻想" }] },
  { id: "qr-3", illustId: 303, authorId: 13, title: "杀手", artistName: "忍者犬", artistRelation: "neutral", bookmarkCount: 54, cover: work3, previewUrl: work3, pageUrls: [work3, work3, work3], pagePreviewUrls: [work3], width: 850, height: 1380, totalViews: 1200, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 3, tags: [{ name: "立绘" }] },
  { id: "qr-4", illustId: 304, authorId: 14, title: "啊，是《罪恶装备》和…", artistName: "艾莉", artistRelation: "followed", bookmarkCount: 1900, cover: work4, previewUrl: work4, pageUrls: [work4, work4], pagePreviewUrls: [work4], width: 920, height: 1360, totalViews: 8400, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: true, authorFollowed: true, pageCount: 9, tags: [{ name: "同人" }] },
  { id: "qr-5", illustId: 305, authorId: 15, title: "星光舞台", artistName: "wheng", artistRelation: "neutral", bookmarkCount: 60, cover: work5, previewUrl: work5, pageUrls: [work5], pagePreviewUrls: [work5], width: 900, height: 1200, totalViews: 900, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "角色" }] },
  { id: "qr-6", illustId: 306, authorId: 16, title: "#899 酒神女 醺儿", artistName: "白色专辑", artistRelation: "followed", bookmarkCount: 234, cover: work6, previewUrl: work6, pageUrls: [work6, work6], pagePreviewUrls: [work6], width: 960, height: 1280, totalViews: 2300, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 4, tags: [{ name: "AI" }] },
  { id: "qr-7", illustId: 307, authorId: 17, title: "夜幕下的回廊", artistName: "青空", artistRelation: "neutral", bookmarkCount: 412, cover: work7, previewUrl: work7, pageUrls: [work7], pagePreviewUrls: [work7], width: 1000, height: 1120, totalViews: 3100, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: false, pageCount: 1, tags: [{ name: "风景" }] },
  { id: "qr-8", illustId: 308, authorId: 18, title: "清晨窗边", artistName: "白川", artistRelation: "followed", bookmarkCount: 820, cover: work8, previewUrl: work8, pageUrls: [work8], pagePreviewUrls: [work8], width: 960, height: 1200, totalViews: 4700, createDate: "2026-12-27", sourceLabel: "Pixiv", isBookmarked: false, authorFollowed: true, pageCount: 1, tags: [{ name: "日常" }] },
];

function createMemoryStore(
  appearance: () => "dark" | "light",
  initialPresentation: "masonry" | "grid" | "social" | "stack" = "masonry",
): FreyaSharedStore {
  const kv: Record<string, string | boolean | number> = {
    [QUICK_REVIEW_STORAGE_KEYS.controlConfig]: JSON.stringify(
      serializeQuickReviewControlConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, { includeLegacySlots: true }),
    ),
    [QUICK_REVIEW_STORAGE_KEYS.presentation]: initialPresentation,
    [QUICK_REVIEW_STORAGE_KEYS.autoAdvance]: true,
    [QUICK_REVIEW_STORAGE_KEYS.autoEnterReview]: true,
    "cards.feedLayoutMode": "masonry",
    "cards.cardMinWidthDp": 210,
    "cards.cardGridSpacingDp": 10,
    "cards.cardCornerRadiusDp": 16,
    "cards.densityOffset": 0,
    "cards.cardAspectMode": "MASONRY",
    "cards.cardInfoStyle": "overlay",
    "cards.masonryMultiImageCarousel": true,
    "cards.cardDragFollow": true,
    "cards.cardShowTags": true,
    "cards.cardTagDisplayMode": "ALL",
  };
  return {
    isDark: () => appearance() === "dark",
    stringValue: (k: string, fb: string) => (typeof kv[k] === "string" ? (kv[k] as string) : fb),
    boolValue: (k: string, fb: boolean) => (typeof kv[k] === "boolean" ? (kv[k] as boolean) : fb),
    numberValue: (k: string, fb: number) => (typeof kv[k] === "number" ? (kv[k] as number) : fb),
    cardDensityConfig: () => ({
      cornerRadiusDp: 16,
      cardShowAiBadge: true,
      cardShowTags: true,
      gridSpacingDp: 10,
      minWidthDp: 210,
    }),
    setSettingValue: async (k: string, v: string | boolean | number) => {
      kv[k] = v;
    },
  } as unknown as FreyaSharedStore;
}

export interface HarnessProps {
  readonly isCompact?: boolean;
  readonly initialPresentation?: "masonry" | "grid" | "social" | "stack";
  readonly showDialCustomizerOnly?: boolean;
}

export function QuickReviewHarness(props: HarnessProps): JSX.Element {
  const appearance = signal<"dark" | "light">("dark");
  const bookmarked = signal<readonly string[]>(["qr-4"]);
  const kept = signal<readonly string[]>(["qr-1"]);
  const dialConfig = signal(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG);
  const store = createMemoryStore(appearance, props.initialPresentation ?? "masonry");

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={appearance()}
    >
      <View style={{ flex: 1, width: "100%", height: "100%", position: "relative" }}>
        {props.showDialCustomizerOnly ? (
          <View style={{ flex: 1, padding: 16 }}>
            <Tree__PtiloQuickReviewControlDialCustomizerState_build
              config={dialConfig()}
              onChanged={(next) => dialConfig.set(next)}
              onReset={() => dialConfig.set(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG)}
            />
          </View>
        ) : (
          <PtiloQuickReviewShellPage
            store={store}
            isCompact={Boolean(props.isCompact)}
            isDark={() => appearance() === "dark"}
            artworks={SAMPLE_ARTWORKS}
            bookmarkedIds={bookmarked()}
            keptIds={kept()}
            bubbleCount={1}
            onOpenDetail={() => {}}
            onToggleBookmark={(id) =>
              bookmarked.update((list) =>
                list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
              )
            }
            onToggleKeep={(art) =>
              kept.update((list) =>
                list.includes(art.id) ? list.filter((x) => x !== art.id) : [...list, art.id],
              )
            }
            onOpenBubbles={() => {}}
          />
        )}
        <View style={{ position: "absolute", top: 6, right: 6, zIndex: 100, opacity: 0.01 }}>
          <Button
            testID="toggle-theme"
            label="切换主题"
            accessibilityLabel="切换主题"
            onPress={() => appearance.set(appearance() === "dark" ? "light" : "dark")}
          />
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default function QuickReviewDesktopApp(): JSX.Element {
  return <QuickReviewHarness isCompact={false} />;
}

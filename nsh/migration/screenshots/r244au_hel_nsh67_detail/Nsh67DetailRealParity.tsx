import { effect, mount, signal, Text, View } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../../packages/venire-ui/src/components/detail";
import type { PtiloDetailSidebarMode } from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import {
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { DesktopDetailSidebarHost } from "../../../workbench/src/DesktopDetailSidebarHost";
import type { LivePtiloArtwork } from "../../../workbench/src/ptiloBackendCodec";
import { setShimAppearance, setShimPreset } from "./nsh-m3.shim";
import { StateFacade } from "./venire-state-nshm.mock";

const SAMPLE_ARTWORK: LivePtiloArtwork = {
  id: "illust:12894021",
  illustId: 12894021,
  authorId: 409218,
  title: "晨雾松林与青苔庭院",
  artistName: "明澈",
  artistRelation: "followed",
  bookmarkCount: 14820,
  cover: "",
  previewUrl: "",
  pageUrls: [],
  pagePreviewUrls: [],
  pageCount: 4,
  isAnimatedGif: false,
  isR18: false,
  isAi: false,
  hasSeries: true,
  seriesId: 30219,
  seriesTitle: "四季光影札记",
  tags: [
    { name: "風景" },
    { name: "森" },
    { name: "朝光" },
    { name: "庭園" },
    { name: "オリジナル" },
  ],
  width: 1200,
  height: 1600,
  totalViews: 96420,
  createDate: "2026-12-18T08:30:00+08:00",
  sourceLabel: "Pixiv",
  isBookmarked: true,
  authorFollowed: true,
};

const SAMPLE_DETAIL: PtiloArtworkDetailData = {
  id: SAMPLE_ARTWORK.id,
  title: SAMPLE_ARTWORK.title,
  artistName: SAMPLE_ARTWORK.artistName,
  artistHandle: "ID 409218",
  artistInitial: "明",
  pixivUserId: "409218",
  seriesTitle: "四季光影札记",
  seriesId: 30219,
  pageCount: 4,
  likes: 8340,
  bookmarks: 14820,
  views: 96420,
  resolution: "1200×1600",
  publishDate: "2026-12-18",
  sourceLabel: "Pixiv",
  description: "清晨山间的薄雾散开，松影落在青苔石阶上。",
  tags: [
    { label: "風景", translatedLabel: "风景", category: "style", tone: "favorite" },
    { label: "森", translatedLabel: "森林", category: "attribute", tone: "normal" },
    { label: "朝光", translatedLabel: "晨光", category: "attribute", tone: "accent" },
    { label: "庭園", translatedLabel: "庭院", category: "work", tone: "normal" },
    { label: "オリジナル", translatedLabel: "原创", category: "work", tone: "normal" },
  ],
  comments: [
    {
      id: "c-1",
      author: "山茶",
      timestamp: "2小时前",
      text: "雾气的层次感很通透，动态配色很舒服。",
    },
    {
      id: "c-2",
      author: "青岚",
      timestamp: "昨天",
      text: "光束穿过松针的细节处理得特别细腻。",
    },
  ],
  relatedWorks: [
    { id: "r-1", title: "午后竹影", artistName: "明澈", pageCount: 2 },
    { id: "r-2", title: "雨歇石桥", artistName: "青岚", pageCount: 1 },
  ],
};

interface HarnessState {
  readonly label: string;
  readonly layout: "desktop_dockedRight" | "desktop_center" | "mobile";
  readonly preset: VenirePalettePreset;
  readonly isDark: boolean;
  readonly customSeedColor: string | null;
}

const STATES: readonly HarnessState[] = [
  {
    label: "desktop_dockedRight_dark",
    layout: "desktop_dockedRight",
    preset: "ptiloSage",
    isDark: true,
    customSeedColor: null,
  },
  {
    label: "desktop_center_dark",
    layout: "desktop_center",
    preset: "ptiloSage",
    isDark: true,
    customSeedColor: null,
  },
  {
    label: "desktop_dockedRight_light",
    layout: "desktop_dockedRight",
    preset: "ptiloSage",
    isDark: false,
    customSeedColor: null,
  },
  {
    label: "desktop_energy_dark",
    layout: "desktop_dockedRight",
    preset: "energy",
    isDark: true,
    customSeedColor: null,
  },
  {
    label: "desktop_custom_seed_dark",
    layout: "desktop_dockedRight",
    preset: "system",
    isDark: true,
    customSeedColor: "#3E5BA9",
  },
  {
    label: "mobile_dark",
    layout: "mobile",
    preset: "ptiloSage",
    isDark: true,
    customSeedColor: null,
  },
  {
    label: "mobile_light",
    layout: "mobile",
    preset: "ptiloSage",
    isDark: false,
    customSeedColor: null,
  },
];

export function Nsh67DetailRealParity() {
  const stateIdx = signal(0);
  const current = () => STATES[stateIdx()] ?? STATES[0];

  effect(() => {
    setShimAppearance(current().isDark);
    setShimPreset(current().preset);
  });

  const activePage = signal(0);
  const bookmarkedIds = signal<readonly string[]>([SAMPLE_ARTWORK.id]);
  const followedArtists = signal<readonly string[]>([SAMPLE_ARTWORK.artistName]);
  const keptIds = signal<readonly string[]>([]);
  const selectedTags = signal<readonly string[]>(["風景"]);
  const isTranslated = signal(true);
  const expanded = signal(true);
  const sidebarMode = (): PtiloDetailSidebarMode =>
    current().layout === "desktop_center" ? "floatingCenter" : "dockedRight";

  const nextState = () => stateIdx.update((i) => (i + 1) % STATES.length);

  return (
    <VenireExpressiveThemeProvider
      preset={current().preset}
      customSeedColor={current().customSeedColor}
      appearanceOverride={current().isDark ? "dark" : "light"}
    >
      <View
        class="w-full h-full relative"
        style={{ flex: 1, overflow: "hidden" }}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            opacity: 0.001,
            zIndex: 99,
          }}
        >
          <View
            testID="r225-next-state"
            accessibilityLabel="r225-next-state"
            onPress={nextState}
          >
            <Text>{`state:${current().label}`}</Text>
          </View>
        </View>

        {current().layout === "mobile" ? (
          <PtiloImageDetailPage
            gestureBridge={StateFacade as any}
            artwork={SAMPLE_DETAIL}
            activePage={activePage}
            isBookmarked={() => bookmarkedIds().includes(SAMPLE_ARTWORK.id)}
            isFollowed={() => followedArtists().includes(SAMPLE_ARTWORK.artistName)}
            isKept={() => keptIds().includes(SAMPLE_ARTWORK.id)}
            isTranslated={isTranslated}
            selectedTags={selectedTags}
            isDark={() => current().isDark}
            preset={current().preset}
            customSeedColor={current().customSeedColor}
            wideLayout={false}
            showMobileControlDial={false}
            viewportWidth={292}
            onSelectPage={(p) => activePage.set(p)}
            onToggleBookmark={() =>
              bookmarkedIds.update((l) =>
                l.includes(SAMPLE_ARTWORK.id)
                  ? l.filter((x) => x !== SAMPLE_ARTWORK.id)
                  : [...l, SAMPLE_ARTWORK.id],
              )
            }
            onToggleFollow={() =>
              followedArtists.update((l) =>
                l.includes(SAMPLE_ARTWORK.artistName)
                  ? l.filter((x) => x !== SAMPLE_ARTWORK.artistName)
                  : [...l, SAMPLE_ARTWORK.artistName],
              )
            }
            onToggleKeep={() =>
              keptIds.update((l) =>
                l.includes(SAMPLE_ARTWORK.id)
                  ? l.filter((x) => x !== SAMPLE_ARTWORK.id)
                  : [...l, SAMPLE_ARTWORK.id],
              )
            }
            onToggleTranslate={() => isTranslated.update((v) => !v)}
            onToggleTag={(t) =>
              selectedTags.update((l) =>
                l.includes(t) ? l.filter((x) => x !== t) : [...l, t],
              )
            }
            onClose={() => {}}
          />
        ) : (
          <DesktopDetailSidebarHost
            artwork={() => SAMPLE_ARTWORK}
            detailData={() => SAMPLE_DETAIL}
            activePage={activePage}
            bookmarkedIds={bookmarkedIds}
            followedArtists={followedArtists}
            keptIds={keptIds}
            selectedTags={selectedTags}
            isDark={() => current().isDark}
            viewportWidth={() => 960}
            viewportHeight={() => 604}
            sidebarWidth={() => 340}
            showLegacyDockedHeader={true}
            mode={sidebarMode}
            expanded={expanded}
            onChangeMode={() => {}}
            onToggleExpanded={() => expanded.update((v) => !v)}
            onSelectPage={(page) => activePage.set(page)}
            onToggleBookmark={(id) =>
              bookmarkedIds.update((list) =>
                list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
              )
            }
            onToggleFollow={(art) =>
              followedArtists.update((list) =>
                list.includes(art.artistName)
                  ? list.filter((x) => x !== art.artistName)
                  : [...list, art.artistName],
              )
            }
            onToggleKeep={(art) =>
              keptIds.update((list) =>
                list.includes(art.id) ? list.filter((x) => x !== art.id) : [...list, art.id],
              )
            }
            onToggleTag={(tag) =>
              selectedTags.update((list) =>
                list.includes(tag) ? list.filter((x) => x !== tag) : [...list, tag],
              )
            }
            onClose={() => {}}
          />
        )}
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(Nsh67DetailRealParity);

import { Text, View } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
import {
  PtiloSidebarModeSwitcher,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import type { LivePtiloArtwork } from "./ptiloBackend";

export interface PtiloDetailViewHostProps {
  artwork: () => LivePtiloArtwork | null;
  detailData: () => PtiloArtworkDetailData | null;
  activePage: () => number;
  bookmarkedIds: () => readonly string[];
  followedArtists: () => readonly string[];
  keptIds: () => readonly string[];
  selectedTags: () => readonly string[];
  isDark: () => boolean;
  wideLayout: boolean;
  onSelectPage: (page: number) => void;
  onToggleBookmark: (id: string) => void;
  onToggleFollow: (art: LivePtiloArtwork) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onToggleTag: (tag: string) => void;
  onClose: () => void;
}

export function PtiloDetailViewHost(props: PtiloDetailViewHostProps) {
  const data = props.detailData();
  const art = props.artwork();
  if (!data || !art) return null;

  return (
    <PtiloImageDetailPage
      artwork={data}
      activePage={props.activePage}
      isBookmarked={() => props.bookmarkedIds().includes(art.id)}
      isFollowed={() => props.followedArtists().includes(art.artistName)}
      isKept={() => props.keptIds().includes(art.id)}
      selectedTags={props.selectedTags}
      isDark={props.isDark}
      wideLayout={props.wideLayout}
      onSelectPage={props.onSelectPage}
      onToggleBookmark={() => props.onToggleBookmark(art.id)}
      onToggleFollow={() => props.onToggleFollow(art)}
      onToggleKeep={() => props.onToggleKeep(art)}
      onToggleTag={props.onToggleTag}
      onBackPress={() => {
        props.onClose();
        return true;
      }}
      onClose={props.onClose}
    />
  );
}

export interface DesktopDetailSidebarHostProps extends Omit<PtiloDetailViewHostProps, "wideLayout"> {
  viewportWidth: () => number;
  mode: () => PtiloDetailSidebarMode;
  expanded: () => boolean;
  onChangeMode: (mode: PtiloDetailSidebarMode) => void;
  onToggleExpanded: () => void;
}

export function DesktopDetailSidebarHost(props: DesktopDetailSidebarHostProps) {
  if (!props.detailData() || !props.artwork()) return null;

  const mode = props.mode();
  const expanded = props.expanded();
  const dark = props.isDark();
  const vpWidth = props.viewportWidth();
  const isFloating = mode === "floatingCenter" || mode === "fullFloating";
  const bg = dark ? "#000000" : "#FFFFFF";
  const panelBg = dark ? "#0D0E10" : "#F7F8FA";
  const surfaceHigh = dark ? "#1E2024" : "#E7E9EE";
  const textPrimary = dark ? "#F2F3F5" : "#181A1F";

  const panelWidth =
    mode === "fullFloating"
      ? Math.min(1080, Math.max(560, vpWidth - 96))
      : mode === "floatingCenter"
        ? Math.min(820, Math.max(460, Math.round(vpWidth * 0.68)))
        : expanded
          ? Math.min(540, Math.max(380, Math.round(vpWidth * 0.42)))
          : 320;

  const panelContent = (
    <View
      class="flex-col overflow-hidden"
      style={{
        width: panelWidth,
        height: isFloating ? Math.max(460, Math.round(vpWidth * 0.56)) : "100%",
        maxHeight: isFloating ? "90%" : "100%",
        backgroundColor: bg,
        borderRadius: isFloating ? 20 : 0,
        borderLeftWidth: mode === "dockedRight" ? 1 : 0,
        borderRightWidth: mode === "dockedLeft" ? 1 : 0,
        borderWidth: isFloating ? 1 : undefined,
        borderColor: dark ? "#2A2E35" : "#D6DAE2",
      }}
    >
      <View
        class="flex-row items-center justify-between px-[10px] py-[6px] shrink-0"
        style={{
          backgroundColor: panelBg,
          borderBottomWidth: 1,
          borderBottomColor: dark ? "#22252B" : "#E1E4EC",
        }}
      >
        <PtiloSidebarModeSwitcher
          mode={mode}
          expanded={expanded}
          compact={true}
          onChangeMode={props.onChangeMode}
          onToggleExpanded={props.onToggleExpanded}
        />
        <View
          role="button"
          accessibilityLabel="关闭详情侧栏"
          onPress={props.onClose}
          class="px-[10px] py-[4px] rounded-full"
          style={{ backgroundColor: surfaceHigh }}
        >
          <Text class="text-[12px] font-semibold" style={{ color: textPrimary }}>
            关闭
          </Text>
        </View>
      </View>
      <View class="flex-1 overflow-hidden">
        <PtiloDetailViewHost
          artwork={props.artwork}
          detailData={props.detailData}
          activePage={props.activePage}
          bookmarkedIds={props.bookmarkedIds}
          followedArtists={props.followedArtists}
          keptIds={props.keptIds}
          selectedTags={props.selectedTags}
          isDark={props.isDark}
          wideLayout={mode === "fullFloating"}
          onSelectPage={props.onSelectPage}
          onToggleBookmark={props.onToggleBookmark}
          onToggleFollow={props.onToggleFollow}
          onToggleKeep={props.onToggleKeep}
          onToggleTag={props.onToggleTag}
          onClose={props.onClose}
        />
      </View>
    </View>
  );

  if (isFloating) {
    return (
      <View
        class="absolute inset-0 items-center justify-center"
        style={{ backgroundColor: "rgba(0,0,0,0.42)", zIndex: 45 }}
      >
        {panelContent}
      </View>
    );
  }
  return panelContent;
}

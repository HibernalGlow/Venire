import { Text, View } from "nsh";
import {
  PtiloImageDetailPage,
  type PtiloArtworkDetailData,
} from "../../packages/venire-ui/src/components/detail";
import {
  PtiloSidebarModeSwitcher,
  type PtiloDetailSidebarMode,
} from "../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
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
  wideLayout: () => boolean;
  onSelectPage: (page: number) => void;
  onToggleBookmark: (id: string) => void;
  onToggleFollow: (art: LivePtiloArtwork) => void;
  onToggleKeep: (art: LivePtiloArtwork) => void;
  onToggleTag: (tag: string) => void;
  onClose: () => void;
}

export function PtiloDetailViewHost(props: PtiloDetailViewHostProps) {
  return (
    <View class="flex-1 overflow-hidden">
      {(() => {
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
            wideLayout={props.wideLayout()}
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
      })()}
    </View>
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
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isFloating = () => {
    const m = props.mode();
    return m === "floatingCenter" || m === "fullFloating";
  };

  const panelWidth = () => {
    const m = props.mode();
    const vpWidth = props.viewportWidth();
    if (m === "fullFloating") return Math.min(1080, Math.max(560, vpWidth - 96));
    if (m === "floatingCenter") return Math.min(820, Math.max(460, Math.round(vpWidth * 0.68)));
    return props.expanded() ? Math.min(540, Math.max(380, Math.round(vpWidth * 0.42))) : 320;
  };

  const renderPanelContent = () => (
    <View
      class="flex-col overflow-hidden"
      style={{
        width: panelWidth(),
        height: isFloating() ? Math.max(460, Math.round(props.viewportWidth() * 0.56)) : "100%",
        maxHeight: isFloating() ? "90%" : "100%",
        backgroundColor: c().surface,
        borderRadius: isFloating() ? 20 : 0,
        borderLeftWidth: props.mode() === "dockedRight" ? 1 : 0,
        borderRightWidth: props.mode() === "dockedLeft" ? 1 : 0,
        borderWidth: isFloating() ? 1 : undefined,
        borderColor: c().outlineVariant,
      }}
    >
      <View
        class="flex-row items-center justify-between px-[10px] py-[6px] shrink-0"
        style={{
          backgroundColor: c().surfaceContainerLow,
          borderBottomWidth: 1,
          borderBottomColor: c().outlineVariant,
        }}
      >
        <PtiloSidebarModeSwitcher
          mode={props.mode()}
          expanded={props.expanded()}
          compact={true}
          onChangeMode={props.onChangeMode}
          onToggleExpanded={props.onToggleExpanded}
        />
        <View
          role="button"
          accessibilityLabel="关闭详情侧栏"
          onPress={props.onClose}
          class="px-[10px] py-[4px] rounded-full"
          style={{ backgroundColor: c().surfaceContainerHigh }}
        >
          <Text
            class="text-[12px] font-semibold"
            style={{ color: c().onSurface }}
          >
            关闭
          </Text>
        </View>
      </View>
      <PtiloDetailViewHost
        artwork={props.artwork}
        detailData={props.detailData}
        activePage={props.activePage}
        bookmarkedIds={props.bookmarkedIds}
        followedArtists={props.followedArtists}
        keptIds={props.keptIds}
        selectedTags={props.selectedTags}
        isDark={props.isDark}
        wideLayout={() => props.mode() === "fullFloating"}
        onSelectPage={props.onSelectPage}
        onToggleBookmark={props.onToggleBookmark}
        onToggleFollow={props.onToggleFollow}
        onToggleKeep={props.onToggleKeep}
        onToggleTag={props.onToggleTag}
        onClose={props.onClose}
      />
    </View>
  );

  return (
    <>
      {!props.detailData() || !props.artwork() ? null : isFloating() ? (
        <View
          class="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: "rgba(0,0,0,0.42)", zIndex: 45 }}
        >
          {renderPanelContent()}
        </View>
      ) : (
        renderPanelContent()
      )}
    </>
  );
}

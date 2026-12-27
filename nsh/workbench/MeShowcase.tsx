/**
 * Full `PtiloMePage` composition in NSH (`vendor/ptilo/flutter/lib/features/me/ptilo_me_page.dart`),
 * populated with all 9 workbench widgets + `settings:frequent` slot and ordered/styled
 * by the user's real local `~/.Freya/projects/ptilo/database/ptilo_rust.db` `mePlacements`.
 */

import { Canvas, mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  FREYA_ME_PLACEMENTS,
  MeAppearanceWidget,
  MeCardStyleWidget,
  MeDockNavWidget,
  MeDownloadsWidget,
  MeFollowingArtistsWidget,
  MeFrequentSettingsWidget,
  MeLibraryWidget,
  MeQuickReviewWidget,
  MeStatisticsWidget,
  MeSystemQuickWidget,
  PtiloMeAccountHeader,
  type MeWidgetPlacement,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../packages/venire-ui/src/components/me";
import {
  drawMeOrganicBlob,
  getMeScheme,
  meHexAlpha,
} from "../packages/venire-ui/src/components/me/me_tokens";

const PIXIV_PROFILE: PtiloMeAccountProfile = {
  displayName: "白面鸮工房",
  handle: "ptilopsis_lab",
  userId: "48102934",
  authenticated: true,
  avatarInitial: "白",
};

const ACTIVE_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "晨雾中的白面鸮与玻璃花房 (3P)",
    status: "downloading",
    progress: 0.64,
    downloadedBytes: Math.round(6.4 * (1 << 20)),
    totalBytes: 10 * (1 << 20),
    updatedAt: 300,
  },
];

function placementById(id: string): MeWidgetPlacement {
  return (
    FREYA_ME_PLACEMENTS.find((p) => p.id === id) ?? {
      id,
      cols: 1,
      rows: 1,
      customHeightDp: 156,
      surfaceStyle: "card",
      chromeMode: "ambient",
      shapeToken: "cookie4Sided",
      visible: true,
    }
  );
}

interface QuickTileProps {
  readonly label: string;
  readonly kind: "history" | "similarity" | "settings";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly usePrimaryContainer?: boolean;
}

function MeQuickActionTile(props: QuickTileProps) {
  const s = () => getMeScheme(props.isDark());
  const badgeBg = () =>
    props.usePrimaryContainer ? s().primaryContainer : s().secondaryContainer;
  const badgeFg = () =>
    props.usePrimaryContainer ? s().onPrimaryContainer : s().onSecondaryContainer;

  return (
    <View
      class="flex-1 flex-row items-center gap-[10px]"
      style={{
        backgroundColor: s().surfaceContainerLow,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.45),
        paddingHorizontal: props.isPhone() ? 12 : 16,
        paddingVertical: props.isPhone() ? 10 : 12,
      }}
    >
      <View class="w-[34px] h-[34px] items-center justify-center relative">
        <Canvas
          class="absolute left-0 top-0 w-[34px] h-[34px]"
          draw={(cx, sz) => {
            drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 16.5, 4, 0.16, Math.PI / 4);
            cx.fillStyle = badgeBg();
            cx.fill();
          }}
        />
        <Canvas
          class="w-[16px] h-[16px]"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            cx.strokeStyle = badgeFg();
            cx.lineWidth = 1.7;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            if (props.kind === "history") {
              cx.beginPath();
              cx.arc(c, c, 5.8, -Math.PI * 0.4, Math.PI * 1.45);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 3);
              cx.lineTo(c, c);
              cx.lineTo(c + 2.4, c + 1.4);
              cx.stroke();
            } else if (props.kind === "settings") {
              cx.beginPath();
              cx.arc(c, c, 3.2, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.arc(c, c, 6, 0, Math.PI * 2);
              cx.setLineDash([2, 2.2]);
              cx.stroke();
              cx.setLineDash([]);
            } else {
              cx.beginPath();
              cx.moveTo(c - 5.5, c - 3);
              cx.lineTo(c + 2, c - 3);
              cx.moveTo(c - 2, c + 3);
              cx.lineTo(c + 5.5, c + 3);
              cx.moveTo(c, c - 5.5);
              cx.lineTo(c, c + 5.5);
              cx.stroke();
            }
          }}
        />
      </View>
      <Text
        class="flex-1 text-[13px] leading-[18px] font-bold truncate"
        style={{ color: s().onSurface }}
      >
        {props.label}
      </Text>
      <Text class="text-[16px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
        ›
      </Text>
    </View>
  );
}

interface DirectEntryProps {
  readonly label: string;
  readonly count: number;
  readonly tone: "primary" | "secondary" | "tertiary" | "muted";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
}

function MeDirectEntryTile(props: DirectEntryProps) {
  const s = () => getMeScheme(props.isDark());
  const boxBg = () => {
    switch (props.tone) {
      case "primary":
        return s().primaryContainer;
      case "secondary":
        return s().secondaryContainer;
      case "tertiary":
        return props.isDark() ? "#202430" : "#EAEFF9";
      default:
        return s().surfaceContainerHighest;
    }
  };
  const boxFg = () => {
    switch (props.tone) {
      case "primary":
        return s().onPrimaryContainer;
      case "secondary":
        return s().onSecondaryContainer;
      case "tertiary":
        return s().tertiary;
      default:
        return s().onSurfaceVariant;
    }
  };
  const size = () => (props.isPhone() ? 30 : 32);

  return (
    <View
      class="flex-1 flex-row items-center gap-[8px]"
      style={{
        backgroundColor: s().surfaceContainerHigh,
        borderRadius: 18,
        paddingHorizontal: props.isPhone() ? 10 : 12,
        paddingVertical: props.isPhone() ? 8 : 10,
      }}
    >
      <View
        class="items-center justify-center"
        style={{
          width: size(),
          height: size(),
          borderRadius: 11,
          backgroundColor: boxBg(),
        }}
      >
        <Canvas
          class="w-[16px] h-[16px]"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            cx.strokeStyle = boxFg();
            cx.fillStyle = boxFg();
            cx.lineWidth = 1.6;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            if (props.tone === "primary") {
              cx.beginPath();
              cx.moveTo(c - 4.5, c - 5.5);
              cx.lineTo(c + 4.5, c - 5.5);
              cx.lineTo(c + 4.5, c + 5.5);
              cx.lineTo(c, c + 2.5);
              cx.lineTo(c - 4.5, c + 5.5);
              cx.closePath();
              cx.fill();
            } else if (props.tone === "secondary") {
              cx.beginPath();
              cx.roundRect(c - 5.2, c - 4.5, 10.4, 9, 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c - 2, c - 1);
              cx.lineTo(c + 2, c - 1);
              cx.stroke();
            } else if (props.tone === "tertiary") {
              cx.beginPath();
              cx.arc(c, c, 5.5, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 3);
              cx.lineTo(c, c + 0.3);
              cx.lineTo(c + 2.4, c + 1.5);
              cx.stroke();
            } else {
              cx.beginPath();
              cx.arc(c, c, 5.5, -Math.PI * 0.35, Math.PI * 1.4);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 2.6);
              cx.lineTo(c, c + 0.2);
              cx.lineTo(c - 2.1, c + 1.4);
              cx.stroke();
            }
          }}
        />
      </View>
      <View class="flex-1 flex-col">
        <Text class="text-[13px] leading-[16px] font-bold truncate" style={{ color: s().onSurface }}>
          {props.label}
        </Text>
        <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: s().onSurfaceVariant }}>
          {String(props.count)}
        </Text>
      </View>
    </View>
  );
}

interface ShowcaseState {
  readonly isDark: boolean;
  readonly isPhone: boolean;
}

const STATES: readonly ShowcaseState[] = [
  { isDark: true, isPhone: false },
  { isDark: false, isPhone: false },
  { isDark: true, isPhone: true },
  { isDark: false, isPhone: true },
];

function MeShowcase() {
  const idx = signal(0);
  const showAll = signal(false);
  const cur = () => STATES[idx() % STATES.length];
  const s = () => getMeScheme(cur().isDark);

  const pLibrary = placementById("me_library");
  const pStats = placementById("me_statistics");
  const pArtists = placementById("me_following_artists");
  const pAppearance = placementById("me_appearance");
  const pDownloads = placementById("me_downloads");
  const pFrequent = placementById("settings:frequent");
  const pDock = placementById("me_dock_nav");
  const pCardStyle = placementById("me_card_style");
  const pSystem = placementById("me_system_quick");
  const pQuickReview = placementById("me_quick_review");

  return (
    <View class="flex-1 relative" style={{ backgroundColor: s().surface }}>
      <View class="flex-1 flex-col">
        <View
          class="flex-col"
          style={{
            paddingHorizontal: cur().isPhone ? 14 : 24,
            paddingTop: cur().isPhone ? 10 : 14,
            paddingBottom: 24,
            gap: cur().isPhone ? 10 : 12,
          }}
        >
          {/* Page Title Row */}
          <View class="flex-row items-center justify-between">
            <View class="flex-row items-center gap-[8px]">
              <View
                class="w-[24px] h-[24px] rounded-[8px] items-center justify-center"
                style={{ backgroundColor: s().primaryContainer }}
              >
                <Canvas
                  class="w-[14px] h-[14px]"
                  draw={(cx, sz) => {
                    const c = sz.width / 2;
                    cx.fillStyle = s().onPrimaryContainer;
                    cx.beginPath();
                    cx.arc(c, c - 2.6, 2.6, 0, Math.PI * 2);
                    cx.fill();
                    cx.beginPath();
                    cx.arc(c, c + 5.8, 4.6, Math.PI * 1.15, Math.PI * 1.85);
                    cx.fill();
                  }}
                />
              </View>
              <Text class="text-[20px] leading-[26px] font-extrabold" style={{ color: s().onSurface }}>
                我的
              </Text>
            </View>
          </View>

          {/* Hero Row: Desktop 3:1 split / Mobile stacked */}
          {cur().isPhone ? (
            <View class="flex-col gap-[8px]">
              <PtiloMeAccountHeader
                profile={PIXIV_PROFILE}
                isPhone={() => true}
                isDark={() => cur().isDark}
                onOpenAuth={() => {}}
                onOpenProfile={() => {}}
                onOpenSettings={() => {}}
              />
              <View class="flex-row gap-[8px]">
                <MeQuickActionTile label="推荐历史" kind="history" isPhone={() => true} isDark={() => cur().isDark} />
                <MeQuickActionTile
                  label="设置"
                  kind="settings"
                  usePrimaryContainer
                  isPhone={() => true}
                  isDark={() => cur().isDark}
                />
              </View>
              <MeQuickActionTile label="收藏相似度" kind="similarity" isPhone={() => true} isDark={() => cur().isDark} />
            </View>
          ) : (
            <View class="flex-row items-stretch gap-[12px]">
              <View style={{ flex: 3 }}>
                <PtiloMeAccountHeader
                  profile={PIXIV_PROFILE}
                  isPhone={() => false}
                  isDark={() => cur().isDark}
                  onOpenAuth={() => {}}
                  onOpenProfile={() => {}}
                  onOpenSettings={() => {}}
                />
              </View>
              <View class="flex-col gap-[8px]" style={{ flex: 1 }}>
                <MeQuickActionTile label="推荐历史" kind="history" isPhone={() => false} isDark={() => cur().isDark} />
                <MeQuickActionTile label="收藏相似度" kind="similarity" isPhone={() => false} isDark={() => cur().isDark} />
              </View>
            </View>
          )}

          {/* _MeDirectEntriesStrip */}
          {cur().isPhone ? (
            <View class="flex-col gap-[8px]">
              <View class="flex-row gap-[8px]">
                <MeDirectEntryTile label="收藏" count={128} tone="primary" isPhone={() => true} isDark={() => cur().isDark} />
                <MeDirectEntryTile label="留存" count={42} tone="secondary" isPhone={() => true} isDark={() => cur().isDark} />
              </View>
              <View class="flex-row gap-[8px]">
                <MeDirectEntryTile label="收件" count={9} tone="tertiary" isPhone={() => true} isDark={() => cur().isDark} />
                <MeDirectEntryTile label="历史" count={314} tone="muted" isPhone={() => true} isDark={() => cur().isDark} />
              </View>
            </View>
          ) : (
            <View class="flex-row gap-[10px]">
              <MeDirectEntryTile label="收藏" count={128} tone="primary" isPhone={() => false} isDark={() => cur().isDark} />
              <MeDirectEntryTile label="留存" count={42} tone="secondary" isPhone={() => false} isDark={() => cur().isDark} />
              <MeDirectEntryTile label="收件" count={9} tone="tertiary" isPhone={() => false} isDark={() => cur().isDark} />
              <MeDirectEntryTile label="历史" count={314} tone="muted" isPhone={() => false} isDark={() => cur().isDark} />
            </View>
          )}

          {/* VenireWidgetBoardHeader */}
          <View class="flex-row items-center justify-between pt-[2px]">
            <Text class="text-[16px] leading-[22px] font-bold" style={{ color: s().onSurface }}>
              我的工作台
            </Text>
            <View class="flex-row items-center gap-[8px]">
              <View
                role="button"
                onPress={() => showAll.update((v) => !v)}
                class="px-[10px] py-[5px] rounded-full"
                style={{ backgroundColor: s().surfaceContainerHigh }}
              >
                <Text class="text-[11px] leading-[13px] font-semibold" style={{ color: s().onSurfaceVariant }}>
                  {showAll() ? "全部 9 枚" : "本机默认"}
                </Text>
              </View>
              <View class="px-[12px] py-[5px] rounded-full" style={{ backgroundColor: s().secondaryContainer }}>
                <Text class="text-[11px] leading-[13px] font-semibold" style={{ color: s().onSecondaryContainer }}>
                  编辑布局
                </Text>
              </View>
            </View>
          </View>

          {/* Real ~/.Freya packed 4-col Desktop / 2-col Mobile board */}
          {cur().isPhone ? (
            <View class="flex-col gap-[10px]">
              <MeLibraryWidget
                placement={pLibrary}
                isDark={() => cur().isDark}
                bookmarkCount={128}
                watchLaterCount={9}
                historyCount={314}
              />
              <View class="flex-row gap-[10px]">
                <MeStatisticsWidget
                  placement={pStats}
                  isDark={() => cur().isDark}
                  bookmarkCount={128}
                  downloadCount={6}
                />
                <MeFollowingArtistsWidget
                  placement={pArtists}
                  isDark={() => cur().isDark}
                  artistCount={36}
                />
              </View>
              <MeAppearanceWidget placement={pAppearance} isDark={() => cur().isDark} />
              <MeDownloadsWidget
                placement={pDownloads}
                isDark={() => cur().isDark}
                tasks={ACTIVE_DOWNLOAD_TASKS}
                completedCount={5}
                activeCount={1}
                failedCount={0}
                progressPct={83}
              />
              <View class="flex-row gap-[10px]">
                <MeFrequentSettingsWidget placement={pFrequent} isDark={() => cur().isDark} />
                <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} />
              </View>
              {showAll() ? (
                <View class="flex-col gap-[10px]">
                  <MeCardStyleWidget placement={pCardStyle} isDark={() => cur().isDark} />
                  <MeSystemQuickWidget placement={pSystem} isDark={() => cur().isDark} />
                  <MeQuickReviewWidget placement={pQuickReview} isDark={() => cur().isDark} />
                </View>
              ) : null}
            </View>
          ) : (
            <View class="flex-col gap-[12px]">
              {/* Row 1+2: default visible ~/.Freya items, or hidden-by-default 3 widgets when showAll() */}
              {!showAll() ? (
                <View class="flex-col gap-[12px]">
                  <View class="flex-row items-stretch gap-[12px]">
                    <View style={{ flex: 2 }}>
                      <MeLibraryWidget
                        placement={{ ...pLibrary, customHeightDp: 288 }}
                        isDark={() => cur().isDark}
                        bookmarkCount={128}
                        watchLaterCount={9}
                        historyCount={314}
                      />
                    </View>
                    <View class="flex-col gap-[12px]" style={{ flex: 2 }}>
                      <View class="flex-row gap-[12px]">
                        <MeStatisticsWidget
                          placement={pStats}
                          isDark={() => cur().isDark}
                          bookmarkCount={128}
                          downloadCount={6}
                        />
                        <MeFollowingArtistsWidget
                          placement={pArtists}
                          isDark={() => cur().isDark}
                          artistCount={36}
                        />
                      </View>
                      <MeAppearanceWidget placement={pAppearance} isDark={() => cur().isDark} />
                    </View>
                  </View>

                  <View class="flex-row items-stretch gap-[12px]">
                    <View style={{ flex: 2 }}>
                      <MeDownloadsWidget
                        placement={pDownloads}
                        isDark={() => cur().isDark}
                        tasks={ACTIVE_DOWNLOAD_TASKS}
                        completedCount={5}
                        activeCount={1}
                        failedCount={0}
                        progressPct={83}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeFrequentSettingsWidget placement={pFrequent} isDark={() => cur().isDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} />
                    </View>
                  </View>
                </View>
              ) : (
                <View class="flex-col gap-[12px]">
                  <View class="flex-row items-stretch gap-[12px]">
                    <View style={{ flex: 2 }}>
                      <MeCardStyleWidget
                        placement={{ ...pCardStyle, customHeightDp: 112 }}
                        isDark={() => cur().isDark}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeSystemQuickWidget
                        placement={{ ...pSystem, customHeightDp: 112 }}
                        isDark={() => cur().isDark}
                      />
                    </View>
                    <View style={{ flex: 2 }}>
                      <MeQuickReviewWidget
                        placement={{ ...pQuickReview, customHeightDp: 112 }}
                        isDark={() => cur().isDark}
                      />
                    </View>
                  </View>
                  <View class="flex-row items-stretch gap-[12px]">
                    <View style={{ flex: 2 }}>
                      <MeDownloadsWidget
                        placement={pDownloads}
                        isDark={() => cur().isDark}
                        tasks={ACTIVE_DOWNLOAD_TASKS}
                        completedCount={5}
                        activeCount={1}
                        failedCount={0}
                        progressPct={83}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeFrequentSettingsWidget placement={pFrequent} isDark={() => cur().isDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} />
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      <View class="absolute right-0 bottom-0 flex-row gap-[4px]" style={{ opacity: 0.001 }}>
        <Button onPress={() => idx.update((n) => n + 1)}>NEXT_STATE</Button>
        <Button onPress={() => showAll.update((v) => !v)}>TOGGLE_ALL</Button>
      </View>
    </View>
  );
}

mount(MeShowcase);

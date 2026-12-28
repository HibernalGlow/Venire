/**
 * Full `PtiloMePage` composition in NSH (`vendor/ptilo/flutter/lib/features/me/ptilo_me_page.dart`),
 * grounded 1:1 in the real Flutter live captures:
 * - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`
 * - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`
 * and ordered/styled by the user's real `~/.Freya/projects/ptilo/database/ptilo_rust.db`
 * (`ptiloSage` Material 3 Expressive dark + `widgetBoards.me.items`).
 *
 * R29 (`V28-BIG-NSH9-ME-FULL-R29`):
 * - Uses `VenireSuperellipseSurface` consistently for hero quick actions & direct entries.
 * - Threads `palette` (`ptilo_sage` | `energy`) across all Me components.
 * - Supports signed-out (`unauthenticated`) and empty states (`empty`).
 * - Applies mobile `safeArea().bottom` avoidance instead of hardcoded bottom insets.
 */

import { Canvas, mount, safeArea, signal, Text, View } from "nsh";
import { Badge, Button, Card, LinearProgressIndicator } from "nsh-m3";
import { VenireSuperellipseSurface } from "../packages/venire-ui/src/components/expressive/VenireSuperellipse";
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
  type MeThemePalette,
} from "../packages/venire-ui/src/components/me/me_tokens";

const PIXIV_PROFILE: PtiloMeAccountProfile = {
  displayName: "白面鸮工房",
  handle: "ptilopsis_lab",
  userId: "48102934",
  authenticated: true,
  authState: "authenticated",
  avatarInitial: "白",
};

const SIGNED_OUT_PROFILE: PtiloMeAccountProfile = {
  displayName: "未登录访客",
  authenticated: false,
  authState: "unauthenticated",
  avatarInitial: "访",
};

const COMPLETED_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "CCさくらさん",
    status: "completed",
    progress: 1.0,
    downloadedBytes: Math.round(12.4 * (1 << 20)),
    totalBytes: Math.round(12.4 * (1 << 20)),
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
  readonly palette: () => MeThemePalette;
  readonly usePrimaryContainer?: boolean;
}

function MeQuickActionTile(props: QuickTileProps) {
  const s = () => getMeScheme(props.isDark(), props.palette());
  const badgeBg = () =>
    props.usePrimaryContainer ? s().primaryContainer : s().secondaryContainer;
  const badgeFg = () =>
    props.usePrimaryContainer ? s().onPrimaryContainer : s().onSecondaryContainer;

  return (
    <View class="flex-1" accessibilityLabel={props.label} role="button">
      <VenireSuperellipseSurface
        radius={24}
        fillColor={s().surfaceContainerLow}
        borderColor={meHexAlpha(s().outlineVariant, 0.28)}
        borderWidth={1}
        class="flex-1 flex-row items-center gap-[10px]"
        style={{
          paddingHorizontal: props.isPhone() ? 12 : 18,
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
      </VenireSuperellipseSurface>
    </View>
  );
}

interface DirectEntryProps {
  readonly label: string;
  readonly count: number;
  readonly tone: "primary" | "secondary" | "tertiary" | "muted";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly palette: () => MeThemePalette;
}

function MeDirectEntryTile(props: DirectEntryProps) {
  const s = () => getMeScheme(props.isDark(), props.palette());
  const boxBg = () => {
    switch (props.tone) {
      case "primary":
        return s().primaryContainer;
      case "secondary":
        return s().secondaryContainer;
      case "tertiary":
        return s().tertiaryContainer;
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
        return s().onTertiaryContainer;
      default:
        return s().onSurfaceVariant;
    }
  };
  const size = () => (props.isPhone() ? 30 : 34);

  return (
    <View class="flex-1" accessibilityLabel={`${props.label} ${props.count}`} role="button">
      <VenireSuperellipseSurface
        radius={18}
        fillColor={s().surfaceContainerHigh}
        class="flex-1 flex-row items-center gap-[8px]"
        style={{
          paddingHorizontal: props.isPhone() ? 10 : 14,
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
          <Text class="text-[13px] leading-[17px] font-bold truncate" style={{ color: s().onSurface }}>
            {props.label}
          </Text>
          <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: s().onSurfaceVariant }}>
            {String(props.count)}
          </Text>
        </View>
      </VenireSuperellipseSurface>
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
  const paletteMode = signal<MeThemePalette>("ptilo_sage");
  const isSignedOut = signal(false);
  const isEmpty = signal(false);
  const isLoading = signal(false);
  const hasError = signal(false);

  const cur = () => STATES[idx() % STATES.length];
  const pal = () => paletteMode();
  const s = () => getMeScheme(cur().isDark, pal());
  const bottomPadding = () => (cur().isPhone ? Math.max(16, safeArea().bottom + 12) : 16);

  const activeProfile = () => (isSignedOut() ? SIGNED_OUT_PROFILE : PIXIV_PROFILE);
  const activeTasks = () => (isEmpty() ? [] : COMPLETED_DOWNLOAD_TASKS);
  const bookmarkCount = () => (isEmpty() ? 0 : 30);
  const watchLaterCount = () => 0;
  const historyCount = () => (isEmpty() ? 0 : 187);
  const completedCount = () => (isEmpty() ? 0 : 3);
  const artistCount = () => (isEmpty() ? 0 : 41);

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
    <View
      testID="me-showcase-root"
      accessibilityLabel={`我的页面 ${pal()} ${cur().isDark ? "深色" : "浅色"} bottomInset:${bottomPadding()}`}
      class="flex-1 relative"
      style={{ backgroundColor: s().surface }}
    >
      <View class="flex-1 flex-col items-center">
        <View
          class="w-full flex-col"
          style={{
            maxWidth: cur().isPhone ? 390 : 1120,
            paddingHorizontal: cur().isPhone ? 14 : 0,
            paddingTop: cur().isPhone ? Math.max(16, safeArea().top + 10) : 18,
            paddingBottom: bottomPadding(),
            gap: cur().isPhone ? 10 : 12,
          }}
        >
          {/* Page Title Row (matches PtiloPageBadge overlapping badge + 我的) */}
          <View
            accessibilityLabel="我的页面标题栏"
            class="flex-row items-center justify-between"
            style={{ height: cur().isPhone ? 38 : 30 }}
          >
            <View class="flex-row items-center gap-[8px]">
              <View class="w-[26px] h-[26px] items-center justify-center relative">
                <Canvas
                  class="w-[26px] h-[26px]"
                  draw={(cx) => {
                    cx.fillStyle = s().primaryContainer;
                    cx.beginPath();
                    cx.arc(10, 10, 8, 0, Math.PI * 2);
                    cx.fill();
                    cx.fillStyle = s().tertiary;
                    cx.beginPath();
                    cx.roundRect(4, 6, 18, 18, 6);
                    cx.fill();
                    cx.fillStyle = s().onTertiary;
                    cx.beginPath();
                    cx.arc(13, 12.5, 2.5, 0, Math.PI * 2);
                    cx.fill();
                    cx.beginPath();
                    cx.arc(13, 20, 4.4, Math.PI * 1.15, Math.PI * 1.85);
                    cx.fill();
                  }}
                />
              </View>
              <Text class="text-[22px] leading-[28px] font-extrabold" style={{ color: s().onSurface }}>
                我的
              </Text>
            </View>
            <Text class="text-[11px] leading-[14px]" style={{ color: s().onSurfaceVariant }}>
              {pal() === "energy" ? "Energy" : "Expressive"}
            </Text>
          </View>

          {/* Hero Row: Desktop 3:1 split (142dp) / Mobile stacked */}
          {cur().isPhone ? (
            <View class="flex-col gap-[10px]">
              <PtiloMeAccountHeader
                profile={activeProfile()}
                isPhone={() => true}
                isDark={() => cur().isDark}
                palette={pal}
                onOpenAuth={() => {}}
                onOpenProfile={() => {}}
                onOpenSettings={() => {}}
                onImportCredentials={isSignedOut() ? () => {} : undefined}
              />
              <View class="flex-row gap-[10px]" style={{ height: 58 }}>
                <MeQuickActionTile
                  label="推荐历史"
                  kind="history"
                  isPhone={() => true}
                  isDark={() => cur().isDark}
                  palette={pal}
                />
                <MeQuickActionTile
                  label="设置"
                  kind="settings"
                  usePrimaryContainer
                  isPhone={() => true}
                  isDark={() => cur().isDark}
                  palette={pal}
                />
              </View>
              <View class="flex-row" style={{ height: 58 }}>
                <MeQuickActionTile
                  label="收藏查重"
                  kind="similarity"
                  isPhone={() => true}
                  isDark={() => cur().isDark}
                  palette={pal}
                />
              </View>
            </View>
          ) : (
            <View class="flex-row items-stretch gap-[12px]" style={{ height: 142 }}>
              <View class="flex-col justify-center" style={{ flex: 3 }}>
                <PtiloMeAccountHeader
                  profile={activeProfile()}
                  isPhone={() => false}
                  isDark={() => cur().isDark}
                  palette={pal}
                  onOpenAuth={() => {}}
                  onOpenProfile={() => {}}
                  onOpenSettings={() => {}}
                />
              </View>
              <View class="flex-col gap-[10px]" style={{ flex: 1 }}>
                <MeQuickActionTile
                  label="推荐历史"
                  kind="history"
                  isPhone={() => false}
                  isDark={() => cur().isDark}
                  palette={pal}
                />
                <MeQuickActionTile
                  label="收藏查重"
                  kind="similarity"
                  isPhone={() => false}
                  isDark={() => cur().isDark}
                  palette={pal}
                />
              </View>
            </View>
          )}

          {/* _MeDirectEntriesStrip */}
          {cur().isPhone ? (
            <View class="flex-col gap-[8px]">
              <View class="flex-row gap-[8px]" style={{ height: 56 }}>
                <MeDirectEntryTile label="收藏" count={bookmarkCount()} tone="primary" isPhone={() => true} isDark={() => cur().isDark} palette={pal} />
                <MeDirectEntryTile label="本地留存" count={isEmpty() ? 0 : 11} tone="secondary" isPhone={() => true} isDark={() => cur().isDark} palette={pal} />
              </View>
              <View class="flex-row gap-[8px]" style={{ height: 56 }}>
                <MeDirectEntryTile label="收件" count={0} tone="tertiary" isPhone={() => true} isDark={() => cur().isDark} palette={pal} />
                <MeDirectEntryTile label="历史" count={historyCount()} tone="muted" isPhone={() => true} isDark={() => cur().isDark} palette={pal} />
              </View>
            </View>
          ) : (
            <View class="flex-row gap-[10px]" style={{ height: 60 }}>
              <MeDirectEntryTile label="收藏" count={bookmarkCount()} tone="primary" isPhone={() => false} isDark={() => cur().isDark} palette={pal} />
              <MeDirectEntryTile label="本地留存" count={isEmpty() ? 0 : 11} tone="secondary" isPhone={() => false} isDark={() => cur().isDark} palette={pal} />
              <MeDirectEntryTile label="收件" count={0} tone="tertiary" isPhone={() => false} isDark={() => cur().isDark} palette={pal} />
              <MeDirectEntryTile label="历史" count={historyCount()} tone="muted" isPhone={() => false} isDark={() => cur().isDark} palette={pal} />
            </View>
          )}

          {isLoading() ? (
            <Card
              testID="me-loading-banner"
              variant="filled"
              accessibilityLabel="正在同步账号与收藏库"
              class="flex-col gap-[8px]"
              style={{
                paddingHorizontal: 14,
                paddingVertical: 12,
                backgroundColor: s().surfaceContainerHigh,
              }}
            >
              <Text
                class="text-[12px] leading-[16px] font-semibold"
                style={{ color: s().onSurfaceVariant }}
              >
                正在同步账号与收藏库...
              </Text>
              <LinearProgressIndicator
                thickness={4}
                accessibilityLabel="账号与收藏库同步进度"
              />
            </Card>
          ) : null}

          {hasError() ? (
            <Card
              testID="me-error-banner"
              variant="outlined"
              accessibilityLabel="同步失败提示"
              class="flex-row items-center justify-between gap-[10px]"
              style={{
                paddingHorizontal: 14,
                paddingVertical: 10,
                backgroundColor: s().errorContainer,
                borderColor: meHexAlpha(s().error, 0.4),
                borderWidth: 1,
              }}
            >
              <View class="flex-row items-center gap-[8px] flex-1">
                <Badge label="加载失败" />
                <Text
                  class="text-[12px] leading-[16px] font-semibold flex-1"
                  style={{ color: s().onErrorContainer }}
                >
                  无法同步账号与下载队列
                </Text>
              </View>
              <Button
                testID="me-error-retry-btn"
                variant="filled"
                size="extraSmall"
                label="重试"
                accessibilityLabel="重试同步账号与下载队列"
                onPress={() => {
                  hasError.set(false);
                  isLoading.set(false);
                }}
              />
            </Card>
          ) : null}

          {/* VenireWidgetBoardHeader */}
          <View
            accessibilityLabel="我的工作台标题栏"
            class="flex-row items-center justify-between"
            style={{ height: 32, marginTop: cur().isPhone ? 4 : 6 }}
          >
            <View class="flex-row items-center gap-[8px]">
              <View
                class="w-[3px] h-[16px] rounded-full"
                style={{ backgroundColor: s().primary }}
              />
              <Text class="text-[16px] leading-[22px] font-extrabold" style={{ color: s().onSurface }}>
                我的工作台
              </Text>
            </View>
            <View class="flex-row items-center gap-[8px]">
              <Button
                testID="me-toggle-all-btn"
                variant="tonal"
                size="extraSmall"
                label={showAll() ? "全部 9 枚" : "随机换形"}
                accessibilityLabel={showAll() ? "收起全部 9 枚小组件" : "展开全部 9 枚小组件"}
                onPress={() => showAll.update((v) => !v)}
              />
              <Button
                testID="me-customize-layout-btn"
                variant="tonal"
                size="extraSmall"
                label="定制布局"
                accessibilityLabel="定制工作台布局"
              />
            </View>
          </View>

          {/* Real ~/.Freya packed 2-lane Masonry Desktop / 2-col Mobile board */}
          {cur().isPhone ? (
            <View class="flex-col gap-[10px]">
              <MeLibraryWidget
                placement={{ ...pLibrary, customHeightDp: 246 }}
                isDark={() => cur().isDark}
                palette={pal}
                bookmarkCount={bookmarkCount()}
                watchLaterCount={watchLaterCount()}
                historyCount={historyCount()}
                bookmarks={isEmpty() ? [] : undefined}
                isPhone
              />
              <View class="flex-row gap-[10px]">
                <MeStatisticsWidget
                  placement={pStats}
                  isDark={() => cur().isDark}
                  palette={pal}
                  bookmarkCount={bookmarkCount()}
                  downloadCount={completedCount()}
                />
                <MeFollowingArtistsWidget
                  placement={pArtists}
                  isDark={() => cur().isDark}
                  palette={pal}
                  artistCount={artistCount()}
                />
              </View>
              <MeAppearanceWidget placement={pAppearance} isDark={() => cur().isDark} palette={pal} />
              <MeDownloadsWidget
                placement={pDownloads}
                isDark={() => cur().isDark}
                palette={pal}
                tasks={activeTasks()}
                completedCount={completedCount()}
                activeCount={0}
                failedCount={0}
                progressPct={isEmpty() ? 0 : 100}
              />
              <View class="flex-row gap-[10px]">
                <MeFrequentSettingsWidget
                  placement={pFrequent}
                  isDark={() => cur().isDark}
                  palette={pal}
                  rows={isEmpty() ? [] : undefined}
                />
                <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} palette={pal} />
              </View>
            </View>
          ) : (
            <View class="flex-col gap-[12px]">
              {!showAll() ? (
                <View class="flex-row items-start gap-[12px]">
                  <View class="flex-col gap-[12px]" style={{ flex: 2 }}>
                    <MeLibraryWidget
                      placement={{ ...pLibrary, customHeightDp: 240 }}
                      isDark={() => cur().isDark}
                      palette={pal}
                      bookmarkCount={bookmarkCount()}
                      watchLaterCount={watchLaterCount()}
                      historyCount={historyCount()}
                      bookmarks={isEmpty() ? [] : undefined}
                    />
                    <MeDownloadsWidget
                      placement={pDownloads}
                      isDark={() => cur().isDark}
                      palette={pal}
                      tasks={activeTasks()}
                      completedCount={completedCount()}
                      activeCount={0}
                      failedCount={0}
                      progressPct={isEmpty() ? 0 : 100}
                    />
                  </View>

                  <View class="flex-col gap-[12px]" style={{ flex: 2 }}>
                    <View class="flex-row gap-[12px]">
                      <MeStatisticsWidget
                        placement={pStats}
                        isDark={() => cur().isDark}
                        palette={pal}
                        bookmarkCount={bookmarkCount()}
                        downloadCount={completedCount()}
                      />
                      <MeFollowingArtistsWidget
                        placement={pArtists}
                        isDark={() => cur().isDark}
                        palette={pal}
                        artistCount={artistCount()}
                      />
                    </View>
                    <MeAppearanceWidget placement={pAppearance} isDark={() => cur().isDark} palette={pal} />
                    <View class="flex-row gap-[12px]">
                      <View style={{ flex: 1 }}>
                        <MeFrequentSettingsWidget
                          placement={pFrequent}
                          isDark={() => cur().isDark}
                          palette={pal}
                          rows={isEmpty() ? [] : undefined}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} palette={pal} />
                      </View>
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
                        palette={pal}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeSystemQuickWidget
                        placement={{ ...pSystem, customHeightDp: 112 }}
                        isDark={() => cur().isDark}
                        palette={pal}
                      />
                    </View>
                    <View style={{ flex: 2 }}>
                      <MeQuickReviewWidget
                        placement={{ ...pQuickReview, customHeightDp: 112 }}
                        isDark={() => cur().isDark}
                        palette={pal}
                      />
                    </View>
                  </View>
                  <View class="flex-row items-stretch gap-[12px]">
                    <View style={{ flex: 2 }}>
                      <MeDownloadsWidget
                        placement={pDownloads}
                        isDark={() => cur().isDark}
                        palette={pal}
                        tasks={activeTasks()}
                        completedCount={completedCount()}
                        activeCount={0}
                        failedCount={0}
                        progressPct={isEmpty() ? 0 : 100}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeFrequentSettingsWidget
                        placement={pFrequent}
                        isDark={() => cur().isDark}
                        palette={pal}
                        rows={isEmpty() ? [] : undefined}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <MeDockNavWidget placement={pDock} isDark={() => cur().isDark} palette={pal} />
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      <View class="absolute right-0 bottom-0 flex-row gap-[4px]" style={{ opacity: 0.001 }}>
        <Button
          accessibilityLabel="切换下一个布局与明暗状态"
          onPress={() => idx.update((n) => n + 1)}
          label="NEXT_STATE"
        />
        <Button
          accessibilityLabel="切换全部 9 枚小组件展开状态"
          onPress={() => showAll.update((v) => !v)}
          label="TOGGLE_ALL"
        />
        <Button
          accessibilityLabel="切换 Expressive 与 Energy 主题"
          onPress={() =>
            paletteMode.update((m) => (m === "energy" ? "ptilo_sage" : "energy"))
          }
          label="TOGGLE_ENERGY"
        />
        <Button
          accessibilityLabel="切换登录与未登录状态"
          onPress={() => isSignedOut.update((v) => !v)}
          label="TOGGLE_AUTH"
        />
        <Button
          accessibilityLabel="切换空态与有数据状态"
          onPress={() => isEmpty.update((v) => !v)}
          label="TOGGLE_EMPTY"
        />
        <Button
          accessibilityLabel="切换加载中状态"
          onPress={() => isLoading.update((v) => !v)}
          label="TOGGLE_LOADING"
        />
        <Button
          accessibilityLabel="切换错误状态"
          onPress={() => hasError.update((v) => !v)}
          label="TOGGLE_ERROR"
        />
      </View>
    </View>
  );
}

mount(MeShowcase);

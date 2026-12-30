/**
 * Extracted standalone UI sections for `PtiloMePage.tsx`.
 * Keeps `PtiloMePage.tsx` strictly <= 580 lines by mechanically moving
 * Title Row, Hero Row, Direct Entries Strip, Download/Auth Status Banners,
 * and Workbench Board Header ([V29-R71-HEL-SPLIT-ME-1030]).
 * Banners and workbench header live in `ptilo_me_page_sections_parts.tsx`
 * ([V29-R178-HEL-SPLIT-PG-ME-SEC]).
 */

import { Text, View } from "nsh";
import {
  Badge,
  Icon,
  IconButton,
  Shape,
} from "nsh-m3";
import {
  PtiloMeAccountHeader,
  type MeColorScheme,
  type MeThemePalette,
  type PtiloMeAccountProfile,
} from "../../packages/venire-ui/src/components/me";
import {
  ME_ICON_SVG,
  MeDirectEntryTile,
  MeQuickActionTile,
} from "./ptilo_me_page_parts";
import type { PtiloMeNavTabId, PtiloMePageProps } from "./ptilo_me_page_types";

export interface MePageTitleRowProps {
  readonly isPhone: () => boolean;
  readonly isLoading: () => boolean;
  readonly s: () => MeColorScheme;
  readonly activeDownloads: () => number;
  readonly downloadCount: () => number;
  readonly completedDownloads?: () => number;
  readonly failedDownloads?: () => number;
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  readonly openDownloads?: () => void;
  readonly openSettings?: () => void;
}

export function MePageTitleRow(p: MePageTitleRowProps) {
  const completedCount = () => (p.completedDownloads ? p.completedDownloads() : 0);
  const failedCount = () => (p.failedDownloads ? p.failedDownloads() : 0);
  const summaryText = () => {
    const parts: string[] = [];
    if (p.activeDownloads() > 0) parts.push(`进行 ${p.activeDownloads()}`);
    if (failedCount() > 0) parts.push(`失败 ${failedCount()}`);
    if (completedCount() > 0) parts.push(`完成 ${completedCount()}`);
    return parts.join(" · ");
  };

  return (
    <View
      accessibilityLabel="我的页面标题栏"
      class="flex-row items-center justify-between"
      style={{ height: p.isPhone() ? 32 : 30 }}
    >
      <View class="flex-row items-center gap-[8px]" style={{ minWidth: 0 }}>
        {p.showBackButton && p.onBack ? (
          <IconButton
            testID="ptilo_me_back_button"
            accessibilityLabel="返回"
            variant="tonal"
            size="extraSmall"
            onPress={p.onBack}
          >
            <Icon
              source={ME_ICON_SVG.chevronLeft}
              size={16}
              color="onSecondaryContainer"
            />
          </IconButton>
        ) : null}
        <Shape
          shape="cookie9Sided"
          size={p.isPhone() ? 24 : 26}
          containerColor="tertiary"
          contentColor="onTertiary"
        >
          <Icon
            source={ME_ICON_SVG.person}
            size={p.isPhone() ? 14 : 15}
            color="onTertiary"
          />
        </Shape>
        <Text
          class="font-bold"
          style={{
            fontSize: p.isPhone() ? 18 : 20,
            lineHeight: p.isPhone() ? 22 : 24,
            color: p.s().onSurface,
          }}
        >
          我的
        </Text>
        {summaryText() ? (
          <View
            testID="me_download_summary_pill"
            role="button"
            accessibilityLabel={`共享下载汇总：${summaryText()}`}
            onPress={p.openDownloads}
            class="rounded-full px-[8px] py-[2px]"
            style={{
              backgroundColor:
                failedCount() > 0
                  ? p.s().surfaceContainerHighest
                  : p.s().secondaryContainer,
              flexShrink: 0,
            }}
          >
            <Text
              class="font-semibold"
              style={{
                fontSize: 10.5,
                lineHeight: 13,
                color: failedCount() > 0 ? p.s().error : p.s().onSecondaryContainer,
              }}
            >
              {summaryText()}
            </Text>
          </View>
        ) : null}
        {p.isLoading() ? (
          <Text
            testID="me_loading_indicator_label"
            accessibilityLabel="正在同步账户与本地数据"
            class="font-semibold"
            style={{ fontSize: 10.5, lineHeight: 13, color: p.s().onSurfaceVariant }}
          >
            同步中…
          </Text>
        ) : null}
      </View>

      {p.isPhone() ? (
        <View class="flex-row items-center gap-[6px]">
          <Badge
            count={
              p.activeDownloads() > 0
                ? p.activeDownloads()
                : p.downloadCount() > 0
                  ? p.downloadCount()
                  : null
            }
            containerColor="primary"
            contentColor="onPrimary"
          >
            <IconButton
              testID="me_mobile_downloads_icon"
              accessibilityLabel={
                p.activeDownloads() > 0
                  ? `下载管理，${p.activeDownloads()} 个任务进行中`
                  : p.downloadCount() > 0
                    ? `下载管理，共 ${p.downloadCount()} 个任务`
                    : "下载管理"
              }
              variant="tonal"
              size="extraSmall"
              disabled={!p.openDownloads}
              onPress={p.openDownloads}
            >
              <Icon
                source={ME_ICON_SVG.keep}
                size={15}
                color="onSurface"
              />
            </IconButton>
          </Badge>
          <IconButton
            testID="me_mobile_settings_icon"
            accessibilityLabel={p.openSettings ? "打开设置" : "设置（暂不可用）"}
            variant="tonal"
            size="extraSmall"
            disabled={!p.openSettings}
            onPress={p.openSettings}
          >
            <Icon
              source={ME_ICON_SVG.settings}
              size={15}
              color="onSurface"
            />
          </IconButton>
        </View>
      ) : null}
    </View>
  );
}

export interface MeHeroSectionProps {
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly pal: () => MeThemePalette;
  readonly profile: () => PtiloMeAccountProfile;
  readonly props: PtiloMePageProps;
  readonly openSettings?: () => void;
  readonly openLibrary?: () => void;
  readonly navTo: (tab: PtiloMeNavTabId) => (() => void) | undefined;
}

export function MeHeroSection(h: MeHeroSectionProps) {
  const { isPhone, isDark, pal, profile, props, openSettings, openLibrary, navTo } = h;
  if (isPhone()) {
    return (
      <View
        accessibilityLabel="账户与快捷操作"
        class="flex-col gap-[8px]"
      >
        <PtiloMeAccountHeader
          profile={profile()}
          isPhone={() => true}
          isDark={isDark}
          palette={pal}
          onOpenAuth={props.onOpenAuth}
          onOpenProfile={props.onOpenProfile}
          onOpenSettings={openSettings}
        />
        <View class="flex-row gap-[8px]" style={{ height: 44 }}>
          <MeQuickActionTile
            testID="me_recommend_history_bento_tile"
            label="推荐历史"
            kind="history"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
            onPress={props.onOpenRecommendHistory ?? navTo("discover")}
          />
          <MeQuickActionTile
            testID="me_settings_entry_bento_tile"
            label="设置"
            kind="settings"
            usePrimaryContainer
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            disconnected={!openSettings}
            onPress={openSettings}
          />
        </View>
        <View class="flex-row" style={{ height: 44 }}>
          <MeQuickActionTile
            testID="me_bookmark_similarity"
            label="收藏查重"
            kind="similarity"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            disconnected={!props.onOpenSimilarity && !openLibrary}
            onPress={props.onOpenSimilarity ?? openLibrary}
          />
        </View>
      </View>
    );
  }
  return (
    <View
      accessibilityLabel="账户与快捷操作"
      class="flex-row items-stretch gap-[12px]"
      style={{ height: 116 }}
    >
      <View class="flex-col justify-center" style={{ flex: 3 }}>
        <PtiloMeAccountHeader
          profile={profile()}
          isPhone={() => false}
          isDark={isDark}
          palette={pal}
          onOpenAuth={props.onOpenAuth}
          onOpenProfile={props.onOpenProfile}
          onOpenSettings={openSettings}
        />
      </View>
      <View class="flex-col gap-[8px]" style={{ flex: 1 }}>
        <MeQuickActionTile
          testID="me_recommend_history_bento_tile"
          label="推荐历史"
          kind="history"
          isPhone={() => false}
          isDark={isDark}
          palette={pal}
          disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
          onPress={props.onOpenRecommendHistory ?? navTo("discover")}
        />
        <MeQuickActionTile
          testID="me_bookmark_similarity"
          label="收藏查重"
          kind="similarity"
          isPhone={() => false}
          isDark={isDark}
          palette={pal}
          disconnected={!props.onOpenSimilarity && !openLibrary}
          onPress={props.onOpenSimilarity ?? openLibrary}
        />
      </View>
    </View>
  );
}

export interface MeDirectEntriesSectionProps {
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly pal: () => MeThemePalette;
  readonly hasBookmarkSource: () => boolean;
  readonly hasKeepSource: () => boolean;
  readonly hasWatchLaterSource: () => boolean;
  readonly hasHistorySource: () => boolean;
  readonly bookmarkCount: () => number;
  readonly keepCount: () => number;
  readonly watchLaterCount: () => number;
  readonly historyCount: () => number;
  readonly formatEntryCount: (hasSource: boolean, value: number) => string;
  readonly openLibrary?: () => void;
  readonly onOpenLibrarySection?: (section: number) => void;
  readonly navTo: (tab: PtiloMeNavTabId) => (() => void) | undefined;
}

export function MeDirectEntriesSection(d: MeDirectEntriesSectionProps) {
  const {
    isPhone,
    isDark,
    pal,
    hasBookmarkSource,
    hasKeepSource,
    hasWatchLaterSource,
    hasHistorySource,
    bookmarkCount,
    keepCount,
    watchLaterCount,
    historyCount,
    formatEntryCount,
    openLibrary,
    onOpenLibrarySection,
    navTo,
  } = d;
  const openHistory = () =>
    onOpenLibrarySection ? onOpenLibrarySection(3) : openLibrary?.();

  if (isPhone()) {
    return (
      <View
        accessibilityLabel="常用内容直达入口"
        class="flex-col gap-[8px]"
      >
        <View class="flex-row gap-[8px]" style={{ height: 44 }}>
          <MeDirectEntryTile
            testID="me_direct_entry_bookmarks"
            label="收藏"
            displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
            tone="primary"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={openLibrary}
          />
          <MeDirectEntryTile
            testID="me_direct_entry_keep"
            label="本地留存"
            displayCount={formatEntryCount(hasKeepSource(), keepCount())}
            tone="secondary"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={navTo("keep")}
          />
        </View>
        <View class="flex-row gap-[8px]" style={{ height: 44 }}>
          <MeDirectEntryTile
            testID="me_direct_entry_watch_later"
            label="收件"
            displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
            tone="tertiary"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={navTo("watchLater")}
          />
          <MeDirectEntryTile
            testID="me_direct_entry_history"
            label="历史"
            displayCount={formatEntryCount(hasHistorySource(), historyCount())}
            tone="muted"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={openHistory}
          />
        </View>
      </View>
    );
  }
  return (
    <View
      accessibilityLabel="常用内容直达入口"
      class="flex-row gap-[10px]"
      style={{ height: 52 }}
    >
      <MeDirectEntryTile
        testID="me_direct_entry_bookmarks"
        label="收藏"
        displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
        tone="primary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={openLibrary}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_keep"
        label="本地留存"
        displayCount={formatEntryCount(hasKeepSource(), keepCount())}
        tone="secondary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={navTo("keep")}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_watch_later"
        label="收件"
        displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
        tone="tertiary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={navTo("watchLater")}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_history"
        label="历史"
        displayCount={formatEntryCount(hasHistorySource(), historyCount())}
        tone="muted"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={openHistory}
      />
    </View>
  );
}

export {
  MeDownloadStatusAndAuthBanners,
  MeWorkbenchBoardHeader,
  type MeDownloadStatusAndAuthBannersProps,
  type MeWorkbenchBoardHeaderProps,
} from "./ptilo_me_page_sections_parts";

/**
 * Extracted standalone UI sections for `PtiloMePage.tsx`.
 * Keeps `PtiloMePage.tsx` strictly <= 580 lines by mechanically moving
 * Title Row, Hero Row, Direct Entries Strip, Download/Auth Status Banners,
 * and Workbench Board Header ([V29-R71-HEL-SPLIT-ME-1030]).
 * Banners and workbench header live in `ptilo_me_page_sections_parts.tsx`
 * ([V29-R178-HEL-SPLIT-PG-ME-SEC]).
 */

import { Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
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
import { SiteTopBarSyncButton } from "../src/MobileSiteChrome";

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
  readonly openTopBarCustomizer?: () => void;
}

export function MePageTitleRow(p: MePageTitleRowProps) {
  const completedCount = () => (p.completedDownloads ? p.completedDownloads() : 0);
  const failedCount = () => (p.failedDownloads ? p.failedDownloads() : 0);
  const summaryText = () => {
    const parts: string[] = [];
    if (p.activeDownloads() > 0) parts.push(tr("me.summary_active", { count: p.activeDownloads() }));
    if (failedCount() > 0) parts.push(tr("me.summary_failed", { count: failedCount() }));
    if (completedCount() > 0) parts.push(tr("me.summary_completed", { count: completedCount() }));
    return parts.join(" · ");
  };

  return (
    <View
      accessibilityLabel={tr("me.title_bar_a11y")}
      class="flex-row items-center justify-between"
      style={{ height: p.isPhone() ? 32 : 30 }}
    >
      <View class="flex-row items-center gap-[8px]" style={{ minWidth: 0 }}>
        {p.showBackButton && p.onBack ? (
          <IconButton
            testID="ptilo_me_back_button"
            accessibilityLabel={tr("common.back")}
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
          {tr("ptilo.tab_me")}
        </Text>
        {summaryText() ? (
          <View
            testID="me_download_summary_pill"
            role="button"
            accessibilityLabel={tr("me.summary_pill_a11y", { summary: summaryText() })}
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
            accessibilityLabel={tr("me.syncing_data_a11y")}
            class="font-semibold"
            style={{ fontSize: 10.5, lineHeight: 13, color: p.s().onSurfaceVariant }}
          >
            {tr("me.syncing_short")}
          </Text>
        ) : null}
      </View>

      {p.isPhone() ? (
        <View class="flex-row items-center gap-[6px]">
          <SiteTopBarSyncButton size="extraSmall" />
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
                  ? tr("me.downloads_active_a11y", { count: p.activeDownloads() })
                  : p.downloadCount() > 0
                    ? tr("me.downloads_total_a11y", { count: p.downloadCount() })
                    : tr("me.downloads_manage")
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
          {p.openTopBarCustomizer ? (
            <IconButton
              testID="me_mobile_topbar_customize_icon"
              accessibilityLabel="自定义顶部功能区"
              variant="tonal"
              size="extraSmall"
              onPress={p.openTopBarCustomizer}
            >
              <Icon
                source={ME_ICON_SVG.settings}
                size={15}
                color="primary"
              />
            </IconButton>
          ) : null}
          <IconButton
            testID="me_mobile_settings_icon"
            accessibilityLabel={tr(p.openSettings ? "me.open_settings_a11y" : "me.settings_unavailable_a11y")}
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
        accessibilityLabel={tr("me.account_actions_a11y")}
        class="flex-col gap-[8px]"
      >
        <PtiloMeAccountHeader
          profile={profile()}
          isPhone={() => true}
          isDark={isDark}
          palette={pal}
          freyaStorageMode={props.freyaStorageMode}
          onOpenAuth={props.onOpenAuth}
          onImportCredentials={props.onImportCredentials}
          onOpenProfile={props.onOpenProfile}
          onOpenSettings={openSettings}
        />
        <View class="flex-row gap-[8px]" style={{ height: 44 }}>
          <MeQuickActionTile
            testID="me_recommend_history_bento_tile"
            label={tr("me.recommend_history")}
            kind="history"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
            onPress={props.onOpenRecommendHistory ?? navTo("discover")}
          />
          <MeQuickActionTile
            testID="me_settings_entry_bento_tile"
            label={tr("common.settings")}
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
            label={tr("me.bookmark_similarity")}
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
      accessibilityLabel={tr("me.account_actions_a11y")}
      class="flex-row items-stretch gap-[12px]"
      style={{ height: 116 }}
    >
      <View class="flex-col justify-center" style={{ flex: 3 }}>
        <PtiloMeAccountHeader
          profile={profile()}
          isPhone={() => false}
          isDark={isDark}
          palette={pal}
          freyaStorageMode={props.freyaStorageMode}
          onOpenAuth={props.onOpenAuth}
          onImportCredentials={props.onImportCredentials}
          onOpenProfile={props.onOpenProfile}
          onOpenSettings={openSettings}
        />
      </View>
      <View class="flex-col gap-[8px]" style={{ flex: 1 }}>
        <MeQuickActionTile
          testID="me_recommend_history_bento_tile"
          label={tr("me.recommend_history")}
          kind="history"
          isPhone={() => false}
          isDark={isDark}
          palette={pal}
          disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
          onPress={props.onOpenRecommendHistory ?? navTo("discover")}
        />
        <MeQuickActionTile
          testID="me_bookmark_similarity"
          label={tr("me.bookmark_similarity")}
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
        accessibilityLabel={tr("me.direct_entries_a11y")}
        class="flex-col gap-[8px]"
      >
        <View class="flex-row gap-[8px]" style={{ height: 44 }}>
          <MeDirectEntryTile
            testID="me_direct_entry_bookmarks"
            label={tr("ptilo.tab_library")}
            displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
            tone="primary"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={openLibrary}
          />
          <MeDirectEntryTile
            testID="me_direct_entry_keep"
            label={tr("me.local_keep")}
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
            label={tr("me.inbox")}
            displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
            tone="tertiary"
            isPhone={() => true}
            isDark={isDark}
            palette={pal}
            onPress={navTo("watchLater")}
          />
          <MeDirectEntryTile
            testID="me_direct_entry_history"
            label={tr("me.history")}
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
      accessibilityLabel={tr("me.direct_entries_a11y")}
      class="flex-row gap-[10px]"
      style={{ height: 52 }}
    >
      <MeDirectEntryTile
        testID="me_direct_entry_bookmarks"
        label={tr("ptilo.tab_library")}
        displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
        tone="primary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={openLibrary}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_keep"
        label={tr("me.local_keep")}
        displayCount={formatEntryCount(hasKeepSource(), keepCount())}
        tone="secondary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={navTo("keep")}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_watch_later"
        label={tr("me.inbox")}
        displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
        tone="tertiary"
        isPhone={() => false}
        isDark={isDark}
        palette={pal}
        onPress={navTo("watchLater")}
      />
      <MeDirectEntryTile
        testID="me_direct_entry_history"
        label={tr("me.history")}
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

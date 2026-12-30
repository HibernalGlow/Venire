/**
 * Extracted standalone UI sections for `PtiloMePage.tsx`.
 * Keeps `PtiloMePage.tsx` strictly <= 580 lines by mechanically moving
 * Title Row, Hero Row, Direct Entries Strip, Download/Auth Status Banners,
 * and Workbench Board Header ([V29-R71-HEL-SPLIT-ME-1030]).
 */

import { Text, View } from "nsh";
import {
  Badge,
  Button,
  Card,
  Icon,
  IconButton,
  LinearProgressIndicator,
  Shape,
} from "nsh-m3";
import {
  PtiloDownloadActiveStrip,
  PtiloMeAccountHeader,
  type MeColorScheme,
  type MeThemePalette,
  type PtiloDownloadTaskSummary,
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
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  readonly openDownloads?: () => void;
  readonly openSettings?: () => void;
}

export function MePageTitleRow(p: MePageTitleRowProps) {
  return (
    <View
      accessibilityLabel="我的页面标题栏"
      class="flex-row items-center justify-between"
      style={{ height: p.isPhone() ? 26 : 24 }}
    >
      <View class="flex-row items-center gap-[6px]">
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
          size={22}
          containerColor="tertiary"
          contentColor="onTertiary"
        >
          <Icon
            source={ME_ICON_SVG.person}
            size={13}
            color="onTertiary"
          />
        </Shape>
        <Text
          class="font-extrabold"
          style={{
            fontSize: p.isPhone() ? 14 : 16,
            lineHeight: p.isPhone() ? 18 : 20,
            color: p.s().onSurface,
          }}
        >
          我的
        </Text>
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
        <View class="flex-row items-center gap-[4px]">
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
        class="flex-col gap-[6px]"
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
        <View class="flex-row gap-[6px]" style={{ height: 39 }}>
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
        <View class="flex-row" style={{ height: 39 }}>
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
      class="flex-row items-stretch gap-[10px]"
      style={{ height: 106 }}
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
        class="flex-col gap-[6px]"
      >
        <View class="flex-row gap-[6px]" style={{ height: 38 }}>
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
        <View class="flex-row gap-[6px]" style={{ height: 38 }}>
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
      class="flex-row gap-[8px]"
      style={{ height: 45 }}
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

export interface MeDownloadStatusAndAuthBannersProps {
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly isLoading: () => boolean;
  readonly pal: () => MeThemePalette;
  readonly s: () => MeColorScheme;
  readonly profile: () => PtiloMeAccountProfile;
  readonly tasks: () => readonly PtiloDownloadTaskSummary[];
  readonly hasDownloadSource: () => boolean;
  readonly activeDownloads: () => number;
  readonly failedDownloads: () => number;
  readonly progressPct: () => number;
  readonly downloadQueueError?: string | null;
  readonly openDownloads?: () => void;
  readonly onRefreshDownloads?: () => void;
  readonly onRetryAllFailedDownloads?: () => void;
  readonly onOpenAuth?: () => void;
}

import { signal as readerSignal } from "nsh";
import { PtiloReaderHost } from "../src/PtiloReaderHost";
import { downloadReaderLaunch, type ReaderLaunch } from "../src/ptilo/readerLaunch";

export function MeDownloadStatusAndAuthBanners(b: MeDownloadStatusAndAuthBannersProps) {
  const launch = readerSignal<ReaderLaunch | null>(null);
  const {
    isPhone,
    isDark,
    isLoading,
    pal,
    s,
    profile,
    tasks,
    hasDownloadSource,
    activeDownloads,
    failedDownloads,
    progressPct,
    downloadQueueError,
    openDownloads,
    onRefreshDownloads,
    onRetryAllFailedDownloads,
    onOpenAuth,
  } = b;
  const clampedPct = () => Math.round(Math.max(0, Math.min(100, progressPct())));
  const isAuthed = () => profile().authenticated;
  const isBackendUnavailable = () => profile().authState === "backendUninitialized";
  const isExpired = () => profile().authState === "expired";
  const emptyHintText = () =>
    isLoading()
      ? "正在读取下载队列，请稍候…"
      : !hasDownloadSource()
        ? isBackendUnavailable()
          ? "后端尚未就绪，暂无法读取下载队列"
          : isAuthed()
            ? "暂未接入下载队列，刷新即可同步下载任务"
            : isExpired()
              ? "登录态已过期，重新登录后可同步下载任务"
              : "暂未接入下载队列，登录后或刷新即可同步下载任务"
        : "暂无下载任务，在作品详情页点击下载后将在此显示";
  const showEmptyAuthBtn = () =>
    !hasDownloadSource() && !isAuthed() && !isBackendUnavailable() && Boolean(onOpenAuth);
  return (
    <>
      {launch() ? <PtiloReaderHost launch={launch()!} onClose={() => launch.set(null)} /> : null}
      {activeDownloads() > 0 || failedDownloads() > 0 || tasks().some(t => downloadReaderLaunch(t)) ? (
        <View class="flex-col gap-[4px]">
          {activeDownloads() > 0 ? (
            <View
              accessibilityLabel={`当前有 ${activeDownloads()} 个下载任务进行中，总进度 ${clampedPct()}%`}
              class="flex-row items-center gap-[8px] px-[4px]"
            >
              <Badge
                inline
                count={activeDownloads()}
                containerColor="primary"
                contentColor="onPrimary"
              />
              <View class="flex-1">
                <LinearProgressIndicator
                  value={Math.max(0, Math.min(1, progressPct() / 100))}
                  wavy
                  thickness={3}
                  accessibilityLabel={`下载总进度 ${clampedPct()}%`}
                />
              </View>
            </View>
          ) : null}
          <PtiloDownloadActiveStrip
            testIDPrefix="me_active_download_banner"
            tasks={tasks()}
            isDark={isDark}
            palette={pal}
            onOpen={task => {
              const next = downloadReaderLaunch(task);
              if (next) launch.set(next);
              else openDownloads?.();
            }}
            onRetry={onRetryAllFailedDownloads}
          />
        </View>
      ) : downloadQueueError ? (
        <Card
          testID="me_downloads_error_hint"
          variant="outlined"
          radius={12}
          containerColor="surfaceContainerLow"
          accessibilityLabel={`下载队列读取失败：${downloadQueueError}`}
        >
          <View
            class="flex-row items-center justify-between"
            style={{
              gap: isPhone() ? 10 : 12,
              paddingHorizontal: isPhone() ? 12 : 10,
              paddingVertical: isPhone() ? 8 : 6,
            }}
          >
            <Text
              class="flex-1 font-semibold truncate"
              style={{
                fontSize: isPhone() ? 11 : 10.5,
                lineHeight: 15,
                minWidth: 0,
                color: s().error,
              }}
            >
              {`下载队列读取失败：${downloadQueueError}，可点击重试恢复`}
            </Text>
            {onRetryAllFailedDownloads || onRefreshDownloads ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me_downloads_error_retry_btn"
                  variant="tonal"
                  size="extraSmall"
                  label="重试"
                  accessibilityLabel="重试读取下载队列"
                  onPress={onRetryAllFailedDownloads ?? onRefreshDownloads}
                />
              </View>
            ) : null}
          </View>
        </Card>
      ) : !hasDownloadSource() || tasks().length === 0 ? (
        <Card
          testID="me_downloads_empty_hint"
          variant="outlined"
          radius={12}
          containerColor="surfaceContainerLow"
          accessibilityLabel={emptyHintText()}
        >
          <View
            class="flex-row items-center justify-between"
            style={{
              gap: isPhone() ? 10 : 12,
              paddingHorizontal: isPhone() ? 12 : 10,
              paddingVertical: isPhone() ? 8 : 6,
            }}
          >
            <Text
              class="flex-1 font-medium truncate"
              style={{
                fontSize: isPhone() ? 11 : 10.5,
                lineHeight: 15,
                minWidth: 0,
                color: s().onSurface,
              }}
            >
              {emptyHintText()}
            </Text>
            {showEmptyAuthBtn() ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me_downloads_empty_auth_btn"
                  variant="tonal"
                  size="extraSmall"
                  label={isExpired() ? "重新登录" : "登录"}
                  accessibilityLabel={isExpired() ? "重新登录以同步下载队列" : "登录以同步下载队列"}
                  onPress={onOpenAuth}
                />
              </View>
            ) : onRefreshDownloads ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me_downloads_empty_refresh_btn"
                  variant="tonal"
                  size="extraSmall"
                  label="刷新"
                  accessibilityLabel="刷新下载队列"
                  onPress={onRefreshDownloads}
                />
              </View>
            ) : null}
          </View>
        </Card>
      ) : null}
    </>
  );
}

export interface MeWorkbenchBoardHeaderProps {
  readonly isPhone: () => boolean;
  readonly s: () => MeColorScheme;
  readonly showAllWidgets: () => boolean;
  readonly isEditing: () => boolean;
  readonly hasStore: boolean;
  readonly onToggleShuffle: () => void;
  readonly onToggleEdit: () => void;
  readonly onResetBoard: () => void;
}

export function MeWorkbenchBoardHeader(w: MeWorkbenchBoardHeaderProps) {
  return (
    <>
      <View
        accessibilityLabel="我的工作台"
        class="flex-row items-center justify-between"
        style={{ height: 24, marginTop: 4 }}
      >
        <View class="flex-row items-center gap-[6px]">
          <View
            class="w-[2.5px] h-[12px] rounded-full"
            style={{ backgroundColor: w.s().primary }}
          />
          <Text
            class="font-extrabold"
            style={{
              fontSize: w.isPhone() ? 12.5 : 13,
              lineHeight: 16,
              color: w.s().onSurface,
            }}
          >
            我的工作台
          </Text>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <Button
            testID="me_board_shuffle_toggle"
            variant={w.showAllWidgets() ? "tonal" : "outlined"}
            size="extraSmall"
            radius={999}
            label={w.showAllWidgets() ? "返回看板" : "随机换形"}
            accessibilityLabel={
              w.showAllWidgets() ? "返回看板视图" : "随机换形切换模块外观"
            }
            leadingIcon={
              <Icon
                source={ME_ICON_SVG.shuffle}
                size={13}
                color={w.showAllWidgets() ? "onSecondaryContainer" : "onSurfaceVariant"}
              />
            }
            onPress={w.onToggleShuffle}
          />
          <Button
            testID="me_board_edit_toggle"
            variant={w.isEditing() ? "filled" : "tonal"}
            size="extraSmall"
            radius={999}
            label={w.isEditing() ? "完成布局" : "定制布局"}
            accessibilityLabel={
              w.isEditing() ? "完成工作台布局定制" : "进入工作台布局定制"
            }
            leadingIcon={
              <Icon
                source={ME_ICON_SVG.tune}
                size={13}
                color={w.isEditing() ? "onPrimary" : "onSecondaryContainer"}
              />
            }
            onPress={w.onToggleEdit}
          />
        </View>
      </View>

      {w.isEditing() ? (
        <Card
          testID="me_board_edit_banner"
          variant="filled"
          radius={12}
          containerColor="secondaryContainer"
          accessibilityLabel={
            w.hasStore
              ? "工作台编辑模式提示，可切换模块显隐与快捷策略"
              : "工作台只读预览提示，未绑定本地配置"
          }
        >
          <View class="flex-row items-center justify-between gap-[8px] px-[10px] py-[6px]">
            <Text
              class="flex-1 text-[11px] leading-[15px] font-medium"
              style={{ color: w.s().onSecondaryContainer }}
            >
              {w.hasStore
                ? "编辑模式：点击模块切换显隐与外观，或使用下方快捷开关调整语言、图床与网络策略。"
                : "只读预览：当前未绑定本地配置，快捷开关暂不支持保存修改。"}
            </Text>
            <Button
              testID="me_board_reset_btn"
              variant="tonal"
              size="extraSmall"
              radius={999}
              label="恢复默认"
              accessibilityLabel="恢复工作台默认布局"
              onPress={w.onResetBoard}
            />
          </View>
        </Card>
      ) : null}
    </>
  );
}

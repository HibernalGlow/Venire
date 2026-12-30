/**
 * Extracted download/auth banners and workbench board header sections
 * for `ptilo_me_page_sections.tsx` ([V29-R178-HEL-SPLIT-PG-ME-SEC]).
 */

import { signal as readerSignal, Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  Badge,
  Button,
  Card,
  Icon,
  LinearProgressIndicator,
} from "nsh-m3";
import {
  PtiloDownloadActiveStrip,
  type MeColorScheme,
  type MeThemePalette,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../../packages/venire-ui/src/components/me";
import { PtiloReaderHost } from "../src/PtiloReaderHost";
import { downloadReaderLaunch, type ReaderLaunch } from "../src/ptilo/readerLaunch";
import { ME_ICON_SVG } from "./ptilo_me_page_parts";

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
      ? tr("me.dl_reading_wait")
      : !hasDownloadSource()
        ? isBackendUnavailable()
          ? tr("me.dl_backend_not_ready")
          : isAuthed()
            ? tr("me.dl_not_connected_authed")
            : isExpired()
              ? tr("me.dl_expired_relogin")
              : tr("me.dl_not_connected_guest")
        : tr("me.dl_empty_detail_hint");
  const showEmptyAuthBtn = () =>
    !hasDownloadSource() && !isAuthed() && !isBackendUnavailable() && Boolean(onOpenAuth);
  return (
    <>
      {launch() ? <PtiloReaderHost launch={launch()!} onClose={() => launch.set(null)} /> : null}
      {activeDownloads() > 0 || failedDownloads() > 0 || tasks().some(t => downloadReaderLaunch(t)) ? (
        <View class="flex-col gap-[4px]">
          {activeDownloads() > 0 ? (
            <View
              accessibilityLabel={tr("me.dl_active_progress_a11y", { count: activeDownloads(), pct: clampedPct() })}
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
                  accessibilityLabel={tr("me.dl_total_progress_a11y", { pct: clampedPct() })}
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
          accessibilityLabel={tr("me.downloads_read_failed", { error: downloadQueueError })}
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
              {tr("me.dl_read_failed_retry", { error: downloadQueueError })}
            </Text>
            {onRetryAllFailedDownloads || onRefreshDownloads ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me_downloads_error_retry_btn"
                  variant="tonal"
                  size="extraSmall"
                  label={tr("common.retry")}
                  accessibilityLabel={tr("me.dl_retry_a11y")}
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
                  label={tr(isExpired() ? "me.sign_in_again" : "me.dl_sign_in")}
                  accessibilityLabel={tr(isExpired() ? "me.dl_relogin_sync_a11y" : "me.dl_login_sync_a11y")}
                  onPress={onOpenAuth}
                />
              </View>
            ) : onRefreshDownloads ? (
              <View style={{ flexShrink: 0 }}>
                <Button
                  testID="me_downloads_empty_refresh_btn"
                  variant="tonal"
                  size="extraSmall"
                  label={tr("common.refresh")}
                  accessibilityLabel={tr("me.dl_refresh_a11y")}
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
        accessibilityLabel={tr("me.workbench_title")}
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
            {tr("me.workbench_title")}
          </Text>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <Button
            testID="me_board_shuffle_toggle"
            variant={w.showAllWidgets() ? "tonal" : "outlined"}
            size="extraSmall"
            radius={999}
            label={tr(w.showAllWidgets() ? "me.board_return" : "me.board_shuffle")}
            accessibilityLabel={
              tr(w.showAllWidgets() ? "me.board_return_a11y" : "me.board_shuffle_a11y")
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
            label={tr(w.isEditing() ? "me.board_done" : "me.board_customize")}
            accessibilityLabel={
              tr(w.isEditing() ? "me.board_done_a11y" : "me.board_customize_a11y")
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
              ? tr("me.board_edit_banner_saved_a11y")
              : tr("me.board_edit_banner_readonly_a11y")
          }
        >
          <View class="flex-row items-center justify-between gap-[8px] px-[10px] py-[6px]">
            <Text
              class="flex-1 text-[11px] leading-[15px] font-medium"
              style={{ color: w.s().onSecondaryContainer }}
            >
              {w.hasStore
                ? tr("me.board_edit_prefix_saved")
                : tr("me.board_edit_prefix_readonly")}
            </Text>
            <Button
              testID="me_board_reset_btn"
              variant="tonal"
              size="extraSmall"
              radius={999}
              label={tr("me.board_reset_default")}
              accessibilityLabel={tr("me.board_reset_default_a11y")}
              onPress={w.onResetBoard}
            />
          </View>
        </Card>
      ) : null}
    </>
  );
}

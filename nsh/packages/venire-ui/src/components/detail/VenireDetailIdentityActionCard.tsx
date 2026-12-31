/**
 * Atomic `VenireDetailIdentityActionCard` component.
 * Ported 1:1 from `PtiloDetailIdentityActionCard` in
 * `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart`
 * (including commit `6875e9883`: Pixiv artist jump button, Series pill,
 * WatchLater, OpenInBrowser, and standalone Translate action pill).
 *
 * Upgraded for `[V28-CORE-DETAIL-R3]`:
 * - Migrated Follow & Translate action buttons to `nsh-m3@0.3.3` `Button` + `Icon` (`TAG`).
 * - Hardened narrow-screen truncation & flexShrink guards on title badges, avatar,
 *   series pill, Pixiv jump button, and Follow button.
 */

import { signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Icon } from "nsh-m3";
import { PICTURE_IN_PICTURE } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireReactionInlineRow, type ReactionController } from "../reactions";
import { DetailGlyph } from "./DetailGlyph";
import { VenireDetailBentoSurface } from "./VenireDetailBentoSurface";
import {
  detailHeartBounceScale,
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
} from "./detail_tokens";

export interface VenireDetailIdentityActionCardProps {
  readonly title: string;
  readonly artistName: string;
  readonly artistHandle?: string;
  readonly artistInitial: string;
  readonly artistAccentHex?: string;
  readonly sourceLabel?: string;
  readonly seriesTitle?: string;
  readonly pixivUserId?: string;
  readonly isBookmarked: () => boolean;
  readonly isFollowed: () => boolean;
  readonly isKept?: () => boolean;
  readonly isWatchLater?: () => boolean;
  readonly isTranslated?: () => boolean;
  /** Optional 0..1 heart bounce interpolation for motion keyframe capture. */
  readonly heartBounceProgress?: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onToggleBookmark: () => void;
  readonly comic?: boolean;
  readonly onToggleFollow: () => void;
  readonly onToggleKeep?: () => void;
  readonly onToggleWatchLater?: () => void;
  readonly onOpenSeries?: () => void;
  readonly onPopDetail?: () => void;
  readonly onOpenBubbleArtist?: () => void;
  readonly onOpenPixivArtist?: () => void;
  readonly onOpenInBrowser?: () => void;
  readonly onToggleTranslate?: () => void;
  readonly onDownload?: () => void;
  readonly downloadState?: () => "idle" | "pending" | "ready" | "failed";
  readonly onOpenReader?: () => void;
  readonly artworkId?: string;
  readonly reactionController?: ReactionController;
}

export function VenireDetailIdentityActionCard(
  props: VenireDetailIdentityActionCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().isEnergy ? "energy" : "calm_m3e");
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
  const accent = () => props.artistAccentHex ?? scheme().primary;
  const localKept = signal(false);
  const localWatchLater = signal(false);
  const localTranslated = signal(false);
  const localStarred = signal(false);
  const localReviewNote = signal("");
  const reviewComposerOpen = signal(false);

  const reactionSubjectKey = () => props.artworkId?.trim() || props.title;
  const reactionKept = () =>
    props.reactionController
      ? props.reactionController.subjectState("artwork", reactionSubjectKey()).isKept
      : false;
  const kept = () => (props.isKept ? props.isKept() : localKept()) || reactionKept();
  const watchLater = () => (props.isWatchLater ? props.isWatchLater() : localWatchLater());
  const translated = () => (props.isTranslated ? props.isTranslated() : localTranslated());

  const handleToggleKeep = () => {
    const nextKept = !kept();
    if (!props.isKept) localKept.set(nextKept);
    props.reactionController?.toggleExplicitKeep(reactionSubjectKey(), nextKept);
    props.onToggleKeep?.();
  };
  const handleToggleWatchLater = () => {
    if (!props.isWatchLater) localWatchLater.set(!localWatchLater());
    props.onToggleWatchLater?.();
  };
  const handleToggleTranslate = () => {
    if (!props.isTranslated) localTranslated.set(!localTranslated());
    props.onToggleTranslate?.();
  };
  const heartScale = () =>
    props.heartBounceProgress
      ? detailHeartBounceScale(props.heartBounceProgress())
      : 1.0;

  const connectedActionIds = () => {
    const ids: ("download" | "bookmark" | "watchLater" | "keep" | "reader" | "bubble" | "openBrowser")[] = [];
    if (props.onDownload) ids.push("download");
    ids.push("bookmark", "watchLater", "keep", "reader");
    if (props.onPopDetail) ids.push("bubble");
    if (props.onOpenInBrowser) ids.push("openBrowser");
    return ids;
  };

  const connectedSlotRadii = (index: number, total: number, selected: boolean) => {
    if (selected) {
      return {
        borderTopLeftRadius: 999,
        borderBottomLeftRadius: 999,
        borderTopRightRadius: 999,
        borderBottomRightRadius: 999,
      };
    }
    const isFirst = index === 0;
    const isLast = index === total - 1;
    return {
      borderTopLeftRadius: isFirst ? 19 : 6,
      borderBottomLeftRadius: isFirst ? 19 : 6,
      borderTopRightRadius: isLast ? 19 : 6,
      borderBottomRightRadius: isLast ? 19 : 6,
    };
  };

  return (
    <VenireDetailBentoSurface
      variant="hero"
      padding={12}
      isDark={props.isDark}
      themeMode={mode}
    >
      <View class="flex-row flex-wrap items-center gap-[8px]">
        <Text class="text-[17px] leading-[23px] font-extrabold"
          style={{ color: scheme().onSurface, maxWidth: "100%" }}>
          {props.title}
        </Text>
        <View
          accessibilityLabel={tr("detail.artist_label", {name: props.artistName})}
          onPress={props.onOpenBubbleArtist ?? props.onOpenPixivArtist}
          class="flex-row items-center gap-[6px] pr-[8px] pl-[4px] py-[4px] rounded-full"
          style={{backgroundColor: scheme().surfaceContainer, maxWidth: "100%"}}>
          <View class="w-[26px] h-[26px] rounded-full items-center justify-center"
            style={{
              backgroundColor: detailHexAlpha(accent(), props.isDark() ? 0.28 : 0.16),
              borderWidth: 1, borderColor: detailHexAlpha(accent(), 0.55), flexShrink: 0,
            }}>
            <Text class="text-[12px] leading-[14px] font-extrabold" style={{color: scheme().primary}}>
              {props.artistInitial}
            </Text>
          </View>
          <Text class="text-[13px] leading-[17px] font-bold truncate"
            style={{color: scheme().primary, flexShrink: 1}}>
            {props.artistName}
          </Text>
          {props.onOpenPixivArtist ? (
            <DetailGlyph name="chevronRight" size={14} color={() => scheme().onSurfaceVariant} />
          ) : null}
        </View>

        <View
          accessibilityLabel={props.comic ? (props.isFollowed() ? "取消追更" : "追更") : (props.isFollowed() ? "取消关注画师" : "关注画师")}
          accessibilityState={{ selected: props.isFollowed() }}
          style={{ flexShrink: 0 }}
        >
          <Button
            variant={props.isFollowed() ? "tonal" : "filled"}
            size="small"
            shape={props.isFollowed() ? "square" : "round"}
            radius={props.isFollowed() ? 10 : 999}
            testID={props.comic ? "rossi-follow-comic" : undefined}
            label={props.comic ? (props.isFollowed() ? "已追更" : "追更") : props.isFollowed() ? tr("detail.following") : "+ " + tr("detail.follow")}
            onPress={props.onToggleFollow}
          />
        </View>
      </View>

      {/* Series pill (matches `ptilo_illust_series_btn`, clamped truncation) */}
      {props.seriesTitle && props.seriesTitle.trim().length > 0 ? (
        <View class="mt-[8px] flex-row">
          <View
            accessibilityLabel={`打开系列《${props.seriesTitle.trim()}》`}
            onPress={() => props.onOpenSeries?.()}
            class="px-[11px] py-[6px] rounded-full flex-row items-center gap-[5px]"
            style={{ cursor: "pointer",
              backgroundColor: detailHexAlpha(scheme().secondaryContainer, 0.85),
              maxWidth: "100%",
              overflow: "hidden",
            }}
          >
            <View style={{ flexShrink: 0 }}>
              <DetailGlyph
                name="openBook"
                size={14}
                color={() => scheme().onSecondaryContainer}
              />
            </View>
            <Text
              class="text-[12px] leading-[16px] font-bold truncate"
              style={{ color: scheme().onSecondaryContainer, flexShrink: 1, minWidth: 0 }}
            >
              {`系列 · 《${props.seriesTitle.trim()}》`}
            </Text>
            <View style={{ flexShrink: 0 }}>
              <DetailGlyph
                name="chevronRight"
                size={14}
                color={() => scheme().onSecondaryContainer}
              />
            </View>
          </View>
        </View>
      ) : null}

      {props.onDownload && props.downloadState && props.downloadState() !== "idle" ? (
        <Text class="mt-[6px] text-[12px]" style={{color: props.downloadState() === "failed" ? scheme().error : scheme().primary}}>
          {props.downloadState() === "pending" ? tr("detail.downloading_original")
            : props.downloadState() === "ready" ? tr("detail.saved") : tr("detail.save_failed")}
        </Text>
      ) : null}

      {/* ConnectedButtonGroup (Download · Bookmark · WatchLater · Keep · Reader · External)
          + Connected Translate Split Pill (`文A | ∨`) + Rating Star (`☆`) + `+ 添加评价` */}
      <View class="mt-[10px] flex-row flex-wrap items-center gap-[8px]">
        <View
          testID="detail-action-connected-group"
          class="flex-row items-center gap-[2px] p-[2px]"
          style={{
            borderRadius: 21,
            backgroundColor: scheme().surfaceContainer,
          }}
        >
          {connectedActionIds().map((actionId, idx) => {
            const total = connectedActionIds().length;
            if (actionId === "bubble") {
              return <View testID="detail-action-pop-bubble" role="button" focusable
                accessibilityLabel={tr("detail.pop_bubble")} tooltip={tr("detail.pop_bubble")}
                class="w-[38px] h-[38px] items-center justify-center" onPress={props.onPopDetail}
                style={{...connectedSlotRadii(idx,total,false),backgroundColor:scheme().surfaceContainerHigh}}>
                <Icon source={PICTURE_IN_PICTURE} size={18} color="onSurfaceVariant" />
              </View>;
            }
            if (actionId === "download") {
              const ready = props.downloadState?.() === "ready";
              return (
                <View
                  testID="detail-action-download-btn"
                  accessibilityLabel={tr("detail.download_work")}
                  disabled={props.downloadState?.() === "pending"}
                  onPress={props.onDownload}
                  class="w-[38px] h-[38px] items-center justify-center"
                  style={{
                    cursor: "pointer",
                    flexShrink: 0,
                    ...connectedSlotRadii(idx, total, ready),
                    backgroundColor: ready
                      ? scheme().secondaryContainer
                      : scheme().surfaceContainerHigh,
                  }}
                >
                  <DetailGlyph
                    name="download"
                    size={17}
                    color={() => (ready ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                  />
                </View>
              );
            }
            if (actionId === "bookmark") {
              const selected = props.isBookmarked();
              return (
                <View
                  testID="detail-action-bookmark-btn"
                  accessibilityLabel={selected ? "取消收藏" : "收藏作品"}
                  accessibilityState={{ selected }}
                  onPress={props.onToggleBookmark}
                  class="w-[38px] h-[38px] items-center justify-center"
                  style={{
                    cursor: "pointer",
                    flexShrink: 0,
                    ...connectedSlotRadii(idx, total, selected),
                    backgroundColor: selected
                      ? scheme().secondaryContainer
                      : scheme().surfaceContainerHigh,
                  }}
                >
                  <View style={{ transform: [{ scale: heartScale() }] }}>
                    <DetailGlyph
                      name={selected ? "heartFilled" : "heart"}
                      size={17}
                      color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                    />
                  </View>
                </View>
              );
            }
            if (actionId === "watchLater") {
              const selected = watchLater();
              return (
                <View
                  testID="detail-action-watch-later-btn"
                  accessibilityLabel={selected ? "从稍后查看移除" : "加入稍后查看"}
                  accessibilityState={{ selected }}
                  onPress={handleToggleWatchLater}
                  class="w-[38px] h-[38px] items-center justify-center"
                  style={{
                    cursor: "pointer",
                    flexShrink: 0,
                    ...connectedSlotRadii(idx, total, selected),
                    backgroundColor: selected
                      ? scheme().secondaryContainer
                      : scheme().surfaceContainerHigh,
                  }}
                >
                  <DetailGlyph
                    name="clock"
                    size={17}
                    color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                  />
                </View>
              );
            }
            if (actionId === "keep") {
              const selected = kept();
              return (
                <View
                  testID="detail-action-keep-btn"
                  accessibilityLabel={selected ? "取消保留" : "保留作品"}
                  accessibilityState={{ selected }}
                  onPress={handleToggleKeep}
                  class="w-[38px] h-[38px] items-center justify-center"
                  style={{
                    cursor: "pointer",
                    flexShrink: 0,
                    ...connectedSlotRadii(idx, total, selected),
                    backgroundColor: selected
                      ? scheme().secondaryContainer
                      : scheme().surfaceContainerHigh,
                  }}
                >
                  <DetailGlyph
                    name={selected ? "bookmarkFilled" : "bookmark"}
                    size={17}
                    color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                  />
                </View>
              );
            }
            if (actionId === "reader") {
              return (
                <View
                  testID="detail-action-reader-btn"
                  accessibilityLabel="在阅读器中打开"
                  onPress={() => props.onOpenReader?.()}
                  class="w-[38px] h-[38px] items-center justify-center"
                  style={{
                    cursor: "pointer",
                    flexShrink: 0,
                    ...connectedSlotRadii(idx, total, false),
                    backgroundColor: scheme().surfaceContainerHigh,
                  }}
                >
                  <DetailGlyph
                    name="openBook"
                    size={17}
                    color={() => scheme().onSurfaceVariant}
                  />
                </View>
              );
            }
            return (
              <View
                testID="detail-action-external-btn"
                accessibilityLabel="在浏览器中打开"
                onPress={() => props.onOpenInBrowser?.()}
                class="w-[38px] h-[38px] items-center justify-center"
                style={{
                  cursor: "pointer",
                  flexShrink: 0,
                  ...connectedSlotRadii(idx, total, false),
                  backgroundColor: scheme().surfaceContainerHigh,
                }}
              >
                <DetailGlyph
                  name="openExternal"
                  size={16}
                  color={() => scheme().onSurfaceVariant}
                />
              </View>
            );
          })}
        </View>

        {/* Connected Split Button for Translate (`文A | ∨`, 1:1 with Flutter baseline) */}
        <View
          testID="detail-action-translate-split"
          class="flex-row items-center gap-[2px]"
          style={{ flexShrink: 0 }}
        >
          <View
            testID="detail-action-translate-btn"
            accessibilityLabel={translated() ? "切换为原文" : "翻译作品信息"}
            accessibilityState={{ selected: translated() }}
            onPress={handleToggleTranslate}
            class="h-[38px] px-[12px] items-center justify-center"
            style={{
              cursor: "pointer",
              borderTopLeftRadius: 19,
              borderBottomLeftRadius: 19,
              borderTopRightRadius: 6,
              borderBottomRightRadius: 6,
              backgroundColor: translated()
                ? scheme().primaryContainer
                : scheme().secondaryContainer,
            }}
          >
            <DetailGlyph
              name="translate"
              size={16}
              color={() =>
                translated() ? scheme().onPrimaryContainer : scheme().onSecondaryContainer
              }
            />
          </View>
          <View
            testID="detail-action-translate-menu"
            accessibilityLabel="翻译选项"
            onPress={handleToggleTranslate}
            class="w-[32px] h-[38px] items-center justify-center"
            style={{
              cursor: "pointer",
              borderTopLeftRadius: 6,
              borderBottomLeftRadius: 6,
              borderTopRightRadius: 19,
              borderBottomRightRadius: 19,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="chevronDown"
              size={14}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>

        {/* Rating Star Badge (`☆`) + `+ 添加评价` Radial Wheel (Crux-backed Keep upgrade) */}
        {props.reactionController ? (
          <VenireReactionInlineRow
            controller={props.reactionController}
            subject="artwork"
            subjectKey={reactionSubjectKey()}
            isDark={props.isDark}
          />
        ) : (
          <>
            <View
              testID="detail-action-star-btn"
              accessibilityLabel={localStarred() ? "取消精选评分" : "标记精选评分"}
              accessibilityState={{ selected: localStarred() }}
              onPress={() => localStarred.update((v) => !v)}
              class="w-[36px] h-[36px] items-center justify-center"
              style={{
                cursor: "pointer",
                flexShrink: 0,
                borderRadius: localStarred() ? 999 : 12,
                backgroundColor: localStarred()
                  ? scheme().tertiaryContainer
                  : scheme().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: detailHexAlpha(scheme().outlineVariant, props.isDark() ? 0.36 : 0.24),
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  color: localStarred() ? scheme().onTertiaryContainer : scheme().onSurfaceVariant,
                }}
              >
                {localStarred() ? "★" : "☆"}
              </Text>
            </View>

            <View
              testID="detail-action-add-review-btn"
              accessibilityLabel={localReviewNote() ? `已添加评价：${localReviewNote()}` : "添加评价"}
              onPress={() => reviewComposerOpen.update((v) => !v)}
              class="h-[34px] px-[12px] rounded-full flex-row items-center justify-center gap-[4px]"
              style={{
                cursor: "pointer",
                flexShrink: 0,
                backgroundColor: localReviewNote()
                  ? scheme().secondaryContainer
                  : scheme().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: detailHexAlpha(scheme().outlineVariant, props.isDark() ? 0.32 : 0.2),
              }}
            >
              <Text
                class="text-[12px] font-semibold"
                style={{
                  color: localReviewNote()
                    ? scheme().onSecondaryContainer
                    : scheme().onSurfaceVariant,
                }}
              >
                {localReviewNote() ? `✓ ${localReviewNote()}` : "+ 添加评价"}
              </Text>
            </View>
          </>
        )}
      </View>

      {!props.reactionController && reviewComposerOpen() ? (
        <View
          class="mt-[8px] flex-row flex-wrap items-center gap-[6px]"
          style={{
            padding: 8,
            borderRadius: 12,
            backgroundColor: scheme().surfaceContainer,
          }}
        >
          {["神作", "构图佳", "配色舒服", "待临摹"].map((preset) => (
            <View
              onPress={() => {
                localReviewNote.set(localReviewNote() === preset ? "" : preset);
                reviewComposerOpen.set(false);
              }}
              class="px-[10px] py-[4px] rounded-full"
              style={{
                cursor: "pointer",
                backgroundColor:
                  localReviewNote() === preset
                    ? scheme().primaryContainer
                    : scheme().surfaceContainerHigh,
              }}
            >
              <Text
                class="text-[11px] font-semibold"
                style={{
                  color:
                    localReviewNote() === preset
                      ? scheme().onPrimaryContainer
                      : scheme().onSurface,
                }}
              >
                {preset}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </VenireDetailBentoSurface>
  );
}

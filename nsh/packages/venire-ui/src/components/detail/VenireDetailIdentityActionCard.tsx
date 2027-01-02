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

import { computed, createMotion, Overlay, Scroll, signal, Text, View, windowSize, type Point } from "nsh";
import {DetailDownloadFeedback, PtiloDetailDownloadButtonIcon} from "./ptilo_detail_download_feedback";
import { PtiloPixivJumpButton } from "./ptilo_artist_platform_identities";
import { DetailTranslationMenu } from "./DetailTranslationMenu";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Icon } from "nsh-m3";
import { identityActionMetrics } from "./detail_action_metrics";
import { OPEN_WITH, MORE_HORIZ, PICTURE_IN_PICTURE } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireMotionRole } from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import { VenireReactionInlineRow, type ReactionController } from "../reactions";
import { DetailGlyph } from "./DetailGlyph";
import { VenireDetailBentoSurface } from "./VenireDetailBentoSurface";
import {
  detailHeartBounceScale,
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
} from "./detail_tokens";

export interface VenireDetailIdentityActionCardProps {
  readonly showHeader?: () => boolean;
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
  readonly translation?: import("./detail_translation").DetailTranslation;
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
  readonly onArtworkDrag?:()=>void;
  readonly downloadFeedback?:import("./ptilo_detail_download_feedback").DownloadFeedback;
  readonly downloadState?: () => "idle" | "pending" | "ready" | "failed";
  readonly onOpenReader?: () => void;
  readonly artworkId?: string;
  readonly reactionController?: ReactionController;
}

export function VenireDetailIdentityActionCard(
  props: VenireDetailIdentityActionCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().mode);
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, props.isDark(), theme().amoledBlack);
  const accent = () => props.artistAccentHex ?? scheme().primary;
  const actionWidth = signal(320);
  let dragArmed = false;
  const height = () => metrics().height;
  const iconSize = () => height() >= 42 ? 18 : 16;
  const heart = createMotion();
  const motion = useVenireMotionRole("microEffect");
  const bookmark = () => {
    if (!props.isBookmarked() && motion().enableSpatialTransform && !props.heartBounceProgress) {
      void heart.play({duration:motion().durationMs,keyframes:[
        {offset:0,scale:1},{offset:0.2,scale:0.8},{offset:0.6,scale:1.24},{offset:1,scale:1},
      ]});
    }
    props.onToggleBookmark();
  };
  const translationMenu = signal<Point|null>(null);
  const showTranslationMenu = (e: {pagePosition: Point}) => {
    if (props.translation) translationMenu.set(e.pagePosition);
    else props.onToggleTranslate?.();
  };
  const hideTranslationMenu = () => translationMenu.set(null);
  const keepAnchor = signal<import("nsh").Point | null>(null);
  const reactionSubjectKey = computed(() => props.reactionController?.artworkKey?.(props.artworkId ?? "")
    ?? props.artworkId?.trim() ?? "");
  const reactionKept = () =>
    props.reactionController
      ? props.reactionController.subjectState("artwork", reactionSubjectKey()).isKept
      : false;
  const kept = () => props.isKept ? props.isKept() : props.reactionController ? reactionKept() : false;
  const watchLater = () => (props.isWatchLater ? props.isWatchLater() : false);
  const translated = () => (props.isTranslated ? props.isTranslated() : false);

  const handleToggleKeep = () => {
    const nextKept = !kept();
    if (!props.onToggleKeep) props.reactionController?.toggleExplicitKeep(reactionSubjectKey(), nextKept);
    props.onToggleKeep?.();
  };
  const handleToggleWatchLater = () => {
    props.onToggleWatchLater?.();
  };
  const handleToggleTranslate = (event: {pagePosition: Point}) => {
    if (props.translation?.mode() === "originalOnly") return showTranslationMenu(event);
    props.onToggleTranslate?.();
  };
  const heartScale = () =>
    props.heartBounceProgress
      ? detailHeartBounceScale(props.heartBounceProgress())
      : 1.0;

  const connectedActionIds = () => {
    const ids: ("download" | "bookmark" | "watchLater" | "keep" | "reader" | "bubble" | "openBrowser")[] = [];
    if (props.onDownload) ids.push("download");
    ids.push("bookmark");
    if (props.onToggleWatchLater) ids.push("watchLater");
    if (props.onToggleKeep || props.reactionController) ids.push("keep");
    if (props.onOpenReader) ids.push("reader");
    if (props.onPopDetail) ids.push("bubble");
    if (props.onOpenInBrowser) ids.push("openBrowser");
    return ids;
  };

  const actions = computed(connectedActionIds);
  const metrics = computed(() => identityActionMetrics(actionWidth(), actions().length));
  const moreAnchor = signal<Point|null>(null);
  const hideMore = () => moreAnchor.set(null);
  const overflowOption = (id: ReturnType<typeof connectedActionIds>[number]) => {
    switch (id) {
      case "watchLater": return {label:tr(watchLater() ? "detail.remove_later" : "detail.watch_later"), selected:watchLater(), run:handleToggleWatchLater};
      case "keep": return {label:tr(kept() ? "detail.unkeep" : "detail.keep"), selected:kept(), run:handleToggleKeep};
      case "bookmark": return {label:tr(props.isBookmarked() ? "detail.unbookmark" : "detail.bookmark"), selected:props.isBookmarked(), run:bookmark};
      case "bubble": return {label:tr("detail.pop_bubble"), run:props.onPopDetail};
      case "reader": return {label:tr("detail.open_reader"), run:props.onOpenReader};
      case "openBrowser": return {label:tr("detail.open_source_link"), run:props.onOpenInBrowser};
      case "download": return {label:tr("detail.download_work"), run:props.onDownload};
    }
  };

  return (
    <VenireDetailBentoSurface
      variant="hero"
      padding={12}
      isDark={props.isDark}
      themeMode={mode}
    >
      {props.showHeader?.() !== false ? (
      <View testID="detail-identity-header" class="flex-row flex-wrap items-center gap-[8px]">
        <Text class="text-[16px] leading-[24px] font-extrabold line-clamp-2"
          style={{ color: scheme().onSurface, maxWidth: "100%", textOverflow:"ellipsis" }}>
          {props.title}
        </Text>
        <View testID="ptilo_detail_author_follow_cluster" class="flex-row items-center gap-[6px]"
          style={{maxWidth:"100%",minWidth:0}}>
        <View
          accessibilityLabel={tr("detail.artist_label", {name: props.artistName})}
          onPress={props.onOpenBubbleArtist ?? props.onOpenPixivArtist}
          class="flex-row items-center gap-[6px] pr-[8px] pl-[4px] py-[4px] rounded-full"
          style={{backgroundColor: scheme().surfaceContainer, flexShrink:1, minWidth:0}}>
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
            style={{color: scheme().primary, flexShrink: 1, minWidth:0}}>
            {props.artistName}
          </Text>
        </View>
        {props.onOpenPixivArtist ? (
          <PtiloPixivJumpButton compact pixivUserId={props.pixivUserId} onPress={props.onOpenPixivArtist}/>
        ) : null}

        <View
          accessibilityLabel={tr(props.comic ? (props.isFollowed() ? "detail.comic_unfollow" : "detail.comic_follow")
            : (props.isFollowed() ? "detail.unfollow_artist" : "detail.follow_artist"))}
          accessibilityState={{ selected: props.isFollowed() }}
          style={{ flexShrink: 0 }}
        >
          <Button
            variant={props.isFollowed() ? "tonal" : "filled"}
            size="small"
            shape={props.isFollowed() ? "square" : "round"}
            radius={props.isFollowed() ? 10 : 999}
            testID={props.comic ? "rossi-follow-comic" : undefined}
            label={props.comic ? tr(props.isFollowed() ? "detail.comic_following" : "detail.comic_follow") : props.isFollowed() ? tr("detail.following") : "+ " + tr("detail.follow")}
            onPress={props.onToggleFollow}
          />
        </View>
        </View>

      {/* Series pill (matches `ptilo_illust_series_btn`, clamped truncation) */}
      {props.seriesTitle && props.seriesTitle.trim().length > 0 ? (
        <View class="flex-row" style={{maxWidth:"100%"}}>
          <View
            accessibilityLabel={tr("detail.open_series_title",{title:props.seriesTitle.trim()})}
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
              {tr("detail.card_series_title",{title:props.seriesTitle.trim()})}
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

      </View>
      ) : null}
      {/* ConnectedButtonGroup (Download · Bookmark · WatchLater · Keep · Reader · External)
          + Connected Translate Split Pill (`文A | ∨`) + Rating Star (`☆`) + `+ 添加评价` */}
      <View class="flex-row flex-wrap items-center gap-[8px]" style={{marginTop:props.showHeader?.() === false ? 0 : 10}}
        onLayout={e => { if (e.bounds.size.width > 0) actionWidth.set(e.bounds.size.width); }}>
        <VenireSuperellipseConnectedGroup
          testID="detail-action-connected-group"
          containerStyle={{maxWidth:"100%"}}
          perItemContours
          spacing={2}
        >
          {actions().slice(0,metrics().visible).map((actionId, idx) => {
            const total = metrics().visible + Number(metrics().overflow);
            if (actionId === "bubble") {
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-pop-bubble"
                  label=""
                  accessibilityLabel={tr("detail.pop_bubble")}
                  leadingIcon={<Icon source={PICTURE_IN_PICTURE} size={18} color="onSurfaceVariant" />}
                  onPress={props.onPopDetail}
                />
              );
            }
            if (actionId === "download") {
              const ready = props.downloadState?.() === "ready" || props.downloadState?.() === "pending";
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-download-btn"
                  label=""
                  accessibilityLabel={tr("detail.download_work")}
                  selected={ready}
                  disabled={props.downloadState?.() === "pending"}
                  leadingIcon={<PtiloDetailDownloadButtonIcon state={props.downloadState} size={iconSize()}
                    progress={props.downloadFeedback?.task()?.progress}/>}
                  onPress={props.onDownload}
                />
              );
            }
            if (actionId === "bookmark") {
              const selected = props.isBookmarked();
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-bookmark-btn"
                  label=""
                  accessibilityLabel={tr(selected ? "detail.unbookmark" : "detail.bookmark")}
                  selected={selected}
                  leadingIcon={
                    <View style={{ transform: [{ scale: props.heartBounceProgress ? heartScale() : heart.scale }] }}>
                      <DetailGlyph
                        name={selected ? "heartFilled" : "heart"}
                        size={iconSize()}
                        color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                      />
                    </View>
                  }
                  onPress={bookmark}
                />
              );
            }
            if (actionId === "watchLater") {
              const selected = watchLater();
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-watch-later-btn"
                  label=""
                  accessibilityLabel={tr(selected ? "detail.remove_later" : "detail.watch_later")}
                  selected={selected}
                  leadingIcon={
                    <DetailGlyph
                      name="clock"
                      size={iconSize()}
                      color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                    />
                  }
                  onPress={handleToggleWatchLater}
                />
              );
            }
            if (actionId === "keep") {
              const selected = kept();
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-keep-btn"
                  label=""
                  accessibilityLabel={tr(selected ? "detail.unkeep" : "detail.keep")}
                  selected={selected}
                  leadingIcon={
                    <DetailGlyph
                      name={selected ? "bookmarkFilled" : "bookmark"}
                      size={iconSize()}
                      color={() => (selected ? scheme().onSecondaryContainer : scheme().onSurfaceVariant)}
                    />
                  }
                  onPress={handleToggleKeep}
                  onLongPress={props.reactionController ? e => keepAnchor.set({
                    x: e.pagePosition.x - e.position.x + (iconSize()+20)/2, y: e.pagePosition.y - e.position.y + height()/2,
                  }) : undefined}
                />
              );
            }
            if (actionId === "reader") {
              return (
                <VenireSuperellipseConnectedItem
                  index={idx}
                  count={total}
                  size={height()}
                  outerRadius={height()/2}
                  testID="detail-action-reader-btn"
                  label=""
                  accessibilityLabel={tr("detail.open_reader")}
                  leadingIcon={
                    <DetailGlyph
                      name="openBook"
                      size={iconSize()}
                      color={() => scheme().onSurfaceVariant}
                    />
                  }
                  onPress={() => props.onOpenReader?.()}
                />
              );
            }
            return (
              <VenireSuperellipseConnectedItem
                index={idx}
                count={total}
                size={height()}
                outerRadius={height()/2}
                testID="detail-action-external-btn"
                label=""
                accessibilityLabel={tr("detail.open_source_link")}
                leadingIcon={
                  <DetailGlyph
                    name="openExternal"
                    size={16}
                    color={() => scheme().onSurfaceVariant}
                  />
                }
                onPress={() => props.onOpenInBrowser?.()}
              />
            );
          })}
          {metrics().overflow ? (
            <VenireSuperellipseConnectedItem index={metrics().visible} count={metrics().visible+1}
              size={height()} testID="detail-action-more" label="" accessibilityLabel={tr("detail.more")}
              leadingIcon={<Icon source={MORE_HORIZ} size={iconSize()} color="onSurfaceVariant"/>}
              onPress={e => moreAnchor.set(e.pagePosition)} />
          ) : null}
        </VenireSuperellipseConnectedGroup>
        {metrics().overflow && moreAnchor() ? (
          <Overlay anchor={moreAnchor()} align="end" margin={8} offset={12}
            onCancel={hideMore} onPressOutside={hideMore}>
            <Scroll style={{maxHeight:windowSize().height-24, minWidth:160, padding:6,
              borderRadius:16, backgroundColor:scheme().surfaceContainerHigh}}>
              {actions().slice(metrics().visible).map(id => {
                const option = overflowOption(id);
                return <Button variant={option.selected ? "tonal" : "text"} label={option.label}
                  testID={`detail-action-more-${id}`} accessibilityState={{selected:!!option.selected}}
                  onPress={() => { hideMore(); option.run?.(); }} />;
              })}
            </Scroll>
          </Overlay>
        ) : null}

        {/* Connected Split Button for Translate (`文A | ∨`, 1:1 with Flutter baseline) */}
        <VenireSuperellipseConnectedGroup
          testID="detail-action-translate-split"
          perItemContours
          spacing={2}
        >
          <VenireSuperellipseConnectedItem
            index={0}
            count={2}
            size={height()}
            outerRadius={height()/2}
            testID="detail-action-translate-btn"
            label=""
            accessibilityLabel={tr(props.translation?.busy() ? "detail.translate_busy" : translated() ? "detail.translate_original" : "detail.translate_content_a11y")}
            selected={translated()}
            leadingIcon={
              <DetailGlyph
                name="translate"
                size={16}
                color={() =>
                  translated() ? scheme().onPrimaryContainer : scheme().onSecondaryContainer
                }
              />
            }
            disabled={props.translation?.busy()}
            onLongPress={showTranslationMenu}
            onContextMenu={showTranslationMenu}
            onPress={handleToggleTranslate}
          />
          <VenireSuperellipseConnectedItem
            index={1}
            count={2}
            size={height()}
            outerRadius={height()/2}
            testID="detail-action-translate-menu"
            label=""
            accessibilityLabel={tr("detail.translate_tags_desc_a11y")}
            leadingIcon={
              <DetailGlyph
                name="chevronDown"
                size={14}
                color={() => scheme().onSurfaceVariant}
              />
            }
            onPress={showTranslationMenu}
          />
        </VenireSuperellipseConnectedGroup>
        {props.translation?.busy() ? <Text style={{color:scheme().primary}}>{tr("detail.translate_busy")}</Text> : null}
        {props.translation?.failed() ? <Button variant="text" size="small" label={tr("detail.translate_partial")}
          onPress={props.translation.retry}/> : null}
        {props.translation && translationMenu() ? (
          <Overlay anchor={translationMenu()} margin={10} offset={18} align="end"
            onCancel={hideTranslationMenu} onPressOutside={hideTranslationMenu}
            style={{width: Math.min(windowSize().width - 20,344)}}>
            <Scroll style={{maxHeight:Math.min(520,windowSize().height-32),borderRadius:18,
              backgroundColor:scheme().surfaceContainerHigh}}>
              <DetailTranslationMenu translation={props.translation} close={hideTranslationMenu}/>
            </Scroll>
          </Overlay>
        ) : null}

        {props.onArtworkDrag ? (
          <View testID="detail-drag-out" accessibilityLabel={tr("detail.drag_export")}
            class="flex-row items-center rounded-full px-[10px] gap-[4px]"
            style={{height:height(),backgroundColor:scheme().surfaceContainerHigh, cursor:"grab"}}
            onTouchStart={()=>{ dragArmed = true; }}
            onTouchMove={()=>{
              if (!dragArmed) return;
              dragArmed = false;
              props.onArtworkDrag?.();
            }}
            onTouchEnd={()=>{dragArmed = false;}} onTouchCancel={()=>{dragArmed = false;}}>
            <Icon source={OPEN_WITH} size={iconSize()} color="onSurfaceVariant"/>
            <Text style={{color:scheme().onSurfaceVariant,fontSize:12}}>{tr("detail.drag_export")}</Text>
          </View>
        ) : null}
        {/* Rating Star Badge (`☆`) + `+ 添加评价` Radial Wheel (Crux-backed Keep upgrade) */}
        {props.reactionController ? (
          <VenireReactionInlineRow
            controller={props.reactionController}
            subject="artwork"
            subjectKey={reactionSubjectKey()}
            keepAnchor={keepAnchor}
            isDark={props.isDark}
          />
        ) : null}
      </View>
      {props.onDownload && props.downloadState ? (
        <DetailDownloadFeedback state={props.downloadState} task={props.downloadFeedback?.task ?? (() => null)}
          onOpenFile={props.downloadFeedback?.reveal} onRetry={props.onDownload}/>
      ) : null}
    </VenireDetailBentoSurface>
  );
}

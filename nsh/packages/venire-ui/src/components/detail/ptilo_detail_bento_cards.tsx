// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart
import { Image, Text, View, type ImageAsset } from "nsh";
import { Toast } from "nsh/base";
import { tr } from "../../i18n/nsh_i18n";
import { Button, ButtonGroup, ButtonGroupItem, Card, IconButton } from "nsh-m3";
import { DetailGlyph } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  resolveDetailBentoStyle,
  type VenireDetailScheme,
} from "./detail_tokens";

export interface PtiloDetailPaneHeaderBarProps {
  readonly title?: string;
  readonly pageLabel?: string;
  readonly pinned?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onBack?: () => void;
  readonly onTogglePin?: () => void;
  readonly onOpenCustomize?: () => void;
  readonly onClose?: () => void;
}

export interface PtiloDetailThumbnailDockPillProps {
  readonly thumbnails?: readonly (string | ImageAsset | undefined)[];
  readonly activeIndex?: number;
  readonly totalCount?: number;
  readonly scheme?: VenireDetailScheme;
  readonly onSelectIndex?: (index: number) => void;
  readonly onOpenGrid?: () => void;
}

export interface PtiloDetailIdentityActionCardProps {
  readonly title?: string;
  readonly artistName?: string;
  readonly artistInitial?: string;
  readonly artistAvatar?: string | ImageAsset;
  readonly seriesTitle?: string;
  readonly isFollowing?: boolean;
  readonly isBookmarked?: boolean;
  readonly isDownloading?: boolean;
  readonly downloadProgress?: number;
  readonly showDragAction?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onPressArtist?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onOpenExternal?: () => void;
  readonly onPressSeries?: () => void;
  readonly onDownload?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onTranslate?: () => void;
  readonly onDragHint?: () => void;
}

export interface PtiloDetailFloatingTopMiniHeaderProps {
  readonly badgeText?: string;
  readonly isBookmarked?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onBack?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onDownload?: () => void;
  readonly onClose?: () => void;
}

export interface PtiloDetailDragActionProps {
  readonly label?: string;
  readonly previewImage?: string | ImageAsset;
  readonly toastMessage?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onPress?: () => void;
}

export function Tree_PtiloDetailPaneHeaderBar_build(props: PtiloDetailPaneHeaderBarProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="ptilo_detail_pane_header_bar"
      class="flex-row items-center justify-between w-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 8,
        columnGap: 8,
        borderRadius: 999,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, s().isDark ? 0.92 : 0.94),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.38 : 0.32),
      }}
    >
      <View class="flex-row items-center flex-1" style={{ columnGap: 8, minWidth: 0 }}>
        {props.onBack ? (
          <IconButton
            accessibilityLabel={tr("common.back")}
            variant="text"
            size="small"
            onPress={props.onBack}
          >
            <DetailGlyph name="back" size={16} color={s().onSurface} />
          </IconButton>
        ) : null}
        <Text
          class="flex-1 overflow-hidden"
          style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}
        >
          {props.title?.trim() || tr("detail.artwork_detail")}
        </Text>
        {props.pageLabel ? (
          <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>{props.pageLabel}</Text>
        ) : null}
      </View>

      <View class="flex-row items-center" style={{ columnGap: 4 }}>
        {props.onTogglePin ? (
          <IconButton
            accessibilityLabel={props.pinned ? tr("detail.unpin") : tr("detail.pin")}
            variant={props.pinned ? "tonal" : "text"}
            size="small"
            onPress={props.onTogglePin}
          >
            <DetailGlyph
              name={props.pinned ? "bookmarkFilled" : "bookmark"}
              size={15}
              color={props.pinned ? s().onPrimaryContainer : s().onSurfaceVariant}
            />
          </IconButton>
        ) : null}
        {props.onOpenCustomize ? (
          <IconButton
            accessibilityLabel={tr("detail.customize_layout")}
            variant="text"
            size="small"
            onPress={props.onOpenCustomize}
          >
            <DetailGlyph name="layers" size={15} color={s().onSurfaceVariant} />
          </IconButton>
        ) : null}
        {props.onClose ? (
          <IconButton
            accessibilityLabel={tr("detail.close_detail")}
            variant="text"
            size="small"
            onPress={props.onClose}
          >
            <DetailGlyph name="close" size={15} color={s().onSurface} />
          </IconButton>
        ) : null}
      </View>
    </View>
  );
}

export function Tree_PtiloDetailThumbnailDockPill_build(
  props: PtiloDetailThumbnailDockPillProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const thumbs = () => props.thumbnails ?? [];
  const active = () => props.activeIndex ?? 0;
  const total = () => props.totalCount ?? thumbs().length;

  return (
    <Card
      testID="ptilo_detail_thumbnail_dock_pill"
      variant="filled"
      class="flex-row items-center rounded-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 7,
        columnGap: 8,
        backgroundColor: detailHexAlpha(s().surfaceContainer, s().isDark ? 0.92 : 0.95),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.40 : 0.32),
      }}
    >
      {thumbs().map((thumb, idx) => (
        <View
          accessibilityLabel={tr("detail.switch_to_page_a11y", { page: idx + 1 })}
          accessibilityState={{ selected: active() === idx }}
          onClick={() => props.onSelectIndex?.(idx)}
          class="overflow-hidden items-center justify-center rounded-[10px]"
          style={{ cursor: "pointer",
            width: 36,
            height: 36,
            backgroundColor: active() === idx ? s().primaryContainer : s().surfaceContainerHigh,
            borderWidth: active() === idx ? 2 : 1,
            borderColor:
              active() === idx
                ? s().primary
                : detailHexAlpha(s().outlineVariant, s().isDark ? 0.46 : 0.38),
          }}
        >
          {thumb ? (
            <Image src={thumb} class="w-full h-full object-cover" />
          ) : (
            <Text
              style={{
                fontSize: 11,
                fontWeight: active() === idx ? "bold" : "normal",
                color: active() === idx ? s().onPrimaryContainer : s().onSurfaceVariant,
              }}
            >
              {idx + 1}
            </Text>
          )}
        </View>
      ))}

      <View
        accessibilityLabel={tr("detail.pages_open_grid_a11y", { total: total() })}
        onClick={props.onOpenGrid}
        class="items-center justify-center rounded-full"
        style={{ cursor: "pointer",
          width: 36,
          height: 36,
          backgroundColor: s().primaryContainer,
          borderWidth: 1,
          borderColor: detailHexAlpha(s().primary, s().isDark ? 0.45 : 0.28),
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: "bold",
            color: s().onPrimaryContainer,
          }}
        >
          {`${active() + 1}/${Math.max(1, total())}`}
        </Text>
      </View>
    </Card>
  );
}

export function Tree__PtiloDetailIdentityActionCardState_build(
  props: PtiloDetailIdentityActionCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const surface = () => resolveDetailBentoStyle("hero", s());
  const artistName = () => props.artistName?.trim() || tr("detail.unknown_artist");
  const initial = () =>
    (props.artistInitial?.trim()[0] ?? artistName()[0] ?? "A").toUpperCase();

  return (
    <Card
      testID="ptilo_detail_identity_action_card"
      variant="filled"
      class="w-full"
      style={{
        padding: 14,
        rowGap: 10,
        backgroundColor: surface().bg,
        borderWidth: 1,
        borderColor: surface().borderColor,
        ...surface().radii,
      }}
    >
      {/* Title + Artist + Series */}
      <View class="flex-col" style={{ rowGap: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: "bold", lineHeight: 22, color: s().onSurface }}>
          {props.title?.trim() || tr("detail.untitled_work")}
        </Text>

        <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          <Button
            variant="tonal"
            size="small"
            accessibilityLabel={tr("detail.artist_label", { name: artistName() })}
            onPress={props.onPressArtist}
            label={artistName()}
            leadingIcon={
              <View
                class="items-center justify-center rounded-full overflow-hidden"
                style={{
                  width: 20,
                  height: 20,
                  backgroundColor: s().primaryContainer,
                  borderWidth: 1,
                  borderColor: detailHexAlpha(s().primary, s().isDark ? 0.38 : 0.22),
                }}
              >
                {props.artistAvatar ? (
                  <Image src={props.artistAvatar} class="w-full h-full object-cover" />
                ) : (
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "bold",
                      color: s().onPrimaryContainer,
                    }}
                  >
                    {initial()}
                  </Text>
                )}
              </View>
            }
          />

          {props.onOpenExternal ? (
            <IconButton
              accessibilityLabel={tr("detail.open_source_link")}
              variant="tonal"
              size="small"
              onPress={props.onOpenExternal}
            >
              <DetailGlyph name="openExternal" size={14} color={s().onSurface} />
            </IconButton>
          ) : null}

          {props.onToggleFollow ? (
            <Button
              variant={props.isFollowing ? "tonal" : "filled"}
              size="small"
              accessibilityLabel={props.isFollowing ? tr("detail.following") : tr("detail.follow_artist")}
              label={props.isFollowing ? tr("detail.following") : tr("detail.follow")}
              onPress={props.onToggleFollow}
            />
          ) : null}

          {props.seriesTitle ? (
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel={tr("detail.series_label", { title: props.seriesTitle ?? "" })}
              label={props.seriesTitle ?? ""}
              leadingIcon={<DetailGlyph name="book" size={14} color={s().primary} />}
              onPress={props.onPressSeries}
            />
          ) : null}
        </View>
      </View>

      {/* Action group */}
      <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label={props.isDownloading ? tr("detail.downloading") : tr("detail.download")}
            accessibilityLabel={
              props.isDownloading ? tr("detail.downloading_original") : tr("detail.download_work")
            }
            leadingIcon={<DetailGlyph name="download" size={14} color={s().onSurface} />}
            onPress={props.onDownload}
          />
          <ButtonGroupItem
            label={props.isBookmarked ? tr("detail.bookmarked") : tr("detail.bookmark")}
            selected={props.isBookmarked}
            accessibilityLabel={
              props.isBookmarked ? tr("detail.bookmarked") : tr("detail.bookmark_work")
            }
            leadingIcon={
              <DetailGlyph
                name={props.isBookmarked ? "heartFilled" : "heart"}
                size={14}
                color={
                  props.isBookmarked
                    ? s().isDark
                      ? s().primary
                      : s().onPrimaryContainer
                    : s().onSurface
                }
              />
            }
            onPress={props.onToggleBookmark}
          />
          <ButtonGroupItem
            label={tr("detail.translate")}
            accessibilityLabel={tr("detail.translate_tags_desc_a11y")}
            leadingIcon={<DetailGlyph name="translate" size={14} color={s().onSurface} />}
            onPress={props.onTranslate}
          />
        </ButtonGroup>

        {props.showDragAction ? (
          <Tree__PtiloDetailDragAction_build
            scheme={s()}
            onPress={props.onDragHint}
          />
        ) : null}
      </View>

      {/* Download progress banner */}
      {props.isDownloading ? (
        <View
          accessibilityLabel={tr("detail.downloading_original")}
          class="flex-row items-center justify-between rounded-[12px]"
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            backgroundColor: s().primaryContainer,
            borderWidth: 1,
            borderColor: detailHexAlpha(s().primary, s().isDark ? 0.42 : 0.25),
          }}
        >
          <Text style={{ fontSize: 12, color: s().onPrimaryContainer }}>{tr("detail.downloading_original")}</Text>
          <Text style={{ fontSize: 12, fontWeight: "bold", color: s().onPrimaryContainer }}>
            {`${Math.round(Math.max(0, Math.min(100, (props.downloadProgress ?? 0) * 100)))}%`}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

export function Tree_PtiloDetailFloatingTopMiniHeader_build(
  props: PtiloDetailFloatingTopMiniHeaderProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="ptilo_detail_floating_top_mini_header"
      class="flex-row items-center justify-between w-full"
      style={{ columnGap: 8 }}
    >
      {props.badgeText ? (
        <View
          class="rounded-full"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            backgroundColor: detailHexAlpha(s().surfaceContainerHigh, s().isDark ? 0.92 : 0.94),
            borderWidth: 1,
            borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.38 : 0.30),
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "bold", color: s().onSurface }}>
            {props.badgeText}
          </Text>
        </View>
      ) : null}
      <View class="flex-1" />
      <ButtonGroup variant="connected" size="small">
        {props.onBack ? (
          <ButtonGroupItem
            label={tr("common.back")}
            accessibilityLabel={tr("common.back")}
            onPress={props.onBack}
          />
        ) : null}
        <ButtonGroupItem
          label={props.isBookmarked ? tr("detail.bookmarked") : tr("detail.bookmark")}
          selected={props.isBookmarked}
          accessibilityLabel={props.isBookmarked ? tr("detail.bookmarked") : tr("detail.bookmark")}
          onPress={props.onToggleBookmark}
        />
        <ButtonGroupItem
          label={tr("detail.download")}
          accessibilityLabel={tr("detail.download")}
          onPress={props.onDownload}
        />
        {props.onClose ? (
          <ButtonGroupItem
            label={tr("common.close")}
            accessibilityLabel={tr("common.close")}
            onPress={props.onClose}
          />
        ) : null}
      </ButtonGroup>
    </View>
  );
}

export function Tree__PtiloDetailDragAction_build(props: PtiloDetailDragActionProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View testID="ptilo_detail_drag_action" class="flex-row items-center" style={{ columnGap: 6 }}>
      <Button
        variant="outlined"
        size="small"
        accessibilityLabel={props.label ?? tr("detail.drag_export")}
        label={props.label ?? tr("detail.drag")}
        leadingIcon={<DetailGlyph name="maximize" size={14} color={s().onSurface} />}
        onPress={props.onPress}
      />
      {props.toastMessage ? (
        <Toast
          testID="ptilo_detail_drag_toast"
          role="status"
          accessibilityLabel={props.toastMessage}
          swipeDirection="right"
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 10,
            backgroundColor: s().secondaryContainer,
            borderWidth: 1,
            borderColor: detailHexAlpha(s().outlineVariant, s().isDark ? 0.36 : 0.28),
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: s().onSecondaryContainer }}>
            {props.toastMessage}
          </Text>
        </Toast>
      ) : null}
    </View>
  );
}

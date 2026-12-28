// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart
import { Each, Image, Text, View, type ImageAsset } from "nsh";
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
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
  return (
    <View
      testID="ptilo_detail_pane_header_bar"
      class="flex-row items-center justify-between w-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 8,
        columnGap: 8,
        borderRadius: 999,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.88),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.22),
      }}
    >
      <View class="flex-row items-center flex-1" style={{ columnGap: 8, minWidth: 0 }}>
        <If when={props.onBack}>
          <IconButton
            accessibilityLabel="返回"
            variant="text"
            size="small"
            onPress={props.onBack}
          >
            <DetailGlyph name="back" size={16} color={s().onSurface} />
          </IconButton>
        </If>
        <Text
          class="flex-1 overflow-hidden"
          style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}
        >
          {props.title?.trim() || "作品详情"}
        </Text>
        <If when={props.pageLabel}>
          <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>{props.pageLabel}</Text>
        </If>
      </View>

      <View class="flex-row items-center" style={{ columnGap: 4 }}>
        <If when={props.onTogglePin}>
          <IconButton
            accessibilityLabel={props.pinned ? "取消置顶" : "置顶"}
            variant={props.pinned ? "tonal" : "text"}
            size="small"
            onPress={props.onTogglePin}
          >
            <DetailGlyph
              name={props.pinned ? "bookmarkFilled" : "bookmark"}
              size={15}
              color={props.pinned ? s().primary : s().onSurfaceVariant}
            />
          </IconButton>
        </If>
        <If when={props.onOpenCustomize}>
          <IconButton
            accessibilityLabel="自定义布局"
            variant="text"
            size="small"
            onPress={props.onOpenCustomize}
          >
            <DetailGlyph name="layers" size={15} color={s().onSurfaceVariant} />
          </IconButton>
        </If>
        <If when={props.onClose}>
          <IconButton
            accessibilityLabel="关闭详情"
            variant="text"
            size="small"
            onPress={props.onClose}
          >
            <DetailGlyph name="close" size={15} color={s().onSurfaceVariant} />
          </IconButton>
        </If>
      </View>
    </View>
  );
}

export function Tree_PtiloDetailThumbnailDockPill_build(
  props: PtiloDetailThumbnailDockPillProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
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
        backgroundColor: detailHexAlpha(s().surfaceContainer, 0.92),
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.24),
      }}
    >
      <Each
        of={thumbs()}
        key={(_item: string | ImageAsset | undefined, idx: number) => `thumb_${idx}`}
      >
        {(thumb, idx) => (
          <View
            role="button"
            accessibilityLabel={`切换到第 ${idx + 1} 页`}
            accessibilityState={{ selected: active() === idx }}
            onPress={() => props.onSelectIndex?.(idx)}
            class="overflow-hidden items-center justify-center rounded-[10px]"
            style={{
              width: 36,
              height: 36,
              backgroundColor: s().surfaceContainerHigh,
              borderWidth: active() === idx ? 2 : 1,
              borderColor: active() === idx ? s().primary : detailHexAlpha(s().outlineVariant, 0.3),
            }}
          >
            <If
              when={thumb()}
              else={
                <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>{idx + 1}</Text>
              }
            >
              {(src) => <Image src={src()} class="w-full h-full object-cover" />}
            </If>
          </View>
        )}
      </Each>

      <View
        role="button"
        accessibilityLabel={`共 ${total()} 页，打开网格`}
        onPress={props.onOpenGrid}
        class="items-center justify-center rounded-full"
        style={{
          width: 36,
          height: 36,
          backgroundColor: s().primaryContainer,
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
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
  const surface = () => resolveDetailBentoStyle("hero", s());
  const artistName = () => props.artistName?.trim() || "未知画师";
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
          {props.title?.trim() || "未命名作品"}
        </Text>

        <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          <Button
            variant="tonal"
            size="small"
            accessibilityLabel={`画师 ${artistName()}`}
            onPress={props.onPressArtist}
            label={artistName()}
            leadingIcon={
              <View
                class="items-center justify-center rounded-full overflow-hidden"
                style={{ width: 20, height: 20, backgroundColor: s().primaryContainer }}
              >
                <If
                  when={props.artistAvatar}
                  else={
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "bold",
                        color: s().onPrimaryContainer,
                      }}
                    >
                      {initial()}
                    </Text>
                  }
                >
                  {(src) => <Image src={src()} class="w-full h-full object-cover" />}
                </If>
              </View>
            }
          />

          <If when={props.onOpenExternal}>
            <IconButton
              accessibilityLabel="打开原站链接"
              variant="tonal"
              size="small"
              onPress={props.onOpenExternal}
            >
              <DetailGlyph name="openExternal" size={14} color={s().onSurface} />
            </IconButton>
          </If>

          <If when={props.onToggleFollow}>
            <Button
              variant={props.isFollowing ? "tonal" : "filled"}
              size="small"
              accessibilityLabel={props.isFollowing ? "已关注" : "关注画师"}
              label={props.isFollowing ? "已关注" : "关注"}
              onPress={props.onToggleFollow}
            />
          </If>

          <If when={props.seriesTitle}>
            <Button
              variant="outlined"
              size="small"
              accessibilityLabel={`系列 ${props.seriesTitle}`}
              label={props.seriesTitle ?? ""}
              leadingIcon={<DetailGlyph name="book" size={14} color={s().primary} />}
              onPress={props.onPressSeries}
            />
          </If>
        </View>
      </View>

      {/* Action group */}
      <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label={props.isDownloading ? "下载中" : "下载"}
            accessibilityLabel="下载作品"
            leadingIcon={<DetailGlyph name="download" size={14} color={s().onSurface} />}
            onPress={props.onDownload}
          />
          <ButtonGroupItem
            label={props.isBookmarked ? "已收藏" : "收藏"}
            selected={props.isBookmarked}
            accessibilityLabel="收藏作品"
            leadingIcon={
              <DetailGlyph
                name={props.isBookmarked ? "heartFilled" : "heart"}
                size={14}
                color={props.isBookmarked ? s().primary : s().onSurface}
              />
            }
            onPress={props.onToggleBookmark}
          />
          <ButtonGroupItem
            label="翻译"
            accessibilityLabel="翻译标签与简介"
            leadingIcon={<DetailGlyph name="translate" size={14} color={s().onSurface} />}
            onPress={props.onTranslate}
          />
        </ButtonGroup>

        <If when={props.showDragAction}>
          <Tree__PtiloDetailDragAction_build
            scheme={s()}
            onPress={props.onDragHint}
          />
        </If>
      </View>

      {/* Download progress banner */}
      <If when={props.isDownloading}>
        <View
          class="flex-row items-center justify-between rounded-[12px]"
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            backgroundColor: s().primaryContainer,
          }}
        >
          <Text style={{ fontSize: 12, color: s().onPrimaryContainer }}>正在下载原图...</Text>
          <Text style={{ fontSize: 12, fontWeight: "bold", color: s().onPrimaryContainer }}>
            {`${Math.round(Math.max(0, Math.min(100, (props.downloadProgress ?? 0) * 100)))}%`}
          </Text>
        </View>
      </If>
    </Card>
  );
}

export function Tree_PtiloDetailFloatingTopMiniHeader_build(
  props: PtiloDetailFloatingTopMiniHeaderProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
  return (
    <View
      testID="ptilo_detail_floating_top_mini_header"
      class="flex-row items-center justify-between w-full"
      style={{ columnGap: 8 }}
    >
      <If when={props.badgeText}>
        <View
          class="rounded-full"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.88),
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "bold", color: s().onSurface }}>
            {props.badgeText}
          </Text>
        </View>
      </If>
      <View class="flex-1" />
      <ButtonGroup variant="connected" size="small">
        <If when={props.onBack}>
          <ButtonGroupItem
            label="返回"
            accessibilityLabel="返回"
            onPress={props.onBack}
          />
        </If>
        <ButtonGroupItem
          label={props.isBookmarked ? "已收藏" : "收藏"}
          selected={props.isBookmarked}
          accessibilityLabel="收藏"
          onPress={props.onToggleBookmark}
        />
        <ButtonGroupItem
          label="下载"
          accessibilityLabel="下载"
          onPress={props.onDownload}
        />
        <If when={props.onClose}>
          <ButtonGroupItem
            label="关闭"
            accessibilityLabel="关闭"
            onPress={props.onClose}
          />
        </If>
      </ButtonGroup>
    </View>
  );
}

export function Tree__PtiloDetailDragAction_build(props: PtiloDetailDragActionProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
  return (
    <View testID="ptilo_detail_drag_action" class="flex-row items-center" style={{ columnGap: 6 }}>
      <Button
        variant="outlined"
        size="small"
        accessibilityLabel={props.label ?? "拖拽导出"}
        label={props.label ?? "拖拽"}
        leadingIcon={<DetailGlyph name="maximize" size={14} color={s().onSurfaceVariant} />}
        onPress={props.onPress}
      />
      <If when={props.toastMessage}>
        <Text style={{ fontSize: 11, color: s().onSurfaceVariant }}>{props.toastMessage}</Text>
      </If>
    </View>
  );
}

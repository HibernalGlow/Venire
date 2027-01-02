/**
 * Thin NSH TSX adapter connecting Reader image taps to the Image Detail view (NSH-62).
 *
 * - **Desktop**: Reuses `PtiloDetailSidebarModes` 4-mode sidebar (`dockedLeft` /
 *   `dockedRight` / `floatingCenter` / `fullFloating`) with fixed 3-slot invariant
 *   so the Reader background never remounts when opening, switching, or closing.
 * - **Mobile**: Opens a fullscreen overlay wired to Predictive Back via
 *   `VenireFloatingBackButton` and `resolveReaderDetailBackStep`.
 * - Closing on either platform invokes `onRestoreViewport` with the exact saved
 *   `pageIndex`, `zoom`, `panX`, `panY`, and `rotationDeg`.
 *
 * Strict compliance: uses `useVenireExpressiveTheme()`, `detailHexAlpha()`,
 * `nsh-m3` (`Button`, `Card`, `Chip`, `Icon`, `IconButton`), zero hardcoded hex,
 * dynamic semantic tokens only.
 */

import { Image, Scroll, Text, View } from "nsh";
import type { JSX } from "nsh";
import { Button, Card, Chip, Icon, IconButton } from "nsh-m3";
import {
  BOOKMARK,
  CLOSE,
  REFRESH,
} from "nsh-m3/icons/rounded";
import { VenireFloatingBackButton } from "../chrome/VenireFloatingBackButton";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha } from "./detail_tokens";
import {
  PtiloDetailSidebarModes,
  type FloatingPoint,
  type PtiloDetailSidebarMode,
} from "./PtiloDetailSidebarModes";
import {
  buildReaderDetailMetaRows,
  isReaderDetailMobileLayout,
  normalizeRotationDeg,
  type ReaderDetailImageItem,
  type ReaderDetailSessionState,
  type ReaderViewportSnapshot,
} from "./reader_detail_adapter_contract";

export * from "./reader_detail_adapter_contract";

export interface ReaderDetailMetadataPanelProps {
  readonly image: ReaderDetailImageItem | null;
  readonly savedViewport: ReaderViewportSnapshot | null;
  readonly isBookmarked: boolean;
  readonly detailZoom: number;
  readonly detailRotationDeg: number;
  readonly onToggleBookmark: (imageId: string) => void;
  readonly onChangeZoom: (nextZoom: number) => void;
  readonly onRotate90: () => void;
  readonly onResetTransform: () => void;
  readonly onJumpToPage?: (pageIndex: number) => void;
  readonly onTagPress?: (tag: string) => void;
  readonly onClose: () => void;
  readonly compact?: boolean;
  readonly testID?: string;
}

/** Shared detail panel rendered inside desktop sidebar or mobile fullscreen overlay. */
export function ReaderDetailMetadataPanel(props: ReaderDetailMetadataPanelProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const rows = () => buildReaderDetailMetaRows(props.image);
  const vp = () => props.savedViewport;

  return (
    <Scroll class="flex-1">
      <View
        testID={props.testID ?? "reader-detail-metadata-panel"}
        class="flex-col"
        style={{
          padding: props.compact ? 12 : 16,
          rowGap: 12,
        }}
      >
        {/* Preview Card */}
        <Card
          variant="outlined"
          style={{
            borderRadius: 18,
            backgroundColor: c().surfaceContainerHigh,
            borderColor: detailHexAlpha(c().outlineVariant, 0.28),
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            minHeight: props.compact ? 180 : 240,
          }}
        >
          {props.image?.src ? (
            <Image
              src={props.image.src}
              style={{
                width: "100%",
                height: props.compact ? 180 : 240,
              }}
            />
          ) : (
            <View class="items-center justify-center p-[24px]" style={{ rowGap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: c().onSurface }}>
                {props.image?.title ?? props.image?.fileName ?? "图片详情"}
              </Text>
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                {props.image?.resolution ?? "等待原图元数据"}
              </Text>
            </View>
          )}
        </Card>

        {/* Title & Bookmark / Jump actions */}
        <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
          <View class="flex-col" style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text
              testID="reader-detail-title"
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: c().onSurface,
                textOverflow: "ellipsis",
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {props.image?.title ?? props.image?.fileName ?? "未命名图片"}
            </Text>
            {vp() ? (
              <Text
                testID="reader-detail-viewport-badge"
                style={{ fontSize: 11, color: c().onSurfaceVariant, textOverflow: "ellipsis", flexShrink: 1 }}
              >
                {`原阅读位置：第 ${vp()!.pageIndex + 1} / ${vp()!.totalPages} 页 · ${Math.round(vp()!.zoom * 100)}%`}
              </Text>
            ) : null}
          </View>

          {props.image ? (
            <IconButton
              testID="reader-detail-bookmark-btn"
              size="small"
              variant={props.isBookmarked ? "filled" : "tonal"}
              accessibilityLabel={props.isBookmarked ? "取消收藏" : "收藏图片"}
              accessibilityState={{ selected: props.isBookmarked }}
              onPress={() => props.onToggleBookmark(props.image!.id)}
            >
              <Icon source={BOOKMARK} size={18} color={props.isBookmarked ? "onPrimary" : "onSecondaryContainer"} />
            </IconButton>
          ) : null}
        </View>

        {/* Transform & Navigation Controls */}
        <View class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
          <Chip
            variant="assist"
            label={`缩放 ${Math.round(props.detailZoom * 100)}%`}
            accessibilityLabel={`当前缩放 ${Math.round(props.detailZoom * 100)}%，点击重置缩放与旋转`}
            onPress={() => props.onResetTransform()}
          />
          <Button
            testID="reader-detail-zoom-out"
            variant="tonal"
            size="small"
            label="缩小"
            accessibilityLabel="缩小图片"
            onPress={() => props.onChangeZoom(props.detailZoom - 0.25)}
          />
          <Button
            testID="reader-detail-zoom-in"
            variant="tonal"
            size="small"
            label="放大"
            accessibilityLabel="放大图片"
            onPress={() => props.onChangeZoom(props.detailZoom + 0.25)}
          />
          <Button
            testID="reader-detail-rotate-btn"
            variant="tonal"
            size="small"
            label={`旋转 ${normalizeRotationDeg(props.detailRotationDeg)}°`}
            accessibilityLabel={`旋转图片，当前 ${normalizeRotationDeg(props.detailRotationDeg)} 度`}
            onPress={props.onRotate90}
          />
          <IconButton
            testID="reader-detail-reset-transform"
            size="small"
            variant="text"
            accessibilityLabel="重置缩放与旋转"
            onPress={props.onResetTransform}
          >
            <Icon source={REFRESH} size={16} color={theme().colors.onSurfaceVariant} />
          </IconButton>
        </View>

        {/* Metadata Table */}
        <Card
          variant="outlined"
          style={{
            borderRadius: 16,
            padding: 12,
            rowGap: 8,
            backgroundColor: c().surfaceContainerLow,
            borderColor: detailHexAlpha(c().outlineVariant, 0.26),
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
            文件与原图信息
          </Text>
          {rows().map((row) => (
            <View
              class="flex-row items-center justify-between"
              style={{ columnGap: 10 }}
            >
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant, flexShrink: 0 }}>
                {row.label}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: c().onSurface,
                  flexShrink: 1,
                  minWidth: 0,
                  textOverflow: "ellipsis",
                  textAlign: "right",
                }}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </Card>

        {/* Tags */}
        {props.image?.tags && props.image.tags.length > 0 ? (
          <View class="flex-row flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
            {props.image.tags.map((tag) => (
              <Chip
                variant="assist"
                label={tag}
                accessibilityLabel={`标签：${tag}`}
                onPress={props.onTagPress ? () => props.onTagPress?.(tag) : undefined}
              />
            ))}
          </View>
        ) : null}

        {/* Return & Jump Actions */}
        <View class="flex-row flex-wrap items-center justify-between" style={{ columnGap: 8, rowGap: 6 }}>
          {props.onJumpToPage && props.image ? (
            <Button
              testID="reader-detail-jump-page-btn"
              variant="outlined"
              size="small"
              label={`跳至第 ${props.image.pageIndex + 1} 页`}
              accessibilityLabel={`跳至第 ${props.image.pageIndex + 1} 页`}
              onPress={() => props.onJumpToPage?.(props.image!.pageIndex)}
            />
          ) : null}
          <Button
            testID="reader-detail-return-btn"
            variant="filled"
            size="small"
            label={props.compact ? "关闭详情" : "返回阅读"}
            accessibilityLabel={props.compact ? "关闭图片详情并返回阅读位置" : "返回阅读"}
            onPress={props.onClose}
          />
        </View>
      </View>
    </Scroll>
  );
}

export interface PtiloReaderDetailAdapterProps {
  readonly state: ReaderDetailSessionState;
  readonly availableWidth: number;
  readonly availableHeight: number;
  readonly isPhone?: boolean;
  readonly safeAreaTop?: number;
  readonly safeAreaBottom?: number;
  readonly readerContent: JSX.Element;
  readonly onChangeSidebarMode: (mode: PtiloDetailSidebarMode) => void;
  readonly onChangeSidebarExpanded: (expanded: boolean) => void;
  readonly onChangeSidebarWidth?: (width: number) => void;
  readonly onChangeFloatingPosition?: (pos: FloatingPoint) => void;
  readonly onToggleBookmark: (imageId: string) => void;
  readonly onChangeDetailZoom: (nextZoom: number) => void;
  readonly onRotate90: () => void;
  readonly onResetTransform: () => void;
  readonly onJumpToPage?: (pageIndex: number) => void;
  readonly onTagPress?: (tag: string) => void;
  readonly onCloseDetail: () => void;
  readonly onPredictiveBack?: () => boolean;
  readonly testID?: string;
}

/**
 * Dual-platform Reader -> Image Detail thin adapter:
 * - Desktop: mounts `PtiloDetailSidebarModes` keeping `readerContent` in Slot 1.
 * - Mobile: mounts fullscreen overlay with Predictive Back `VenireFloatingBackButton`.
 */
export function PtiloReaderDetailAdapter(props: PtiloReaderDetailAdapterProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isMobile = () => isReaderDetailMobileLayout(props.availableWidth, props.isPhone);
  const isBookmarked = () =>
    Boolean(
      props.state.selectedImage &&
        props.state.bookmarkedIds.includes(props.state.selectedImage.id),
    );

  const handleBack = () => {
    if (props.onPredictiveBack) {
      props.onPredictiveBack();
      return;
    }
    props.onCloseDetail();
  };

  const detailPanel = (
    <ReaderDetailMetadataPanel
      image={props.state.selectedImage}
      savedViewport={props.state.savedViewport}
      isBookmarked={isBookmarked()}
      detailZoom={props.state.detailZoom}
      detailRotationDeg={props.state.detailRotationDeg}
      compact={isMobile()}
      onToggleBookmark={props.onToggleBookmark}
      onChangeZoom={props.onChangeDetailZoom}
      onRotate90={props.onRotate90}
      onResetTransform={props.onResetTransform}
      onJumpToPage={props.onJumpToPage}
      onTagPress={props.onTagPress}
      onClose={handleBack}
    />
  );

  // Desktop: reuse PtiloDetailSidebarModes (4 modes)
  if (!isMobile()) {
    return (
      <View
        testID={props.testID ?? "reader-detail-desktop-adapter"}
        class="flex-1 w-full h-full"
        style={{ backgroundColor: c().surface }}
      >
        <PtiloDetailSidebarModes
          mode={props.state.sidebarMode}
          expanded={props.state.open && props.state.sidebarExpanded}
          availableWidth={props.availableWidth}
          availableHeight={props.availableHeight}
          sidebarWidth={props.state.sidebarWidth}
          floatingPosition={props.state.floatingPosition}
          keepPlaceholderWhenCollapsed={false}
          showModeSwitcher={true}
          background={props.readerContent}
          sidebar={detailPanel}
          onChangeMode={props.onChangeSidebarMode}
          onChangeExpanded={(expanded) => {
            if (!expanded) {
              props.onCloseDetail();
            } else {
              props.onChangeSidebarExpanded(true);
            }
          }}
          onChangeSidebarWidth={props.onChangeSidebarWidth}
          onChangeFloatingPosition={props.onChangeFloatingPosition}
        />
      </View>
    );
  }

  // Mobile: Reader stays mounted underneath, detail opens fullscreen with Predictive Back
  return (
    <View
      testID={props.testID ?? "reader-detail-mobile-adapter"}
      class="flex-1 w-full h-full"
      style={{
        position: "relative",
        overflow: "hidden",
        backgroundColor: c().surface,
      }}
    >
      <View testID="reader-detail-mobile-reader-bg" class="flex-1 w-full h-full">
        {props.readerContent}
      </View>

      {props.state.open ? (
        <View
          testID="reader-detail-mobile-fullscreen"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: c().surface,
            paddingTop: Math.max(0, props.safeAreaTop ?? 0),
            paddingBottom: Math.max(0, props.safeAreaBottom ?? 0),
            flexDirection: "column",
            zIndex: 30,
          }}
        >
          <VenireFloatingBackButton
            testID="reader-detail-predictive-back-btn"
            corner="top-left"
            offsetX={12}
            offsetY={Math.max(10, (props.safeAreaTop ?? 0) + 6)}
            label="返回阅读"
            visible={true}
            onPress={handleBack}
          />

          <View
            class="flex-row items-center justify-between"
            style={{
              height: 52,
              paddingLeft: 60,
              paddingRight: 12,
              backgroundColor: c().surfaceContainerHigh,
              borderBottomWidth: 1,
              borderColor: detailHexAlpha(c().outlineVariant, 0.24),
            }}
          >
            <View class="flex-row items-center" style={{ columnGap: 6, flex: 1, minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: c().onSurface,
                  textOverflow: "ellipsis",
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {props.state.selectedImage?.title ?? "图片详情"}
              </Text>
            </View>
            <IconButton
              testID="reader-detail-mobile-close-btn"
              size="small"
              variant="text"
              accessibilityLabel="关闭图片详情并返回阅读位置"
              onPress={handleBack}
            >
              <Icon source={CLOSE} size={18} color={theme().colors.onSurfaceVariant} />
            </IconButton>
          </View>

          {detailPanel}
        </View>
      ) : null}
    </View>
  );
}

// Roselle-inspired high-efficiency NSH Reader viewport surface.
// - Virtualized viewport rendering (`computeVirtualizedViewport`) for vertical mode.
// - Zoom/pan isolation: internal `zoom`, `panX`, `panY` signals live strictly inside
//   this surface so zoom/pan gestures do NOT trigger full-tree re-renders of TopBar/BottomBar.
// - Image tap -> detail callback (`onImageTapDetail`) aligned with NSH-62 adapter contract.
// - Optional `renderNativeGpuHost` slot for future `nsh_gpu::GpuRenderer` (NO embedded GPUI).

import { Image, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton } from "nsh-m3";
import {
  ADD,
  OPEN_IN_NEW,
  REMOVE,
  RESTART_ALT,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  buildReaderDetailImagePayload,
  clampRossiZoom,
  computeVirtualizedViewport,
  resolveVisibleSpreadIndices,
  type RossiImageDetailPayload,
  type RossiReaderFitMode,
  type RossiReaderLayoutMode,
  type RossiReaderPageMeta,
  type RossiViewportSnapshot,
  type RossiZoomPanTransform,
} from "./rossi_reader_contract";

export interface RossiReaderSurfaceProps {
  readonly pages: readonly RossiReaderPageMeta[];
  readonly currentPage: number;
  readonly layoutMode: RossiReaderLayoutMode;
  readonly doublePage: boolean;
  readonly rtl: boolean;
  readonly fitMode: RossiReaderFitMode;
  readonly rotationDeg: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  /** Optional snapshot restored when returning from NSH-62 Image Detail or jumping pages. */
  readonly restoredViewport?: RossiViewportSnapshot | null;
  /** Monotonic token incremented whenever `restoredViewport` should be applied to isolated signals. */
  readonly restoreRequestId?: number;
  /** Optional native GPU viewport host slot (e.g. `nsh_gpu::GpuRenderer`). Never embeds GPUI. */
  readonly renderNativeGpuHost?: (ctx: {
    readonly currentPage: number;
    readonly transform: RossiZoomPanTransform;
    readonly onTapDetail: () => void;
  }) => unknown;
  /** Triggered when user taps an image's detail trigger or presses image detail action. */
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
  /** Triggered when user taps chrome-toggle background area. */
  readonly onToggleChrome?: () => void;
  /** Optional low-frequency callback when isolated zoom/pan settles. */
  readonly onTransformChange?: (transform: RossiZoomPanTransform) => void;
  /** Optional callback when vertical scroll reaches a different page index. */
  readonly onVisiblePageChange?: (index: number) => void;
}

/**
 * Isolated reader canvas surface owning zoom/pan and virtualized scroll state.
 */
export function RossiReaderSurface(props: RossiReaderSurfaceProps) {
  const theme = useVenireExpressiveTheme();

  // Isolated zoom/pan state: mutating these never re-renders TopBar/BottomBar trees.
  const zoom = signal<number>(ROSSI_ZOOM_DEFAULT);
  const panX = signal<number>(0);
  const panY = signal<number>(0);
  const scrollY = signal<number>(0);
  const lastRestoreId: { current: number } = { current: -1 };

  const currentTransform = (): RossiZoomPanTransform => ({
    zoom: zoom(),
    panX: panX(),
    panY: panY(),
    rotationDeg: props.rotationDeg,
  });

  const emitTransform = () => {
    props.onTransformChange?.(currentTransform());
  };

  // Apply external viewport restore snapshot (e.g. returning from NSH-62 detail) cleanly.
  const syncRestoredViewport = () => {
    const vp = props.restoredViewport;
    const reqId = props.restoreRequestId ?? 0;
    if (!vp || reqId === lastRestoreId.current) return;
    lastRestoreId.current = reqId;
    const clampedZoom = clampRossiZoom(vp.zoom, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX);
    zoom.set(clampedZoom);
    panX.set(clampedZoom <= ROSSI_ZOOM_DEFAULT ? 0 : (Number.isFinite(vp.panX) ? vp.panX : 0));
    panY.set(clampedZoom <= ROSSI_ZOOM_DEFAULT ? 0 : (Number.isFinite(vp.panY) ? vp.panY : 0));
    emitTransform();
  };
  syncRestoredViewport();

  const setZoom = (next: number) => {
    const clamped = clampRossiZoom(next, ROSSI_ZOOM_MIN, ROSSI_ZOOM_MAX);
    zoom.set(clamped);
    if (clamped <= ROSSI_ZOOM_DEFAULT) {
      panX.set(0);
      panY.set(0);
    }
    emitTransform();
  };

  const resetTransform = () => {
    zoom.set(ROSSI_ZOOM_DEFAULT);
    panX.set(0);
    panY.set(0);
    emitTransform();
  };

  const triggerImageDetail = (pageIndex: number) => {
    const page = props.pages[pageIndex];
    if (!page || !props.onImageTapDetail) return;
    props.onImageTapDetail(
      buildReaderDetailImagePayload(page, pageIndex, props.pages.length, currentTransform()),
    );
  };

  const spreadIndices = () =>
    resolveVisibleSpreadIndices(
      props.currentPage,
      props.pages.length,
      props.doublePage,
      props.rtl,
    );

  const virtualSlice = () =>
    computeVirtualizedViewport(props.pages, scrollY(), props.viewportHeight, {
      viewportWidth: props.viewportWidth,
    });

  const renderPageTile = (pageIndex: number, heightPx?: number) => {
    const page = props.pages[pageIndex];
    if (!page) return null;
    const isZoomed = () => zoom() > 1.001;

    return (
      <View
        testID={`rossi-page-slot-${pageIndex}`}
        class="items-center justify-center"
        style={{
          flex: props.layoutMode === "paged" ? 1 : undefined,
          width: props.layoutMode === "vertical" ? "100%" : undefined,
          height: heightPx ?? "100%",
          padding: 4,
        }}
      >
        <View
          role="button"
          accessibilityLabel={`第 ${pageIndex + 1} 页，点击查看详情`}
          onPress={() => triggerImageDetail(pageIndex)}
          class="w-full h-full items-center justify-center"
          style={{
            borderRadius: 12,
            overflow: "hidden",
            backgroundColor: theme().colors.surfaceContainerLowest,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          {page.src ? (
            <Image
              src={page.src}
              style={{
                width: props.fitMode === "original" && page.width ? page.width : "100%",
                height: props.fitMode === "original" && page.height ? page.height : "100%",
                transform: `scale(${zoom()}) translate(${panX()}px, ${panY()}px) rotate(${props.rotationDeg}deg)`,
              }}
            />
          ) : (
            <View class="p-[20px] items-center gap-[6px]">
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                {`第 ${pageIndex + 1} / ${props.pages.length} 页`}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {page.caption ?? page.fileName ?? "等待原生 GPU / 缓存解码"}
              </Text>
              <Chip
                variant="assist"
                label={`缩放 ${Math.round(zoom() * 100)}%`}
              />
            </View>
          )}
          {props.onImageTapDetail ? (
            <View
              style={{
                position: "absolute",
                right: 10,
                bottom: 10,
              }}
            >
              <IconButton
                testID={`rossi-page-detail-btn-${pageIndex}`}
                size="small"
                variant="tonal"
                accessibilityLabel="查看图片详情"
                onPress={() => triggerImageDetail(pageIndex)}
              >
                <Icon source={OPEN_IN_NEW} size={16} color="onSecondaryContainer" />
              </IconButton>
            </View>
          ) : null}
        </View>
        {isZoomed() && props.layoutMode === "paged" ? (
          <View class="mt-[4px]">
            <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {`已隔离缩放 ${Math.round(zoom() * 100)}%（不触发顶栏/底栏重渲染）`}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View
      testID="rossi-reader-surface"
      class="w-full"
      style={{ flex: 1, minHeight: 0, position: "relative" }}
    >
      {props.renderNativeGpuHost ? (
        <View class="w-full h-full">
          {props.renderNativeGpuHost({
            currentPage: props.currentPage,
            transform: currentTransform(),
            onTapDetail: () => triggerImageDetail(props.currentPage),
          }) as any}
        </View>
      ) : props.pages.length === 0 ? (
        <View
          role="button"
          onPress={props.onToggleChrome}
          class="w-full h-full items-center justify-center p-[24px]"
        >
          <Card variant="outlined" radius={20} containerColor="surfaceContainerLow">
            <View class="p-[20px] items-center gap-[8px]">
              <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                暂无可阅读页面
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                请先打开漫画归档或配置页面元数据来源。
              </Text>
            </View>
          </Card>
        </View>
      ) : props.layoutMode === "paged" ? (
        <View
          role="button"
          onPress={props.onToggleChrome}
          class="w-full h-full flex-row items-center justify-center gap-[6px] p-[8px]"
        >
          {spreadIndices().map((idx) => renderPageTile(idx))}
        </View>
      ) : (
        <Scroll
          testID="rossi-reader-virtual-scroll"
          style={{ flex: 1 }}
          onScroll={(e: any) => {
            const nextY = Number(e?.y ?? e?.scrollY ?? e?.contentOffset?.y ?? 0);
            if (!Number.isFinite(nextY)) return;
            scrollY.set(Math.max(0, nextY));
            const slice = computeVirtualizedViewport(
              props.pages,
              Math.max(0, nextY),
              props.viewportHeight,
              { viewportWidth: props.viewportWidth },
            );
            if (slice.visibleIndices.length > 0 && props.onVisiblePageChange) {
              props.onVisiblePageChange(slice.visibleIndices[0]);
            }
          }}
        >
          <View class="w-full flex-col">
            {virtualSlice().offsetTopPx > 0 ? (
              <View style={{ height: virtualSlice().offsetTopPx }} />
            ) : null}
            {virtualSlice().visibleIndices.map((idx) =>
              renderPageTile(idx, virtualSlice().heights[idx]),
            )}
            {virtualSlice().offsetBottomPx > 0 ? (
              <View style={{ height: virtualSlice().offsetBottomPx }} />
            ) : null}
          </View>
        </Scroll>
      )}

      {/* Isolated floating zoom/pan pill (updates only surface subtree) */}
      <View
        testID="rossi-surface-zoom-controls"
        style={{
          position: "absolute",
          left: 12,
          bottom: 12,
        }}
      >
        <Card variant="filled" radius={999} containerColor="surfaceContainerHigh">
          <View class="flex-row items-center gap-[2px] px-[6px] py-[2px]">
            <IconButton
              testID="rossi-zoom-out-btn"
              size="small"
              accessibilityLabel="缩小"
              onPress={() => setZoom(zoom() - 0.25)}
            >
              <Icon source={REMOVE} size={16} color="onSurface" />
            </IconButton>
            <Button
              variant="text"
              size="small"
              label={`${Math.round(zoom() * 100)}%`}
              onPress={resetTransform}
            />
            <IconButton
              testID="rossi-zoom-in-btn"
              size="small"
              accessibilityLabel="放大"
              onPress={() => setZoom(zoom() + 0.25)}
            >
              <Icon source={ADD} size={16} color="onSurface" />
            </IconButton>
            <IconButton
              testID="rossi-zoom-reset-btn"
              size="small"
              accessibilityLabel="复位视图"
              onPress={resetTransform}
            >
              <Icon source={RESTART_ALT} size={16} color="onSurfaceVariant" />
            </IconButton>
          </View>
        </Card>
      </View>
    </View>
  );
}

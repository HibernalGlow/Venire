/**
 * NSH-70 Native Primitives Verification Showcase.
 * Verifies all 6 native capabilities in one isolated view (responsive desktop + mobile):
 * 1. Scroll native zoom (`minimumZoomScale={1} maximumZoomScale={4}` + `zoomTo`)
 * 2. List native `stickyHeaderIndices` + `onViewableItemsChange`
 * 3. Native pull-to-refresh (`refreshing` + `onRefresh`)
 * 4. Native drag-and-drop (`dragValue` / `canDrop` / `onDragOver` / `onDrop`)
 * 5. `nsh/base` `DockArea` + `ResizablePanelGroup`
 * 6. `nsh/base` `ColorPicker` / `TextView` / `ToastStack` + `Toast`
 */
import { Scroll, signal, Text, View, type ScrollRef } from "nsh";
import type { DockAreaLayout } from "nsh/base";
import { Button } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  computeStickyHeaderIndices,
  VenireColorPickerPanel,
  VenireDockLayoutView,
  VenireMarkdownView,
  VenireSplitPane,
  VenireStickyGroupedList,
  VenireToastOverlay,
  type VenireStickyRow,
  type VenireToastEntry,
} from "../packages/venire-ui/src/components/native_primitives";
import {
  Tree_PtiloSearchDrop_build,
  Tree_wrapArtworkDrag,
  Tree_wrapDownloadDrag,
} from "../packages/venire-ui/src/core/ptilo_native_drag";

const STICKY_ROWS: readonly VenireStickyRow<{ title: string; author: string }>[] = [
  { kind: "header", id: "today", title: "今日更新", badge: "2 项" },
  { kind: "item", id: "art-1", data: { title: "夕阳下的海滨车站", author: "画师 A" } },
  { kind: "item", id: "art-2", data: { title: "雨夜咖啡馆", author: "画师 B" } },
  { kind: "header", id: "week", title: "本周精选", badge: "2 项" },
  { kind: "item", id: "art-3", data: { title: "星轨观测站", author: "画师 C" } },
  { kind: "item", id: "art-4", data: { title: "春日樱花庭院", author: "画师 D" } },
];

const INITIAL_DOCK_LAYOUT: DockAreaLayout = {
  center: {
    type: "split",
    axis: "horizontal",
    children: [
      { type: "tabs", panels: ["reader", "gallery"], activeIndex: 0 },
      { type: "tabs", panels: ["inspector"], activeIndex: 0 },
    ],
  },
  left: {
    layout: { type: "tabs", panels: ["toc"], activeIndex: 0 },
    size: 180,
    open: true,
    collapsible: true,
  },
};

function NativePrimitivesShowcaseBody() {
  const theme = useVenireExpressiveTheme();
  const viewportWidth = signal(1280);
  const isCompact = () => viewportWidth() < 760;

  const zoomScale = signal(1);
  let zoomScrollRef: ScrollRef | undefined;

  const refreshing = signal(false);
  const refreshCount = signal(0);
  const viewableSummary = signal("等待滚动");

  const droppedPayload = signal("尚未拖放");
  const dockLayout = signal<DockAreaLayout>(INITIAL_DOCK_LAYOUT);
  const dockLocked = signal(false);

  const selectedHex = signal("#4C662B");
  const lastLink = signal("未点击链接");
  const toasts = signal<readonly VenireToastEntry[]>([
    { id: "init-1", message: "NSH 原生能力已就绪", tone: "info" },
  ]);

  const stickyIndices = () => computeStickyHeaderIndices(STICKY_ROWS);

  const toggleZoom = () => {
    const next = zoomScale() > 1.1 ? 1 : 2.5;
    zoomScale.set(next);
    zoomScrollRef?.zoomTo({ scale: next, animated: true });
  };

  const triggerRefresh = () => {
    refreshing.set(true);
    refreshCount.set(refreshCount() + 1);
    refreshing.set(false);
  };

  return (
    <Scroll
      testID="native_primitives_showcase_root"
      class="flex-1 w-full"
      style={{ backgroundColor: theme().colors.surface }}
      contentStyle={{ padding: 14, gap: 12 }}
      onLayout={(e) => {
        if (e.bounds.size.width > 0) viewportWidth.set(e.bounds.size.width);
      }}
    >
      <View class={isCompact() ? "flex-col gap-[8px]" : "flex-row items-center justify-between"}>
        <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
          NSH-70 原生能力验证面板
        </Text>
        <View class="flex-row gap-[8px]">
          <Button
            testID="nsh70_toggle_zoom_btn"
            variant="tonal"
            label={`缩放 ${zoomScale().toFixed(1)}x`}
            onPress={toggleZoom}
          />
          <Button
            testID="nsh70_trigger_refresh_btn"
            variant="tonal"
            label={`刷新 (${refreshCount()})`}
            onPress={triggerRefresh}
          />
          <Button
            testID="nsh70_toggle_lock_btn"
            variant="outlined"
            label={dockLocked() ? "已锁定布局" : "锁定布局"}
            onPress={() => dockLocked.set(!dockLocked())}
          />
        </View>
      </View>

      <View
        class={isCompact() ? "flex-col gap-[12px]" : "flex-row gap-[12px]"}
        style={isCompact() ? undefined : { height: 220 }}
      >
        {/* 1. Native Scroll Zoom */}
        <View
          class={isCompact() ? "w-full rounded-[14px] overflow-hidden p-[8px]" : "flex-1 rounded-[14px] overflow-hidden p-[8px]"}
          style={{
            height: isCompact() ? 160 : undefined,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text class="text-[11px] font-semibold mb-[6px]" style={{ color: theme().colors.onSurfaceVariant }}>
            1. 原生 Scroll 缩放 (1x–4x)
          </Text>
          <Scroll
            testID="nsh70_zoom_scroll"
            class="flex-1 w-full rounded-[10px]"
            minimumZoomScale={1}
            maximumZoomScale={4}
            ref={(r) => {
              zoomScrollRef = r;
            }}
          >
            <View
              class="w-full h-[140px] items-center justify-center rounded-[10px]"
              style={{ backgroundColor: theme().colors.primaryContainer }}
            >
              <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onPrimaryContainer }}>
                {`缩放比例: ${zoomScale().toFixed(1)}x`}
              </Text>
            </View>
          </Scroll>
        </View>

        {/* 2 & 3. Sticky List + Pull-to-Refresh */}
        <View
          class={isCompact() ? "w-full rounded-[14px] overflow-hidden p-[8px]" : "flex-1 rounded-[14px] overflow-hidden p-[8px]"}
          style={{
            height: isCompact() ? 200 : undefined,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text class="text-[11px] font-semibold mb-[6px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`2 & 3. 吸顶分组 + 下拉刷新 (${viewableSummary()})`}
          </Text>
          <VenireStickyGroupedList
            rows={() => STICKY_ROWS}
            stickyHeaderIndices={stickyIndices}
            refreshing={refreshing}
            onRefresh={triggerRefresh}
            onViewableIndicesChange={(idx) => viewableSummary.set(`可见 ${idx.length} 项`)}
            renderItem={(item) => (
              <View
                class="px-[10px] py-[8px] rounded-[10px]"
                style={{ backgroundColor: theme().colors.surfaceContainer }}
              >
                <Text class="text-[12px] font-medium" style={{ color: theme().colors.onSurface }}>
                  {item.title}
                </Text>
                <Text class="text-[10px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {item.author}
                </Text>
              </View>
            )}
          />
        </View>

        {/* 4. Native Drag & Drop */}
        <View
          class={isCompact() ? "w-full rounded-[14px] p-[8px] gap-[8px]" : "flex-1 rounded-[14px] p-[8px] gap-[8px]"}
          style={{
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text class="text-[11px] font-semibold" style={{ color: theme().colors.onSurfaceVariant }}>
            4. 原生拖放 (dragValue / onDrop)
          </Text>
          <Tree_wrapArtworkDrag
            testID="nsh70_drag_artwork"
            label="拖拽作品 #1042"
            dragPayload={{ kind: "artwork", id: "illust:1042", label: "作品 #1042" }}
          >
            <View class="p-[8px] rounded-[10px]" style={{ backgroundColor: theme().colors.surfaceContainer }}>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurface }}>
                作品 #1042（可拖拽）
              </Text>
            </View>
          </Tree_wrapArtworkDrag>
          <Tree_wrapDownloadDrag
            testID="nsh70_drag_download"
            label="下载任务 #88"
            dragPayload={{ kind: "download", id: "dl:88", label: "下载任务 #88" }}
          >
            <Text class="text-[12px]" style={{ color: theme().colors.onSurface }}>
              下载任务 #88
            </Text>
          </Tree_wrapDownloadDrag>
          <Tree_PtiloSearchDrop_build
            testID="nsh70_search_drop_zone"
            hint="释放到搜索框"
            onDrop={(p) => droppedPayload.set(`已接收: ${p}`)}
          >
            <View
              class="p-[10px] rounded-[12px]"
              style={{
                backgroundColor: theme().colors.surfaceContainerHigh,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
              }}
            >
              <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {droppedPayload()}
              </Text>
            </View>
          </Tree_PtiloSearchDrop_build>
        </View>
      </View>

      {/* 5. DockArea & ResizablePanelGroup */}
      <View
        class={isCompact() ? "flex-col gap-[12px]" : "flex-row gap-[12px]"}
        style={isCompact() ? undefined : { height: 220 }}
      >
        <View class={isCompact() ? "w-full" : "flex-1"} style={isCompact() ? { height: 180 } : undefined}>
          <VenireDockLayoutView
            layout={dockLayout}
            locked={dockLocked}
            compact={isCompact}
            panelTitles={{
              toc: "目录",
              reader: "阅读器",
              gallery: "画廊",
              inspector: "属性检查器",
            }}
            renderPanel={(panel) => (
              <View class="flex-1 p-[10px]">
                <Text class="text-[12px]" style={{ color: theme().colors.onSurface }}>
                  {`面板内容: ${panel.id}`}
                </Text>
              </View>
            )}
            onLayoutChange={(next) => dockLayout.set(next)}
          />
        </View>
        <View style={isCompact() ? { width: "100%", height: 130 } : { width: 380 }}>
          <VenireSplitPane
            leftTitle="左侧导航"
            rightTitle="右侧详情"
            leftSize={150}
            leftContent={<Text class="text-[11px]" style={{ color: theme().colors.onSurface }}>分栏列表</Text>}
            rightContent={<Text class="text-[11px]" style={{ color: theme().colors.onSurface }}>主内容区</Text>}
          />
        </View>
      </View>

      {/* 6. nsh/base ColorPicker, TextView, ToastStack */}
      <View class={isCompact() ? "flex-col gap-[12px]" : "flex-row gap-[12px] items-start"}>
        <VenireColorPickerPanel
          value={selectedHex}
          swatches={["#4C662B", "#6750A4", "#006874", "#B3261E"]}
          onChange={(hex) => selectedHex.set(hex)}
        />
        <View class={isCompact() ? "w-full" : "flex-1"}>
          <VenireMarkdownView
            markdown={() => `### nsh/base TextView\n支持 **Markdown** 与 [文档链接](https://nsh.dev)（${lastLink()}）`}
            onLinkPress={(url) => lastLink.set(url)}
          />
        </View>
        <VenireToastOverlay
          toasts={toasts}
          onDismiss={(id) => toasts.set(toasts().filter((t) => t.id !== id))}
        />
      </View>
    </Scroll>
  );
}

export default function NativePrimitivesShowcase() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      <NativePrimitivesShowcaseBody />
    </VenireExpressiveThemeProvider>
  );
}

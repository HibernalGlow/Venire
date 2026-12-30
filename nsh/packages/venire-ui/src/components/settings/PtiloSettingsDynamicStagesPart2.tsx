import { stageNodes, stagePin } from "./SettingsLiveScene";
/**
 * Reusable Dynamic Stage modules (Part 2) for Ptilo Settings.
 *
 * Covers 5 additional sections matching `settings_dynamic_stage_contract.ts`:
 * - `reader` (排版/双页/翻页方向实时微缩舞台)
 * - `quickReview` (快评卡片手势与按钮布局舞台)
 * - `stackReview` (叠卡评审倾斜角度与阈值舞台)
 * - `pulseHub` (动态脉冲中心开关与密度舞台)
 * - `gestureCommands` (触控手势映射与扇形预览舞台)
 *
 * Reuses `nsh-m3@0.3.3` + `VenireSettingsToggleList` + `SettingsDynamicStageFrame`.
 * Zero hardcoded hex colors: every accent and Canvas stroke tracks `useVenireExpressiveTheme()`.
 */

import { Canvas, Text, View } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Card, Slider, type SliderValue } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../expressive/VenireSettingsToggleList";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";
import {
  SettingsDynamicStageFrame,
  type SettingsDynamicStageStoreBridge,
} from "./PtiloSettingsDynamicStages";
import type { SettingsStageViewMode } from "./settings_dynamic_stage_contract";

const clampInt = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;
const sliderNum = (v: SliderValue): number => (Array.isArray(v) ? v[0] : v);

interface StageProps {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}

/** 1. `reader` — Typography, spread mode & reading direction live miniature stage. */
export function PtiloSettingsReaderLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const layout = () => props.bridge.stringValue("reader.pageMode", "paged");
  const direction = () => props.bridge.stringValue("reader.direction", "ltr");
  const dualPage = () => props.bridge.boolValue("reader.dualPage", false);
  const fontSizeSp = () => props.bridge.numberValue("reader.fontSizeSp", 17);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "reader-dual-page",
      title: "宽屏双页对开",
      description: "桌面或横屏自动并排显示两页漫画",
      leading: <VenireGlyph name="openBook" size={16} color={() => c().primary} />,
      value: dualPage(),
      onChange: (next) => props.bridge.writeSetting("reader.dualPage", next),
    },
    {
      id: "reader-keep-screen-on",
      title: "阅读时保持常亮",
      description: "防止长时间阅读小说或条漫自动息屏",
      leading: <VenireGlyph name="sparkle" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("reader.keepScreenOn", true),
      onChange: (next) => props.bridge.writeSetting("reader.keepScreenOn", next),
    },
  ];

  const anchor = stagePin();
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="reader-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>阅读器实时微缩舞台</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={`${fontSizeSp()}sp · ${direction() === "rtl" ? "从右到左" : "从左到右"}`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        <View ref={anchor.ref} onLayout={anchor.measure} style={{ height: 128, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, borderWidth: 1, borderColor: withAlpha(c().primary, 0.3), padding: 10, flexDirection: "row", columnGap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, borderRadius: 10, backgroundColor: c().surface, padding: 8, justifyContent: "space-between" }}>
            <Text style={{ fontSize: 9.5, fontWeight: "700", color: c().primary }}>{direction() === "rtl" ? "右页" : "左页"}</Text>
            <Text style={{ fontSize: clampInt(fontSizeSp() - 6, 9, 14), color: c().onSurface }}>夜风拂过海面</Text>
            <Badge inline label={layout() === "scroll" ? "条漫" : "分页"} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
          </View>
          {dualPage() ? (
            <View style={{ flex: 1, minWidth: 0, borderRadius: 10, backgroundColor: c().surface, padding: 8, justifyContent: "space-between" }}>
              <Text style={{ fontSize: 9.5, fontWeight: "700", color: c().tertiary }}>{direction() === "rtl" ? "左页" : "右页"}</Text>
              <Text style={{ fontSize: clampInt(fontSizeSp() - 6, 9, 14), color: c().onSurface }}>星轨垂落天际</Text>
              <Badge inline label="双页" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "翻页模式与阅读方向", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>翻页模式与阅读方向</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <ButtonGroup variant="connected" size="extraSmall">
              <ButtonGroupItem testID="reader-mode-paged" label="分页" selected={layout() === "paged"} accessibilityLabel="翻页模式：分页" accessibilityState={{ selected: layout() === "paged" }} onPress={() => props.bridge.writeSetting("reader.pageMode", "paged")} />
              <ButtonGroupItem testID="reader-mode-scroll" label="条漫" selected={layout() === "scroll"} accessibilityLabel="翻页模式：条漫" accessibilityState={{ selected: layout() === "scroll" }} onPress={() => props.bridge.writeSetting("reader.pageMode", "scroll")} />
            </ButtonGroup>
            <ButtonGroup variant="connected" size="extraSmall">
              <ButtonGroupItem testID="reader-dir-ltr" label="从左到右" selected={direction() === "ltr"} accessibilityLabel="阅读方向：从左到右" accessibilityState={{ selected: direction() === "ltr" }} onPress={() => props.bridge.writeSetting("reader.direction", "ltr")} />
              <ButtonGroupItem testID="reader-dir-rtl" label="从右到左" selected={direction() === "rtl"} accessibilityLabel="阅读方向：从右到左" accessibilityState={{ selected: direction() === "rtl" }} onPress={() => props.bridge.writeSetting("reader.direction", "rtl")} />
            </ButtonGroup>
          </View>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>正文字号</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${fontSizeSp()}sp`}</Text>
            </View>
            <Slider value={clampInt(fontSizeSp(), 12, 24)} min={12} max={24} step={1} size="extraSmall" accessibilityLabel={`正文字号，当前 ${clampInt(fontSizeSp(), 12, 24)}sp`} onChange={(e) => props.bridge.writeSetting("reader.fontSizeSp", clampInt(sliderNum(e.value), 12, 24))} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="reader-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="reader" left={left} right={right} />;
}

/** 2. `quickReview` — Fast review card actions & button layout stage. */
export function PtiloSettingsQuickReviewLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const buttonLayout = () => props.bridge.stringValue("quickReview.buttonLayout", "split");
  const autoNext = () => props.bridge.boolValue("quickReview.autoNextBatch", true);
  const swipeHint = () => props.bridge.boolValue("quickReview.showSwipeHint", true);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "qr-auto-next",
      title: "完成后自动下一批",
      description: "当前批次评审完毕立即拉取下一组作品",
      leading: <VenireGlyph name="refresh" size={16} color={() => c().primary} />,
      value: autoNext(),
      onChange: (next) => props.bridge.writeSetting("quickReview.autoNextBatch", next),
    },
    {
      id: "qr-swipe-hint",
      title: "显示滑动方向提示",
      description: "在卡片边缘淡入跳过/收藏/屏蔽角标",
      leading: <VenireGlyph name="gesture" size={16} color={() => c().tertiary} />,
      value: swipeHint(),
      onChange: (next) => props.bridge.writeSetting("quickReview.showSwipeHint", next),
    },
  ];

  const anchor = stagePin();
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="quick-review-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>快评操作布局预览</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={autoNext() ? "自动续批" : "手动续批"} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        <View ref={anchor.ref} onLayout={anchor.measure} style={{ height: 122, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, padding: 12, justifyContent: "space-between", borderWidth: 1, borderColor: withAlpha(c().primary, 0.28) }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            {swipeHint() ? <Badge inline label="← 跳过" containerColor="secondaryContainer" contentColor="onSecondaryContainer" /> : <View />}
            {swipeHint() ? <Badge inline label="收藏 →" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" /> : null}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: buttonLayout() === "center" ? "center" : "space-between", gap: 8 }}>
            <Badge inline label="跳过" containerColor="surfaceContainer" contentColor="onSurfaceVariant" />
            <Badge inline label="留存" containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
            <Badge inline label="收藏" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "底部操作按钮分布", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>底部操作按钮分布</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="qr-layout-split" label="两端分散" selected={buttonLayout() === "split"} accessibilityLabel="按钮分布：两端分散" accessibilityState={{ selected: buttonLayout() === "split" }} onPress={() => props.bridge.writeSetting("quickReview.buttonLayout", "split")} />
            <ButtonGroupItem testID="qr-layout-center" label="居中紧凑" selected={buttonLayout() === "center"} accessibilityLabel="按钮分布：居中紧凑" accessibilityState={{ selected: buttonLayout() === "center" }} onPress={() => props.bridge.writeSetting("quickReview.buttonLayout", "center")} />
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="quick-review-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="quickReview" left={left} right={right} />;
}

/** 3. `stackReview` — Spatial card-stack tilt angle & swipe threshold stage. */
export function PtiloSettingsStackReviewLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const tiltDeg = () => props.bridge.numberValue("stackReview.maxTiltDeg", 12);
  const threshold = () => props.bridge.numberValue("stackReview.swipeThresholdDp", 120);
  const damping = () => props.bridge.stringValue("stackReview.springDamping", "balanced");

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "stack-haptics",
      title: "跨阈值触感反馈",
      description: "卡片滑过触发线时发出轻震动提示",
      leading: <VenireGlyph name="layers" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("stackReview.hapticFeedback", true),
      onChange: (next) => props.bridge.writeSetting("stackReview.hapticFeedback", next),
    },
  ];

  const anchor = stagePin();
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="stack-review-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>叠卡倾斜与阈值舞台</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={`${tiltDeg()}° · ${threshold()}dp`} containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
          </View>
        </View>
        <View ref={anchor.ref} onLayout={anchor.measure} style={{ height: 128, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
          <Canvas
            class="w-[220px] h-[112px]"
            draw={(cx, sz) => {
              const cxm = sz.width / 2;
              const cym = sz.height / 2 + 4;
              cx.save();
              cx.strokeStyle = withAlpha(c().tertiary, 0.55);
              cx.lineWidth = 1.2;
              const offset = Math.min(88, Math.max(40, (threshold() / 200) * 86));
              cx.beginPath(); cx.moveTo(cxm - offset, 12); cx.lineTo(cxm - offset, sz.height - 12); cx.stroke();
              cx.beginPath(); cx.moveTo(cxm + offset, 12); cx.lineTo(cxm + offset, sz.height - 12); cx.stroke();
              cx.fillStyle = withAlpha(c().secondaryContainer, 0.72);
              cx.fillRect(cxm - 38, cym - 36, 76, 72);
              cx.translate(cxm, cym);
              cx.rotate((tiltDeg() * Math.PI) / 180);
              cx.fillStyle = c().primaryContainer;
              cx.fillRect(-38, -36, 76, 72);
              cx.strokeStyle = c().primary;
              cx.lineWidth = 1.8;
              cx.strokeRect(-38, -36, 76, 72);
              cx.restore();
            }}
          />
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "最大倾斜角度", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>最大倾斜角度</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${tiltDeg()}°`}</Text>
            </View>
            <Slider value={clampInt(tiltDeg(), 0, 24)} min={0} max={24} step={2} size="extraSmall" accessibilityLabel={`最大倾斜角度，当前 ${clampInt(tiltDeg(), 0, 24)}°`} onChange={(e) => props.bridge.writeSetting("stackReview.maxTiltDeg", clampInt(sliderNum(e.value), 0, 24))} />
          </View>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>触发阈值</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${threshold()}dp`}</Text>
            </View>
            <Slider value={clampInt(threshold(), 60, 200)} min={60} max={200} step={10} size="extraSmall" accessibilityLabel={`触发阈值，当前 ${clampInt(threshold(), 60, 200)}dp`} onChange={(e) => props.bridge.writeSetting("stackReview.swipeThresholdDp", clampInt(sliderNum(e.value), 60, 200))} />
          </View>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="stack-damping-snappy" label="清脆" selected={damping() === "snappy"} accessibilityLabel="回弹手感：清脆" accessibilityState={{ selected: damping() === "snappy" }} onPress={() => props.bridge.writeSetting("stackReview.springDamping", "snappy")} />
            <ButtonGroupItem testID="stack-damping-balanced" label="均衡" selected={damping() === "balanced"} accessibilityLabel="回弹手感：均衡" accessibilityState={{ selected: damping() === "balanced" }} onPress={() => props.bridge.writeSetting("stackReview.springDamping", "balanced")} />
            <ButtonGroupItem testID="stack-damping-soft" label="柔和" selected={damping() === "soft"} accessibilityLabel="回弹手感：柔和" accessibilityState={{ selected: damping() === "soft" }} onPress={() => props.bridge.writeSetting("stackReview.springDamping", "soft")} />
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="stack-review-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="stackReview" left={left} right={right} />;
}

/** 4. `pulseHub` — Dynamic pulse capsule & notification density stage. */
export function PtiloSettingsPulseHubLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const enabled = () => props.bridge.boolValue("pulseHub.enabled", false);
  const density = () => props.bridge.stringValue("pulseHub.density", "compact");
  const intervalSec = () => props.bridge.numberValue("pulseHub.rotateSeconds", 6);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "pulse-enabled",
      title: "启用动态脉冲中枢",
      description: "在顶栏微胶囊轮播下载进度与关注动态",
      leading: <VenireGlyph name="bell" size={16} color={() => c().primary} />,
      value: enabled(),
      onChange: (next) => props.bridge.writeSetting("pulseHub.enabled", next),
    },
    {
      id: "pulse-pause-hover",
      title: "悬停时暂停轮播",
      description: "桌面端指针移入微胶囊后冻结当前条目",
      leading: <VenireGlyph name="clock" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("pulseHub.pauseOnHover", true),
      onChange: (next) => props.bridge.writeSetting("pulseHub.pauseOnHover", next),
    },
  ];

  const anchor = stagePin();
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="pulse-hub-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>脉冲微胶囊预览</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={enabled() ? `${intervalSec()}s 轮播` : "已关闭"} containerColor={enabled() ? "primaryContainer" : "surfaceContainerHigh"} contentColor={enabled() ? "onPrimaryContainer" : "onSurfaceVariant"} />
          </View>
        </View>
        <View ref={anchor.ref} onLayout={anchor.measure} style={{ height: 112, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, alignItems: "center", justifyContent: "center", rowGap: 8, paddingHorizontal: 10, opacity: enabled() ? 1 : 0.6 }}>
          <View style={{ maxWidth: "100%", paddingHorizontal: density() === "spacious" ? 18 : 12, paddingVertical: density() === "spacious" ? 10 : 6, borderRadius: 999, backgroundColor: c().primaryContainer, flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View style={{ flexShrink: 0 }}>
              <VenireGlyph name="sparkle" size={14} color={() => c().onPrimaryContainer} />
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer, flexShrink: 1 }}>下载队列 3/5 · 关注画师更新</Text>
          </View>
          <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>
            {enabled()
              ? `密度：${density() === "spacious" ? "舒展" : "紧凑"}`
              : "已关闭，开启上方开关即可恢复顶栏脉冲轮播"}
          </Text>
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "微胶囊密度与轮播间隔", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>微胶囊密度与轮播间隔</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="pulse-density-compact" label="紧凑" selected={density() === "compact"} accessibilityLabel="微胶囊密度：紧凑" accessibilityState={{ selected: density() === "compact" }} onPress={() => props.bridge.writeSetting("pulseHub.density", "compact")} />
            <ButtonGroupItem testID="pulse-density-spacious" label="舒展" selected={density() === "spacious"} accessibilityLabel="微胶囊密度：舒展" accessibilityState={{ selected: density() === "spacious" }} onPress={() => props.bridge.writeSetting("pulseHub.density", "spacious")} />
          </ButtonGroup>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>轮播间隔</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${intervalSec()} 秒`}</Text>
            </View>
            <Slider value={clampInt(intervalSec(), 3, 15)} min={3} max={15} step={1} size="extraSmall" accessibilityLabel={`轮播间隔，当前 ${clampInt(intervalSec(), 3, 15)} 秒`} onChange={(e) => props.bridge.writeSetting("pulseHub.rotateSeconds", clampInt(sliderNum(e.value), 3, 15))} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="pulse-hub-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="pulseHub" left={left} right={right} />;
}

/** 5. `gestureCommands` — Touch gesture mapping & radial fan preview stage. */
export function PtiloSettingsGestureCommandsLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const trigger = () => props.bridge.stringValue("gestureCommands.trigger", "rightClick");
  const radiusDp = () => props.bridge.numberValue("gestureCommands.fanRadiusDp", 96);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "gesture-trail",
      title: "显示单笔轨迹光线",
      description: "触发手势时实时绘制主题色贝塞尔尾迹",
      leading: <VenireGlyph name="gesture" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("gestureCommands.showTrail", true),
      onChange: (next) => props.bridge.writeSetting("gestureCommands.showTrail", next),
    },
    {
      id: "gesture-radial-labels",
      title: "扇形菜单显示文字标签",
      description: "关闭后仅保留单色 Glyph 图标",
      leading: <VenireGlyph name="sparkle" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("gestureCommands.showRadialLabels", true),
      onChange: (next) => props.bridge.writeSetting("gestureCommands.showRadialLabels", next),
    },
  ];

  const anchor = stagePin();
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="gesture-commands-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>手势轨迹与扇形预览</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={`${radiusDp()}dp`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        <View ref={anchor.ref} onLayout={anchor.measure} style={{ height: 132, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <Canvas
            class="w-[220px] h-[116px]"
            draw={(cx, sz) => {
              const mx = sz.width / 2;
              const my = sz.height / 2 + 12;
              const r = Math.min(52, Math.max(28, (radiusDp() / 140) * 52));
              cx.save();
              cx.strokeStyle = withAlpha(c().primary, 0.45);
              cx.lineWidth = 1.6;
              cx.beginPath();
              cx.arc(mx, my, r, Math.PI, Math.PI * 2);
              cx.stroke();
              for (const deg of [-150, -120, -90, -60, -30]) {
                const rad = (deg * Math.PI) / 180;
                const nx = mx + Math.cos(rad) * r;
                const ny = my + Math.sin(rad) * r;
                cx.fillStyle = deg === -90 ? c().primary : c().tertiary;
                cx.beginPath();
                cx.arc(nx, ny, deg === -90 ? 7 : 5, 0, Math.PI * 2);
                cx.fill();
              }
              cx.strokeStyle = c().primary;
              cx.lineWidth = 2.6;
              cx.lineCap = "round";
              cx.beginPath();
              cx.moveTo(mx - 64, my - 4);
              cx.bezierCurveTo(mx - 24, my - 46, mx + 24, my - 4, mx + 64, my - 30);
              cx.stroke();
              cx.restore();
            }}
          />
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "触发方式与扇形半径", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>触发方式与扇形半径</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="gesture-trigger-right" label="右键拖动" selected={trigger() === "rightClick"} accessibilityLabel="触发方式：右键拖动" accessibilityState={{ selected: trigger() === "rightClick" }} onPress={() => props.bridge.writeSetting("gestureCommands.trigger", "rightClick")} />
            <ButtonGroupItem testID="gesture-trigger-edge" label="边缘滑动" selected={trigger() === "edgeSwipe"} accessibilityLabel="触发方式：边缘滑动" accessibilityState={{ selected: trigger() === "edgeSwipe" }} onPress={() => props.bridge.writeSetting("gestureCommands.trigger", "edgeSwipe")} />
            <ButtonGroupItem testID="gesture-trigger-long" label="长按唤起" selected={trigger() === "longPress"} accessibilityLabel="触发方式：长按唤起" accessibilityState={{ selected: trigger() === "longPress" }} onPress={() => props.bridge.writeSetting("gestureCommands.trigger", "longPress")} />
          </ButtonGroup>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>扇形半径</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${radiusDp()}dp`}</Text>
            </View>
            <Slider value={clampInt(radiusDp(), 64, 140)} min={64} max={140} step={4} size="extraSmall" accessibilityLabel={`扇形半径，当前 ${clampInt(radiusDp(), 64, 140)}dp`} onChange={(e) => props.bridge.writeSetting("gestureCommands.fanRadiusDp", clampInt(sliderNum(e.value), 64, 140))} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="gesture-commands-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="gestureCommands" left={left} right={right} />;
}

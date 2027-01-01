/**
 * Tab 1: "阅读" (Read) — 1:1 Flutter Rossi `reader_settings_read_tab.dart` + `reader_settings_read_extras.dart`.
 * Reused in Tab 6 (`perComic` / `本作`) for scoped read-mode and auto-read sections.
 */

import { Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  DOWNLOAD,
  FILTER_ALT,
  MENU_BOOK,
  PHOTO_CAMERA,
  PLAY_CIRCLE,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  VenireSettingsCardGroup,
  VenireSettingsChoiceChips,
  VenireSettingsFoldout,
  VenireSettingsNoticeBanner,
  VenireSettingsOptionRow,
  VenireSettingsScrubRow,
  VenireSettingsSectionHeader,
  VenireSettingsSegmentedBar,
  VenireSettingsSwitchRow,
} from "../../../../venire-ui/src/components/settings/VenireSettingsDisclosure";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type {
  ReaderBackgroundMode,
  ReaderImageDecodeMode,
  ReaderPreferencePatch,
} from "../rossi_reader_preferences";
import type {
  RossiReaderSettingsCapabilities,
  RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiReadModeSectionProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly showDescriptions: boolean;
  readonly scope: "global" | "perWork";
  readonly canClearPerWork?: boolean;
  readonly onClearPerWork?: () => void;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiReadModeSection(props: RossiReadModeSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const s = () => props.settings;

  return (
    <View testID="rossi-settings-read-mode-section" class="flex-col" style={{ rowGap: 6 }}>
      <VenireSettingsSectionHeader
        title="阅读模式"
        iconSource={MENU_BOOK}
        trailing={
          props.scope === "perWork" && props.canClearPerWork && props.onClearPerWork ? (
            <Button
              testID="rossi-settings-follow-global"
              accessibilityLabel="跟随全局设置"
              onPress={props.onClearPerWork}
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 4,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSecondaryContainer }}>
                跟随全局
              </Text>
            </Button>
          ) : undefined
        }
      />

      <VenireSettingsCardGroup>
        <VenireSettingsSegmentedBar<number>
          testID="rossi-settings-read-mode-bar"
          selected={s().readMode}
          options={[
            { value: 0, label: "条漫" },
            { value: 1, label: "从左到右" },
            { value: 2, label: "从右到左" },
          ]}
          onSelect={(mode) => props.onPatch({ readMode: mode })}
        />

        <VenireSettingsSwitchRow
          testID="rossi-settings-double-page"
          title="双页模式"
          description="横屏或宽窗口下并排显示两页内容，模拟实体书翻阅体验"
          value={s().doublePageMode}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ doublePageMode: v })}
        />

        {s().doublePageMode && s().readMode !== 0 ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-double-page-seamless"
            title="双页无缝拼接"
            description="移除左右两页之间的中缝间距，适合跨页连图"
            value={s().doublePageSeamless}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ doublePageSeamless: v })}
          />
        ) : null}

        {s().doublePageMode ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-double-page-leading-blank"
            title="首页单页显示"
            description="将封面单独置于第一屏，使后续正文跨页对齐"
            value={s().doublePageLeadingBlank}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ doublePageLeadingBlank: v })}
          />
        ) : null}
      </VenireSettingsCardGroup>
    </View>
  );
}

export interface RossiAutoReadSectionProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiAutoReadSection(props: RossiAutoReadSectionProps) {
  const s = () => props.settings;
  const body = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsSectionHeader title="自动阅读" iconSource={PLAY_CIRCLE} />
      <VenireSettingsSwitchRow
        testID="rossi-settings-auto-scroll"
        title="自动阅读"
        description="开启后按设定间隔自动翻页或向下滚动，点击画面可随时暂停"
        value={s().autoScroll}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ autoScroll: v })}
      />

      {s().autoScroll ? (
        <>
          <VenireSettingsSwitchRow
            testID="rossi-settings-auto-scroll-hide-pause"
            title="隐藏暂停按钮"
            description="自动阅读时隐藏悬浮暂停胶囊，保持画面纯净"
            value={s().autoScrollHidePauseButton}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ autoScrollHidePauseButton: v })}
          />
          <VenireSettingsSwitchRow
            testID="rossi-settings-auto-scroll-smooth"
            title="平滑滚动"
            description="条漫模式下使用连续匀速滚动而非分段步进"
            value={s().autoScrollSmooth}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ autoScrollSmooth: v })}
          />
          <VenireSettingsScrubRow
            testID="rossi-settings-auto-scroll-distance"
            label="条漫滚动距离"
            value={s().autoScrollColumnDistancePercent}
            min={10}
            max={100}
            step={5}
            suffix="% 屏高"
            onChanged={(v) => props.onPatch({ autoScrollColumnDistancePercent: v })}
          />
          <VenireSettingsScrubRow
            testID="rossi-settings-auto-scroll-interval"
            label="条漫滚动间隔"
            value={s().autoScrollColumnIntervalMs}
            min={300}
            max={5000}
            step={100}
            suffix="ms"
            onChanged={(v) => props.onPatch({ autoScrollColumnIntervalMs: v })}
          />
          <VenireSettingsOptionRow<number>
            testID="rossi-settings-auto-scroll-page-interval"
            title="单页翻页间隔"
            value={s().autoScrollPageIntervalMs}
            options={[
              { value: 1000, label: "1s" },
              { value: 2000, label: "2s" },
              { value: 3000, label: "3s" },
              { value: 5000, label: "5s" },
              { value: 8000, label: "8s" },
            ]}
            onChanged={(v) => props.onPatch({ autoScrollPageIntervalMs: v, slideshowIntervalMs: v })}
          />
        </>
      ) : null}
    </View>
  );

  if (props.compact) {
    return (
      <VenireSettingsFoldout
        testID="rossi-foldout-auto-read"
        title="自动阅读"
        summary={s().autoScroll ? "已开启" : "已关闭"}
        iconSource={PLAY_CIRCLE}
        defaultExpanded={true}
      >
        {body}
      </VenireSettingsFoldout>
    );
  }

  return <VenireSettingsCardGroup>{body}</VenireSettingsCardGroup>;
}

export interface RossiSettingsReadTabProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiSettingsReadTab(props: RossiSettingsReadTabProps) {
  const s = () => props.settings;
  const caps = () => props.capabilities;
  const isAmbient = () =>
    s().readerBackgroundMode === "adaptive" || s().readerBackgroundMode === "adaptiveEdge";

  const decodeSummary = () => {
    switch (s().imageDecodeMode) {
      case "screenFit":
        return "适应屏幕";
      case "original":
        return "原图解码";
      case "smart":
      default:
        return "智能高清";
    }
  };

  const decodeNotice = () => {
    switch (s().imageDecodeMode) {
      case "screenFit":
        return "按当前窗口像素尺寸解码，内存占用最低，快速翻页更流畅。";
      case "original":
        return "完整保留原图分辨率解码，放大细节最清晰，内存占用较高。";
      case "smart":
      default:
        return "根据画面比例与缩放倍率自动平衡清晰度与内存占用，推荐默认开启。";
    }
  };

  const experienceActiveCount = () =>
    [
      s().noAnimation,
      s().autoTrimPageMargins,
      s().readFilterEnabled,
      s().einkOptimization,
      s().sidePaddingEnabled,
    ].filter(Boolean).length;

  const preloadSummary = () =>
    caps().hasChapters
      ? `预载 ${s().preloadImageCount} 页 · ${s().preloadChapterCount} 章`
      : `预载 ${s().preloadImageCount} 页`;

  const setBg = (mode: ReaderBackgroundMode) => props.onPatch({ readerBackgroundMode: mode });

  const preloadContent = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsOptionRow<number>
        testID="rossi-settings-preload-images"
        title="图片预加载数量"
        description="提前缓存后方页面，减少翻页等待时间"
        value={s().preloadImageCount}
        options={[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ value: n, label: `${n} 页` }))}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ preloadImageCount: v })}
      />
      {caps().hasChapters ? (
        <VenireSettingsOptionRow<number>
          testID="rossi-settings-preload-chapters"
          title="章节预加载数量"
          description="接近章节末尾时自动预取下一章列表与首屏图片"
          value={s().preloadChapterCount}
          options={[1, 2, 3].map((n) => ({ value: n, label: `${n} 章` }))}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ preloadChapterCount: v })}
        />
      ) : null}
    </View>
  );

  const decodeContent = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsSegmentedBar<ReaderImageDecodeMode>
        testID="rossi-settings-image-decode-bar"
        selected={s().imageDecodeMode}
        options={[
          { value: "smart", label: "智能高清" },
          { value: "screenFit", label: "适应屏幕" },
          { value: "original", label: "原图解码" },
        ]}
        onSelect={(mode) => props.onPatch({ imageDecodeMode: mode })}
      />
      <VenireSettingsNoticeBanner text={decodeNotice()} />
    </View>
  );

  const experienceContent = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsSwitchRow
        testID="rossi-settings-no-animation"
        title="禁用翻页动画"
        description="关闭切页过渡动效，立即呈现目标页面"
        value={s().noAnimation}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ noAnimation: v })}
      />
      <VenireSettingsSwitchRow
        testID="rossi-settings-auto-trim"
        title="自动裁切白边"
        description="自动检测并收窄漫画扫描件四周多余留白"
        value={s().autoTrimPageMargins}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ autoTrimPageMargins: v })}
      />
      <VenireSettingsSwitchRow
        testID="rossi-settings-read-filter"
        title="护眼暗色滤镜"
        description="在画面上方叠加柔和暗层，降低夜间阅读眩光"
        value={s().readFilterEnabled}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ readFilterEnabled: v })}
      />
      {s().readFilterEnabled ? (
        <VenireSettingsScrubRow
          testID="rossi-settings-read-filter-opacity"
          label="滤镜强度"
          value={s().readFilterOpacityPercent}
          min={0}
          max={100}
          step={5}
          suffix="%"
          iconSource={FILTER_ALT}
          onChanged={(v) => props.onPatch({ readFilterOpacityPercent: v })}
        />
      ) : null}
      <VenireSettingsSwitchRow
        testID="rossi-settings-eink"
        title="墨水屏优化"
        description="减少残影与高频重绘，适配电子纸设备"
        value={s().einkOptimization}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ einkOptimization: v })}
      />
      {s().einkOptimization ? (
        <VenireSettingsScrubRow
          testID="rossi-settings-eink-delay"
          label="墨水屏刷新延迟"
          value={s().einkDelayMs}
          min={50}
          max={500}
          step={10}
          suffix="ms"
          onChanged={(v) => props.onPatch({ einkDelayMs: v })}
        />
      ) : null}
      <VenireSettingsSwitchRow
        testID="rossi-settings-side-padding"
        title="画面侧边留白"
        description="在宽屏显示器上为阅读画页两侧增加舒适边距"
        value={s().sidePaddingEnabled}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ sidePaddingEnabled: v })}
      />
      {s().sidePaddingEnabled ? (
        <VenireSettingsScrubRow
          testID="rossi-settings-side-padding-percent"
          label="侧边留白比例"
          value={s().sidePaddingPercent}
          min={0}
          max={30}
          step={5}
          suffix="%"
          onChanged={(v) => props.onPatch({ sidePaddingPercent: v })}
        />
      ) : null}
    </View>
  );

  return (
    <View testID="rossi-settings-tab-read" class="flex-col" style={{ rowGap: props.compact ? 10 : 12 }}>
      {/* Background + Adaptive Ambient Card (matches screenshot top section) */}
      <VenireSettingsCardGroup testID="rossi-settings-background-card">
        <VenireSettingsSegmentedBar<ReaderBackgroundMode>
          testID="rossi-settings-bg-mode-bar"
          selected={isAmbient() ? "auto" : s().readerBackgroundMode}
          options={[
            { value: "auto", label: "自动" },
            { value: "black", label: "黑色" },
            { value: "white", label: "白色" },
            { value: "grey", label: "灰色" },
          ]}
          onSelect={setBg}
        />

        <VenireSettingsChoiceChips<ReaderBackgroundMode>
          testID="rossi-settings-ambient-chips"
          options={[
            {
              value: "adaptive",
              label: "自适应取色",
              selected: s().readerBackgroundMode === "adaptive",
              onPress: () => setBg("adaptive"),
              testID: "rossi-bg-adaptive",
            },
            {
              value: "adaptiveEdge",
              label: "边缘渐变",
              selected: s().readerBackgroundMode === "adaptiveEdge",
              onPress: () => setBg("adaptiveEdge"),
              testID: "rossi-bg-adaptive-edge",
            },
          ]}
        />

        {isAmbient() ? (
          <>
            <VenireSettingsNoticeBanner
              testID="rossi-settings-ambient-notice"
              text={
                caps().sourceKind === "ptilo"
                  ? "把取自插画画面的颜色压暗后再铺成背景，越大越不刺眼"
                  : "把取自画面的颜色压暗后再铺成背景，越大越不刺眼；仅在本地漫画生效"
              }
            />
            <VenireSettingsScrubRow
              testID="rossi-settings-ambient-dim"
              label="背景压暗"
              value={s().readerAmbientDimPercent}
              min={0}
              max={85}
              step={1}
              suffix="%"
              iconSource={FILTER_ALT}
              onChanged={(v) => props.onPatch({ readerAmbientDimPercent: v })}
            />
          </>
        ) : null}
      </VenireSettingsCardGroup>

      {/* Auto Read Foldout */}
      <RossiAutoReadSection
        settings={s()}
        showDescriptions={props.showDescriptions}
        compact={props.compact}
        onPatch={props.onPatch}
      />

      {/* Preload Foldout */}
      {props.compact ? (
        <VenireSettingsFoldout
          testID="rossi-foldout-preload"
          title="预加载"
          summary={preloadSummary()}
          iconSource={DOWNLOAD}
        >
          {preloadContent}
        </VenireSettingsFoldout>
      ) : (
        <VenireSettingsCardGroup>
          <VenireSettingsSectionHeader title="预加载" iconSource={DOWNLOAD} />
          {preloadContent}
        </VenireSettingsCardGroup>
      )}

      {/* Image Decode Mode Foldout */}
      {props.compact ? (
        <VenireSettingsFoldout
          testID="rossi-foldout-decode"
          title="图片解码模式"
          summary={decodeSummary()}
          iconSource={PHOTO_CAMERA}
        >
          {decodeContent}
        </VenireSettingsFoldout>
      ) : (
        <VenireSettingsCardGroup>
          <VenireSettingsSectionHeader title="图片解码模式" iconSource={PHOTO_CAMERA} />
          {decodeContent}
        </VenireSettingsCardGroup>
      )}

      {/* Reading Experience Foldout */}
      {props.compact ? (
        <VenireSettingsFoldout
          testID="rossi-foldout-experience"
          title="阅读体验"
          summary={experienceActiveCount() > 0 ? `已启用 ${experienceActiveCount()} 项` : "默认"}
          iconSource={TUNE}
        >
          {experienceContent}
        </VenireSettingsFoldout>
      ) : (
        <VenireSettingsCardGroup>
          <VenireSettingsSectionHeader title="阅读体验" iconSource={TUNE} />
          {experienceContent}
        </VenireSettingsCardGroup>
      )}

      {/* Reading Mode + Extras */}
      <RossiReadModeSection
        settings={s()}
        showDescriptions={props.showDescriptions}
        scope="global"
        onPatch={props.onPatch}
      />

      <VenireSettingsCardGroup testID="rossi-settings-read-extras">
        <VenireSettingsSwitchRow
          testID="rossi-settings-dir-toggle"
          title="快捷翻页方向按钮"
          description={
            s().readMode === 0
              ? "条漫模式下暂不可用"
              : s().readMode === 2
                ? "当前为左开（从右向左翻页）"
                : "当前为右开（从左向右翻页）"
          }
          value={s().readingDirectionToggle}
          disabled={s().readMode === 0}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ readingDirectionToggle: v })}
        />
        {s().readMode !== 0 ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-swipe-preview"
            title="滑动翻页预览"
            description="横向拖动切页时实时跟随手指/触控板位移"
            value={s().swipePreviewEnabled}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ swipePreviewEnabled: v })}
          />
        ) : null}
        <VenireSettingsSwitchRow
          testID="rossi-settings-local-read-copy"
          title="复制到内置盘后读取"
          description="下次打开本地漫画时先复制到本机缓存，适合慢速外接盘。进度仍记在原书，退出阅读后清理副本。"
          value={s().localReadCopyEnabled}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ localReadCopyEnabled: v })}
        />
        {caps().hasChapters ? (
          <>
            <VenireSettingsSwitchRow
              testID="rossi-settings-read-while-downloading"
              title="边下边看"
              description="章节缓存尚未完成时优先读取已就绪页面"
              value={s().readWhileDownloading}
              showDescriptions={props.showDescriptions}
              onChanged={(v) => props.onPatch({ readWhileDownloading: v })}
            />
            <VenireSettingsSwitchRow
              testID="rossi-settings-boundary-switch-chapter"
              title="翻页自动跨章"
              description="在章节首尾继续翻页时自动切换到上一章或下一章"
              value={s().pageTurnBoundarySwitchChapter}
              showDescriptions={props.showDescriptions}
              onChanged={(v) => props.onPatch({ pageTurnBoundarySwitchChapter: v })}
            />
            <VenireSettingsSwitchRow
              testID="rossi-settings-confirm-chapter-jump"
              title="跨章前确认"
              description="切换章节前弹出轻量确认提示，避免误触跳转"
              value={s().confirmChapterJump}
              showDescriptions={props.showDescriptions}
              onChanged={(v) => props.onPatch({ confirmChapterJump: v })}
            />
          </>
        ) : null}
      </VenireSettingsCardGroup>
    </View>
  );
}

/**
 * Tab 4: "画质" (Picture / AI Enhancement & Tuning) — 1:1 Flutter Rossi `reader_settings_picture_tab.dart` + `super_resolution_section.dart`.
 */

import { Text, View } from "nsh";
import {
  AUTO_AWESOME,
  FILTER_ALT,
  PHOTO_CAMERA,
  STAR,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  VenireSettingsCardGroup,
  VenireSettingsFoldout,
  VenireSettingsNoticeBanner,
  VenireSettingsScrubRow,
  VenireSettingsSectionHeader,
  VenireSettingsSegmentedBar,
  VenireSettingsSwitchRow,
} from "../../../../venire-ui/src/components/settings/VenireSettingsDisclosure";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type { ReaderUpscaleState } from "../rossi_native_session";
import type { ReaderPreferencePatch } from "../rossi_reader_preferences";
import type {
  RossiReaderSettingsActions,
  RossiReaderSettingsCapabilities,
  RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiSettingsPictureTabProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly upscale: ReaderUpscaleState;
  readonly actions: RossiReaderSettingsActions;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiSettingsPictureTab(props: RossiSettingsPictureTabProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const s = () => props.settings;
  const u = () => props.upscale;
  const hasWork = () => props.capabilities.workKey.trim().length > 0;
  const workNoun = () => (props.capabilities.sourceKind === "ptilo" ? "本作品" : "本书");

  const tuningCount = () =>
    [
      s().autoTrimPageMargins,
      s().noAnimation,
      s().readFilterEnabled,
      s().einkOptimization,
    ].filter(Boolean).length;

  const phaseText = () => {
    switch (u().phase) {
      case "applied":
        return `已超分 · ${u().scale}x`;
      case "processing":
      case "queued":
        return "处理中…";
      case "original_preview":
        return "原图对比中";
      case "skipped":
        return u().skipReason ? `已跳过（${u().skipReason}）` : "已跳过";
      case "failed":
        return u().error ? `失败：${u().error}` : "增强失败";
      default:
        return u().bookEnabled ? "待机就绪" : "未启用";
    }
  };

  const tuningBody = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsSwitchRow
        testID="rossi-picture-auto-trim"
        title="自动裁切白边"
        description="自动检测画页四周空白区域并裁切，提升有效画面占比"
        value={s().autoTrimPageMargins}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ autoTrimPageMargins: v })}
      />
      <VenireSettingsSwitchRow
        testID="rossi-picture-no-animation"
        title="禁用翻页动画"
        description="关闭切页过渡动效，直接输出目标帧"
        value={s().noAnimation}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ noAnimation: v })}
      />
      <VenireSettingsSwitchRow
        testID="rossi-picture-read-filter"
        title="护眼暗色滤镜"
        description="叠加柔和暗层缓解高亮度漫画白底刺眼"
        value={s().readFilterEnabled}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ readFilterEnabled: v })}
      />
      {s().readFilterEnabled ? (
        <VenireSettingsScrubRow
          testID="rossi-picture-filter-opacity"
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
        testID="rossi-picture-eink"
        title="墨水屏优化"
        description="降低重绘频率并增加刷新延迟以适配墨水屏"
        value={s().einkOptimization}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ einkOptimization: v })}
      />
      {s().einkOptimization ? (
        <VenireSettingsScrubRow
          testID="rossi-picture-eink-delay"
          label="刷新延迟"
          value={s().einkDelayMs}
          min={50}
          max={500}
          step={10}
          suffix="ms"
          onChanged={(v) => props.onPatch({ einkDelayMs: v })}
        />
      ) : null}
    </View>
  );

  return (
    <View testID="rossi-settings-tab-picture" class="flex-col" style={{ rowGap: props.compact ? 10 : 12 }}>
      {/* AI Super Resolution Hero & Controls */}
      <VenireSettingsCardGroup testID="rossi-picture-sr-section">
        <VenireSettingsSectionHeader
          title="AI 超分辨率"
          iconSource={AUTO_AWESOME}
          trailing={
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor:
                  u().phase === "applied" ? c().primaryContainer : c().surfaceContainerHighest,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    u().phase === "applied" ? c().onPrimaryContainer : c().onSurfaceVariant,
                }}
              >
                {phaseText()}
              </Text>
            </View>
          }
        />

        <VenireSettingsSwitchRow
          testID="rossi-picture-book-upscale"
          title={`${workNoun()}启用 AI 超分`}
          description={
            hasWork()
              ? `仅对${workNoun()}生效，不影响其他作品的全局默认配置`
              : "当前未关联作品标识，将跟随全局超分开关"
          }
          value={u().bookEnabled}
          showDescriptions={props.showDescriptions}
          onChanged={() => props.actions.onToggleUpscale?.()}
        />

        <VenireSettingsSwitchRow
          testID="rossi-picture-force-upscale"
          title="临时强制超分"
          description="忽略分辨率阈值，强制对当前画页执行超分放大"
          value={u().forceUpscale}
          showDescriptions={props.showDescriptions}
          onChanged={() => props.actions.onToggleForceUpscale?.()}
        />

        {u().bookEnabled || u().denoiseEnabled ? (
          <VenireSettingsSwitchRow
            testID="rossi-picture-original-preview"
            title="原图对比"
            description="临时切回未处理的原图轨以对比画质提升"
            value={u().originalPreview}
            showDescriptions={props.showDescriptions}
            onChanged={() => props.actions.onToggleOriginalPreview?.()}
          />
        ) : null}

        <VenireSettingsSwitchRow
          testID="rossi-picture-global-auto-upscale"
          title="全局自动超分"
          description="新打开的作品默认自动开启 AI 超分辨率处理"
          value={Boolean(u().autoEnabled)}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.actions.onSetUpscaleAuto?.(v)}
        />

        <VenireSettingsSwitchRow
          testID="rossi-picture-conditional-upscale"
          title="按分辨率条件触发"
          description="仅当原图短边低于下方设定阈值时才执行超分，节省算力"
          value={Boolean(u().conditionalEnabled)}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.actions.onSetUpscaleConditional?.(v)}
        />

        <View class="flex-col" style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurfaceVariant }}>
            分辨率触发阈值
          </Text>
          <VenireSettingsSegmentedBar<"720P" | "1080P" | "1440P" | "不限">
            testID="rossi-picture-threshold-bar"
            selected={u().resolutionThreshold ?? "720P"}
            options={[
              { value: "720P", label: "720P" },
              { value: "1080P", label: "1080P" },
              { value: "1440P", label: "1440P" },
              { value: "不限", label: "不限" },
            ]}
            onSelect={(threshold) => props.actions.onSetUpscaleThreshold?.(threshold)}
          />
        </View>
      </VenireSettingsCardGroup>

      {/* AI JPEG Denoise */}
      <VenireSettingsFoldout
        testID="rossi-foldout-denoise"
        title="AI JPEG 降噪"
        summary={u().denoiseEnabled ? "已开启" : "已关闭"}
        iconSource={STAR}
        defaultExpanded={!props.compact}
      >
        <VenireSettingsSwitchRow
          testID="rossi-picture-denoise"
          title="启用压缩噪点清理"
          description="在超分前移除低码率 JPEG 压缩块状伪影与蚊式噪点"
          value={u().denoiseEnabled}
          showDescriptions={props.showDescriptions}
          onChanged={() => props.actions.onToggleDenoise?.()}
        />
      </VenireSettingsFoldout>

      {/* Image Tuning */}
      {props.compact ? (
        <VenireSettingsFoldout
          testID="rossi-foldout-image-tuning"
          title="画面调节"
          summary={tuningCount() > 0 ? `已启用 ${tuningCount()} 项` : "默认"}
          iconSource={TUNE}
        >
          {tuningBody}
        </VenireSettingsFoldout>
      ) : (
        <VenireSettingsCardGroup>
          <VenireSettingsSectionHeader title="画面调节" iconSource={TUNE} />
          {tuningBody}
        </VenireSettingsCardGroup>
      )}

      {/* Current Page Image Info */}
      <VenireSettingsCardGroup testID="rossi-picture-current-info">
        <VenireSettingsSectionHeader title="当前画页信息" iconSource={PHOTO_CAMERA} />
        <VenireSettingsNoticeBanner
          text={
            u().sourceWidth > 0 && u().sourceHeight > 0
              ? `原图尺寸：${u().sourceWidth} × ${u().sourceHeight}${
                  u().enhancedWidth > 0 ? ` → 增强后：${u().enhancedWidth} × ${u().enhancedHeight}` : ""
                }${u().modelId ? ` · 模型：${u().modelId}` : ""}`
              : "打开画页并完成解码后将在此显示原图与增强管线分辨率信息。"
          }
        />
      </VenireSettingsCardGroup>
    </View>
  );
}

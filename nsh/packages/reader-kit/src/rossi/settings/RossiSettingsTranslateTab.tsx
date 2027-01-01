/**
 * Tab 5: "翻译" (OCR & Page Translation) — 1:1 Flutter Rossi `reader_settings_translate_tab.dart` + `translate_section.dart`.
 */

import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { LinearProgressIndicator } from "nsh-m3";
import {
  FAST_FORWARD,
  LAYERS,
  TRANSLATE,
} from "nsh-m3/icons/rounded";
import {
  VenireSettingsCardGroup,
  VenireSettingsNoticeBanner,
  VenireSettingsSectionHeader,
  VenireSettingsSegmentedBar,
  VenireSettingsSwitchRow,
} from "../../../../venire-ui/src/components/settings/VenireSettingsDisclosure";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type {
  ReaderTranslateState,
  TranslateDisplayMode,
} from "../rossi_native_session";
import type {
  RossiReaderSettingsActions,
  RossiReaderSettingsCapabilities,
} from "./rossi_reader_settings_types";

export interface RossiSettingsTranslateTabProps {
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly translate: ReaderTranslateState;
  readonly actions: RossiReaderSettingsActions;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
}

export function RossiSettingsTranslateTab(props: RossiSettingsTranslateTabProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const tr = () => props.translate;
  const isPtilo = () => props.capabilities.sourceKind === "ptilo";
  const batchTitle = () => (isPtilo() ? "整作多页预译" : "整章后台预译");

  const batchProgress = () => {
    const total = Math.max(1, tr().chapterTotal);
    return Math.max(0, Math.min(1, tr().chapterDone / total));
  };

  const statusHeadline = () =>
    tr().autoTranslatePage ? "翻页自动翻译已开启" : "按需触发 OCR 漫画翻译";

  const phasePill = () => {
    switch (tr().phase) {
      case "showing":
        return "当前页已译";
      case "building":
        return "翻译中…";
      case "blocked_by_original_preview":
        return "原图对比中暂停";
      case "failed":
        return "翻译失败";
      default:
        return "待机";
    }
  };

  return (
    <View testID="rossi-settings-tab-translate" class="flex-col" style={{ rowGap: props.compact ? 10 : 12 }}>
      {/* Overview Banner */}
      <VenireSettingsCardGroup testID="rossi-translate-overview-banner">
        <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
          <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
              {statusHeadline()}
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {`目标语言：${tr().targetLang} · ${phasePill()}`}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: tr().pageEnabled ? c().primaryContainer : c().surfaceContainerHighest,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: tr().pageEnabled ? c().onPrimaryContainer : c().onSurfaceVariant,
              }}
            >
              {tr().pageEnabled ? "译文开启" : "原图"}
            </Text>
          </View>
        </View>
      </VenireSettingsCardGroup>

      {/* Core Translate Controls */}
      <VenireSettingsCardGroup testID="rossi-translate-core-section">
        <VenireSettingsSectionHeader title="漫画翻译" iconSource={TRANSLATE} />
        <VenireSettingsSwitchRow
          testID="rossi-translate-page-switch"
          title="翻译当前页"
          description="对当前画页执行气泡检测、OCR 识别与译文回填"
          value={tr().pageEnabled}
          showDescriptions={props.showDescriptions}
          onChanged={() => props.actions.onTogglePageTranslation?.()}
        />
        <VenireSettingsSwitchRow
          testID="rossi-translate-auto-page-switch"
          title="翻页自动翻译"
          description="翻到新页面后自动触发翻译；默认关闭以节省推理耗时"
          value={Boolean(tr().autoTranslatePage)}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.actions.onSetTranslateAutoPage?.(v)}
        />
        <VenireSettingsSwitchRow
          testID="rossi-translate-skip-inpaint-switch"
          title="轻量覆盖（跳过 LaMa 擦字）"
          description="仅检测识别并叠层覆盖译文，省去擦字模型显存与耗时"
          value={Boolean(tr().skipInpaint)}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.actions.onSetTranslateSkipInpaint?.(v)}
        />
        <VenireSettingsSwitchRow
          testID="rossi-translate-bilingual-switch"
          title="双语对照侧栏"
          description="在阅读界面右侧展开原文与译文气泡逐条对照列表"
          value={tr().bilingualOpen}
          showDescriptions={props.showDescriptions}
          onChanged={() => props.actions.onToggleBilingualPanel?.()}
        />
      </VenireSettingsCardGroup>

      {/* Display Mode & Pipeline Stage */}
      <VenireSettingsCardGroup testID="rossi-translate-pipeline-section">
        <VenireSettingsSectionHeader title="渲染与管线阶段" iconSource={LAYERS} />
        <View class="flex-col" style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurfaceVariant }}>
            译文显示方式
          </Text>
          <VenireSettingsSegmentedBar<TranslateDisplayMode>
            testID="rossi-translate-display-mode"
            selected={tr().displayMode}
            options={[
              { value: "overlay", label: "气泡叠层" },
              { value: "baked", label: "嵌字烘焙" },
            ]}
            onSelect={(mode) => props.actions.onSetTranslationDisplayMode?.(mode)}
          />
        </View>

        <View class="flex-col" style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurfaceVariant }}>
            预译处理阶段
          </Text>
          <VenireSettingsSegmentedBar<"ocr" | "inpaint" | "translate">
            testID="rossi-translate-stage-bar"
            selected={tr().preprocessStage ?? "translate"}
            options={[
              { value: "ocr", label: "仅 OCR" },
              { value: "inpaint", label: "OCR + 擦字" },
              { value: "translate", label: "完整翻译" },
            ]}
            onSelect={(stage) => props.actions.onSetTranslatePreprocessStage?.(stage)}
          />
        </View>
      </VenireSettingsCardGroup>

      {/* Batch Pre-translate Section */}
      <VenireSettingsCardGroup testID="rossi-translate-batch-section">
        <VenireSettingsSectionHeader title={batchTitle()} iconSource={FAST_FORWARD} />
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          {tr().chapterPhase === "running"
            ? `正在后台预译：${tr().chapterDone} / ${tr().chapterTotal} 页`
            : tr().chapterPhase === "paused"
              ? `预译已暂停：${tr().chapterDone} / ${tr().chapterTotal} 页`
              : tr().chapterPhase === "completed"
                ? `预译已完成：共 ${tr().chapterTotal} 页`
                : "提前在后台完成剩余页面翻译，翻页时秒开译文。"}
        </Text>

        {tr().chapterPhase === "running" || tr().chapterPhase === "paused" ? (
          <LinearProgressIndicator progress={batchProgress()} />
        ) : null}

        <View class="flex-row flex-wrap items-center" style={{ columnGap: 8, rowGap: 8 }}>
          {tr().chapterPhase !== "running" ? (
            <Button
              testID="rossi-translate-batch-start"
              accessibilityLabel={`开始${batchTitle()}`}
              onPress={() => props.actions.onStartChapterPreTranslate?.()}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c().primaryContainer,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onPrimaryContainer }}>
                {tr().chapterPhase === "paused" ? "继续预译" : "开始预译"}
              </Text>
            </Button>
          ) : (
            <Button
              testID="rossi-translate-batch-pause"
              accessibilityLabel="暂停预译"
              onPress={() => props.actions.onPauseChapterPreTranslate?.()}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSecondaryContainer }}>
                暂停
              </Text>
            </Button>
          )}

          {tr().chapterPhase !== "idle" ? (
            <Button
              testID="rossi-translate-batch-stop"
              accessibilityLabel="停止预译"
              onPress={() => props.actions.onStopChapterPreTranslate?.()}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerHighest,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurface }}>
                停止
              </Text>
            </Button>
          ) : null}
        </View>

        {tr().notice ? <VenireSettingsNoticeBanner text={tr().notice!} /> : null}
        {tr().error ? <VenireSettingsNoticeBanner tone="warning" text={tr().error!} /> : null}
      </VenireSettingsCardGroup>
    </View>
  );
}

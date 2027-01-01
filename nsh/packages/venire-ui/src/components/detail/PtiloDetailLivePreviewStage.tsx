// _LiveDetailToolbarPreview uses the production strip and a 68% sample.
import { Text, View } from "nsh";
import { Button, Icon } from "nsh-m3";
import { ARROW_BACK, REFRESH } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import type { PtiloDetailZoneConfig, PtiloImageLoadFrameConfig } from "./detail_customizer_contract";
import { detailAlphaBlend, detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";
import { loadLabel, PtiloImageLoadProgressBadge } from "./PtiloDetailImageLoadProgressCard";
import { PtiloDetailDanmaku } from "./PtiloDetailDanmaku";
import { PtiloDetailQuickStripToolbar } from "./PtiloImageDetailPageParts";

export interface PtiloDetailLivePreviewStageProps {
  readonly scheme: () => VenireDetailScheme;
  readonly zone?: () => PtiloDetailZoneConfig;
  readonly imageLoadFrame: () => PtiloImageLoadFrameConfig;
  readonly danmakuEnabled: () => boolean;
  readonly isGlobalScope: () => boolean;
  readonly hasSceneOverride: () => boolean;
  readonly onReset: () => void;
}

const previewItems = [
  {source: "tags", text: "#白面鸮"},
  {source: "comments", text: "构图好棒"},
] as const;
const previewOnly = () => {};

export function PtiloDetailLivePreviewStage(props: PtiloDetailLivePreviewStageProps) {
  const s = props.scheme;
  const frame = props.imageLoadFrame;
  const centered = () => props.zone?.().position === "floatingCenter" ||
    props.zone?.().presentationStyle === "floatingCenter";
  const resetLabel = () => props.isGlobalScope()
    ? loadLabel("reset_global", "重置全局默认") : loadLabel("reset_scope", "恢复跟随默认");
  const accent = () => frame().style === "energy" ? s().tertiary
    : frame().style === "static" ? s().outline : s().primary;
  return (
    <View testID="detail-live-settings-preview" class="gap-[6px]">
      <View class="w-full relative overflow-hidden"
        style={{height: 100, borderRadius: 14,
          backgroundColor: detailAlphaBlend(s().primary, s().isDark ? 0.32 : 0.2, s().surfaceContainerHigh),
          borderWidth: frame().enabled ? 2 : 0, borderColor: accent()}}>
        {props.danmakuEnabled() ? (
          <PtiloDetailDanmaku scheme={s} items={previewItems} paint={{maxLanes: 2}}/>
        ) : null}
        {centered() ? (
          <View class="absolute top-[6px] left-[6px] flex-row items-center gap-[3px] px-[8px] py-[3px] rounded-full"
            style={{backgroundColor: detailHexAlpha(s().surfaceContainerHighest, 0.9)}}>
            <Icon source={ARROW_BACK} size={11} color={s().onSurface}/>
            <Text class="text-[10px] font-bold" style={{color: s().onSurface}}>{tr("common.back")}</Text>
          </View>
        ) : null}
        {!frame().enabled || frame().showCenterIndicator ? (
          <View class={frame().enabled ? "absolute inset-0 items-center justify-center" : "absolute bottom-[10px] right-[10px]"}>
            <PtiloImageLoadProgressBadge indicatorStyle={frame().indicatorStyle} progress={0.68}
              showPercentage={frame().showPercentage} scheme={s}/>
          </View>
        ) : null}
      </View>
      <View class="rounded-[14px] py-[4px]" style={{backgroundColor: s().surfaceContainerHigh, pointerEvents: "none"}}>
        <PtiloDetailQuickStripToolbar previewOnly zone={props.zone} scheme={s}
          pageCount={1} commentsCount={0} customizeActive={false} commentsActive={false}
          danmaku={props.danmakuEnabled()} toggleDanmaku={previewOnly} edit={previewOnly}
          onPopDetail={previewOnly} onOpenReader={previewOnly} onToggleExpand={() => false}
          onOpenInspector={previewOnly} onCycleLayout={previewOnly} onClose={previewOnly}/>
      </View>
      <View class="items-center">
        <Button testID="detail-customizer-reset-scope" variant="text" size="small"
          disabled={!props.isGlobalScope() && !props.hasSceneOverride()}
          label={resetLabel()} leadingIcon={<Icon source={REFRESH} size={14} color={s().primary}/>}
          onPress={props.onReset}/>
      </View>
    </View>
  );
}

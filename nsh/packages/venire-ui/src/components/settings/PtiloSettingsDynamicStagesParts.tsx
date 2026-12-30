import { stageNodes, stageTarget } from "./SettingsLiveScene";
/**
 * Shared Dynamic Stage frame, leader-line canvas, and standalone stage subcomponents
 * split out from `PtiloSettingsDynamicStages.tsx` to keep module size cohesive.
 *
 * Strictly reuses:
 * - `nsh-m3@0.3.3` primitives (`Badge`, `ButtonGroup`, `ButtonGroupItem`, `Card`)
 * - `useVenireExpressiveTheme` / `VenireSettingsToggleList` / `VenireGlyph`
 * - `settings_dynamic_stage_contract.ts`
 *
 * Zero hardcoded hex colors.
 */

import { Text, View } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../expressive/VenireSettingsToggleList";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";
import {
  SETTINGS_STAGE_VIEW_MODES,
  getSettingsStageSectionSpec,
  type PtiloDynamicStageSectionId,
  type SettingsStageViewMode,
} from "./settings_dynamic_stage_contract";

export interface SettingsDynamicStageStoreBridge {
  readonly boardSnapshot?: (save: boolean) => Promise<number | null>;
  readonly translateExample?: (model: string) => Promise<string[]>;
  readonly stringValue: (key: string, fallback: string) => string;
  readonly boolValue: (key: string, fallback: boolean) => boolean;
  readonly numberValue: (key: string, fallback: number) => number;
  readonly writeSetting: (key: string, value: unknown) => void;
  readonly toggleBool: (key: string, fallback?: boolean) => void;
}

import { SettingsDynamicStageFrame } from "./SettingsLiveScene";
export { SettingsDynamicStageFrame, SettingsStageLeaderLines, type SettingsDynamicStageFrameProps } from "./SettingsLiveScene";

/** Live diagnostics & telemetry preview stage for `diagnostics`. */
export function PtiloSettingsDiagnosticsLiveStage(props: {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const logLevel = () => props.bridge.stringValue("diagnostics.logLevel", "INFO");
  const logLevelLabel = (lvl: string) =>
    lvl === "DEBUG" ? "调试" : lvl === "WARN" ? "警告" : "常规";
  const targetHz = () => props.bridge.numberValue("performance.targetHz", 60);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "diag-fps-overlay",
      title: "显示实时帧率叠层",
      description: "在画布右上角叠加当前帧时间与丢帧统计",
      leading: <VenireGlyph name="speed" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("diagnostics.fpsOverlay", false),
      onChange: (next) => props.bridge.writeSetting("diagnostics.fpsOverlay", next),
    },
    {
      id: "diag-net-log",
      title: "记录详细网络诊断日志",
      description: "采集 HTTP/2 调度、DoH 与镜像竞速耗时",
      leading: <VenireGlyph name="bug" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("diagnostics.verboseNetworkLog", false),
      onChange: (next) => props.bridge.writeSetting("diagnostics.verboseNetworkLog", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ padding: 12, borderRadius: 14, backgroundColor: c().surfaceContainerHigh, rowGap: 6 }}>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
        {`主题种子：${themeState().seed} · 风格：${themeState().isEnergy ? "EnergyUI" : "M3E"}`}
      </Text>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
        {`日志级别：${logLevelLabel(logLevel())} · 配置真源：~/.freya/`}
      </Text>
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
            运行时状态摘要
          </Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={`${targetHz()} Hz`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        {anchor.live()}
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "日志采集级别", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            日志采集级别
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            {(["INFO", "WARN", "DEBUG"] as const).map((lvl) => (
              <ButtonGroupItem
                testID={`diag-level-${lvl.toLowerCase()}`}
                label={logLevelLabel(lvl)}
                selected={logLevel() === lvl}
                accessibilityLabel={`日志采集级别：${logLevelLabel(lvl)}`}
                accessibilityState={{ selected: logLevel() === lvl }}
                onPress={() => props.bridge.writeSetting("diagnostics.logLevel", lvl)}
              />
            ))}
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="diagnostics-toggle-list" items={toggleItems()} />
    ) },
  );

  return (
    <SettingsDynamicStageFrame
      mode={props.mode}
      compact={props.compact}
      variant="diagnostics"
      left={left}
      right={right}
    />
  );
}

/** Contract-backed compact stage card replacing single-switch fallbacks across remaining sections. */
export function PtiloSettingsStageFallbackCard(props: {
  readonly sectionId: PtiloDynamicStageSectionId;
  readonly glyph: VenireGlyphName;
  readonly badge: string;
  readonly bridge: SettingsDynamicStageStoreBridge;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const spec = getSettingsStageSectionSpec(props.sectionId);
  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: `section-${props.sectionId}-enabled`,
      title: `启用${spec.title}`,
      description: spec.subtitle,
      leading: <VenireGlyph name={props.glyph} size={16} color={() => c().primary} />,
      value: props.bridge.boolValue(`sections.${props.sectionId}.enabled`, true),
      onChange: (next) => props.bridge.writeSetting(`sections.${props.sectionId}.enabled`, next),
    },
  ];

  return (
    <Card variant="filled" radius={18} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
            <VenireGlyph name={props.glyph} size={16} color={() => c().primary} />
            <Text style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              {spec.title}
            </Text>
          </View>
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline
              label={props.badge}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          </View>
        </View>
        <VenireSettingsToggleList
          testID={`fallback-toggle-${props.sectionId}`}
          items={toggleItems()}
        />
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {props.bridge.boolValue(`sections.${props.sectionId}.enabled`, true)
            ? "已启用当前分组，可随时在对应动态舞台中调整细节。"
            : "当前分组已停用，开启上方开关即可恢复默认体验。"}
        </Text>
      </View>
    </Card>
  );
}

/**
 * Tab 3: "界面" (Screen / HUD) — 1:1 Flutter Rossi `reader_settings_info_tab.dart` + `reader_settings_screen_tab.dart`.
 * Includes the live HUD preview stage mirroring top bar opacity, side padding,
 * page info badge placement/opacity/fontSize, thumbnail strip, and 3px bottom edge progress bar + glow.
 */

import { Text, View } from "nsh";
import {
  DASHBOARD,
  GRID_VIEW,
  VIEW_DAY,
  VIEW_LIST,
} from "nsh-m3/icons/rounded";
import {
  VenireSettingsCardGroup,
  VenireSettingsNoticeBanner,
  VenireSettingsScrubRow,
  VenireSettingsSectionHeader,
  VenireSettingsSegmentedBar,
  VenireSettingsSwitchRow,
} from "../../../../venire-ui/src/components/settings/VenireSettingsDisclosure";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type {
  ReaderInfoHorizontalPosition,
  ReaderInfoVerticalPosition,
  ReaderPreferencePatch,
} from "../rossi_reader_preferences";
import type {
  RossiReaderSettingsActions,
  RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiSettingsScreenTabProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly actions: RossiReaderSettingsActions;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiSettingsScreenTab(props: RossiSettingsScreenTabProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const s = () => props.settings;

  const infoParts = () => {
    const list: string[] = [];
    if (s().pageInfoShowPage) list.push("14 / 32");
    if (s().pageInfoShowNetwork) list.push("Wi-Fi");
    if (s().pageInfoShowBattery) list.push("86%");
    if (s().pageInfoShowTime) list.push("21:10");
    return list;
  };
  const infoText = () => infoParts().join(" · ");
  const allHidden = () => infoParts().length === 0;
  const isTop = () => s().pageInfoVerticalPosition === "top";
  const isCenter = () => s().pageInfoHorizontalPosition === "center";
  const sidePadPreview = () =>
    s().sidePaddingEnabled ? Math.min(36, Math.round(s().sidePaddingPercent * 1.1)) : 0;
  const topBarOpacity = () =>
    s().transparentTopBar ? Math.max(0.12, s().topBarScrimOpacityPercent / 100) : 0.9;
  const badgeOpacity = () => Math.max(0.2, Math.min(1, s().pageInfoOpacityPercent / 100));
  const badgeFontSize = () => Math.max(9, Math.min(14, Math.round(s().pageInfoFontSize * 0.78)));
  const badgeAlign = (): "flex-start" | "center" | "flex-end" =>
    s().pageInfoHorizontalPosition === "left"
      ? "flex-start"
      : s().pageInfoHorizontalPosition === "center"
        ? "center"
        : "flex-end";

  return (
    <View testID="rossi-settings-tab-screen" class="flex-col" style={{ rowGap: props.compact ? 10 : 12 }}>
      {/* Live HUD Preview Stage */}
      <VenireSettingsCardGroup testID="rossi-hud-live-preview">
        <VenireSettingsSectionHeader
          title="界面实时预览"
          iconSource={VIEW_DAY}
          trailing={
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              {`${isTop() ? "顶部" : "底部"} · ${
                s().pageInfoHorizontalPosition === "left"
                  ? "左侧"
                  : s().pageInfoHorizontalPosition === "center"
                    ? "居中"
                    : "右侧"
              } · ${s().pageInfoOpacityPercent}% · ${s().pageInfoFontSize}px`}
            </Text>
          }
        />

        <View
          style={{
            height: 110,
            borderRadius: 14,
            backgroundColor: c().surfaceContainerLowest,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            overflow: "hidden",
            position: "relative",
          }}
        >
          {/* Simulated page spread + side padding */}
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: sidePadPreview(),
              right: sidePadPreview(),
              backgroundColor: c().surfaceContainerLow,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              columnGap: 6,
            }}
          >
            <View
              style={{
                width: 44,
                height: 58,
                borderRadius: 6,
                backgroundColor: c().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: c().outlineVariant,
              }}
            />
            <View
              style={{
                width: 44,
                height: 58,
                borderRadius: 6,
                backgroundColor: c().surfaceContainerHighest,
                borderWidth: 1,
                borderColor: c().outlineVariant,
              }}
            />
          </View>

          {/* Simulated Top Bar */}
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 18,
              paddingHorizontal: 8,
              backgroundColor: c().surfaceContainerHigh,
              opacity: topBarOpacity(),
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                width: 30,
                height: 4,
                borderRadius: 999,
                backgroundColor: c().onSurfaceVariant,
              }}
            />
            <View
              style={{
                width: 12,
                height: 4,
                borderRadius: 999,
                backgroundColor: c().primary,
              }}
            />
          </View>

          {/* Simulated Page Info Badge */}
          {infoText().length > 0 ? (
            <View
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                top: isTop() ? (s().pageInfoTopInStatusBar ? 2 : 22) : undefined,
                bottom: !isTop()
                  ? s().showThumbnailStrip
                    ? 24
                    : s().showBottomProgressBar
                      ? 10
                      : 6
                  : undefined,
                alignItems: badgeAlign(),
              }}
            >
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: c().surfaceContainerHighest,
                  borderWidth: 1,
                  borderColor: c().outlineVariant,
                  opacity: badgeOpacity(),
                }}
              >
                <Text
                  style={{
                    fontSize: badgeFontSize(),
                    fontWeight: "600",
                    color: c().onSurface,
                  }}
                >
                  {infoText()}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Simulated Thumbnail Strip */}
          {s().showThumbnailStrip ? (
            <View
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                bottom: s().showBottomProgressBar ? 8 : 4,
                flexDirection: "row",
                justifyContent: "center",
                columnGap: 4,
              }}
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <View
                  style={{
                    width: s().thumbnailStripOriginalAspectRatio ? (i % 2 === 0 ? 10 : 14) : 12,
                    height: 12,
                    borderRadius: 3,
                    backgroundColor: i === 2 ? c().primary : c().surfaceContainerHighest,
                  }}
                />
              ))}
            </View>
          ) : null}

          {/* Simulated 3px Bottom Edge Progress Bar */}
          {s().showBottomProgressBar ? (
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: 3,
                backgroundColor: c().surfaceContainerHighest,
              }}
            >
              <View
                style={{
                  width: "44%",
                  height: 3,
                  backgroundColor: c().primary,
                  boxShadow: s().bottomProgressBarGlow
                    ? `0px 0px 8px 1px ${c().primary}`
                    : undefined,
                }}
              />
            </View>
          ) : null}
        </View>
      </VenireSettingsCardGroup>

      {/* Info Display Toggles */}
      <VenireSettingsCardGroup testID="rossi-settings-info-visibility">
        <VenireSettingsSectionHeader title="信息条显示内容" iconSource={VIEW_DAY} />
        <VenireSettingsSwitchRow
          testID="rossi-settings-info-page"
          title="页码"
          description="在阅读界面角标显示当前页码与总页数"
          value={s().pageInfoShowPage}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ pageInfoShowPage: v })}
        />
        <VenireSettingsSwitchRow
          testID="rossi-settings-info-network"
          title="网络状态"
          description="在信息条中显示当前 Wi-Fi / 移动网络状态"
          value={s().pageInfoShowNetwork}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ pageInfoShowNetwork: v })}
        />
        <VenireSettingsSwitchRow
          testID="rossi-settings-info-battery"
          title="电量"
          description="在信息条中显示设备剩余电量"
          value={s().pageInfoShowBattery}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ pageInfoShowBattery: v })}
        />
        <VenireSettingsSwitchRow
          testID="rossi-settings-info-time"
          title="当前时间"
          description="沉浸全屏阅读时随时查看当前时钟"
          value={s().pageInfoShowTime}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ pageInfoShowTime: v })}
        />
        {allHidden() ? (
          <VenireSettingsNoticeBanner
            tone="warning"
            text="所有信息条字段均已隐藏，沉浸模式下将不显示角标。"
          />
        ) : null}
      </VenireSettingsCardGroup>

      {/* Info Bar Placement & Style */}
      <VenireSettingsCardGroup testID="rossi-settings-info-placement">
        <VenireSettingsSectionHeader title="信息条位置与样式" iconSource={GRID_VIEW} />
        <VenireSettingsSegmentedBar<ReaderInfoVerticalPosition>
          testID="rossi-settings-info-vpos"
          selected={s().pageInfoVerticalPosition}
          options={[
            { value: "top", label: "顶部" },
            { value: "bottom", label: "底部" },
          ]}
          onSelect={(v) => props.onPatch({ pageInfoVerticalPosition: v })}
        />
        <VenireSettingsSegmentedBar<ReaderInfoHorizontalPosition>
          testID="rossi-settings-info-hpos"
          selected={s().pageInfoHorizontalPosition}
          options={[
            { value: "left", label: "靠左" },
            { value: "center", label: "居中" },
            { value: "right", label: "靠右" },
          ]}
          onSelect={(v) => props.onPatch({ pageInfoHorizontalPosition: v })}
        />
        <VenireSettingsScrubRow
          testID="rossi-settings-info-edge-padding"
          label="边缘边距"
          value={s().pageInfoEdgePadding}
          min={0}
          max={48}
          step={2}
          suffix="px"
          enabled={!isCenter()}
          onChanged={(v) => props.onPatch({ pageInfoEdgePadding: v })}
        />
        <VenireSettingsScrubRow
          testID="rossi-settings-info-opacity"
          label="信息条背景透明度"
          value={s().pageInfoOpacityPercent}
          min={20}
          max={100}
          step={2}
          suffix="%"
          onChanged={(v) => props.onPatch({ pageInfoOpacityPercent: v })}
        />
        <VenireSettingsScrubRow
          testID="rossi-settings-info-font-size"
          label="信息条字号"
          value={s().pageInfoFontSize}
          min={10}
          max={20}
          step={1}
          suffix="px"
          onChanged={(v) => props.onPatch({ pageInfoFontSize: v })}
        />
      </VenireSettingsCardGroup>

      {/* Bottom Edge Progress Bar Section */}
      <VenireSettingsCardGroup testID="rossi-settings-bottom-progress-section">
        <VenireSettingsSectionHeader title="底部进度条" iconSource={VIEW_LIST} />
        <VenireSettingsSwitchRow
          testID="rossi-settings-edge-progress"
          title="底部进度条"
          description="隐藏底栏后在屏幕最底缘显示 3px 细线进度条，并随翻页方向变化"
          value={s().showBottomProgressBar}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ showBottomProgressBar: v })}
        />
        {s().showBottomProgressBar ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-edge-progress-glow"
            title="进度条发光"
            description="为底部细线进度条叠加柔和主色荧光晕影"
            value={s().bottomProgressBarGlow}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ bottomProgressBarGlow: v })}
          />
        ) : null}
      </VenireSettingsCardGroup>

      {/* Reader Chrome Section */}
      <VenireSettingsCardGroup testID="rossi-settings-chrome-section">
        <VenireSettingsSectionHeader title="工具栏与外观" iconSource={DASHBOARD} />
        <VenireSettingsSwitchRow
          testID="rossi-settings-pin-top"
          title="固定顶栏"
          description="阅读时始终保留顶部导航栏，不随点击自动隐藏"
          value={s().topBarPinned}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ topBarPinned: v })}
        />
        <VenireSettingsSwitchRow
          testID="rossi-settings-pin-bottom"
          title="固定底栏"
          description="阅读时始终保留底部进度控制栏"
          value={s().bottomBarPinned}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ bottomBarPinned: v })}
        />
        {props.actions.onToggleForceHideChrome ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-force-hide"
            title="强制隐藏工具栏"
            description="忽略固定与悬停，进入完全无干扰纯净视图"
            value={s().forceHideChrome}
            showDescriptions={props.showDescriptions}
            onChanged={() => props.actions.onToggleForceHideChrome?.()}
          />
        ) : null}
        <VenireSettingsSwitchRow
          testID="rossi-settings-thumb-strip"
          title="底栏缩略图条"
          description="展开底栏时在滑块上方显示可快速定位的缩略图长条"
          value={s().showThumbnailStrip}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ showThumbnailStrip: v })}
        />
        {s().showThumbnailStrip ? (
          <VenireSettingsSwitchRow
            testID="rossi-settings-thumb-original-ratio"
            title="缩略图保持原比例"
            description="按画页原始宽高比展示缩略图卡片，避免裁切跨页图"
            value={s().thumbnailStripOriginalAspectRatio}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ thumbnailStripOriginalAspectRatio: v })}
          />
        ) : null}
        <VenireSettingsSwitchRow
          testID="rossi-settings-transparent-top-bar"
          title="透明顶栏"
          description="降低顶栏背景遮罩不透明度，透出下方画面"
          value={s().transparentTopBar}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ transparentTopBar: v })}
        />
        {s().transparentTopBar ? (
          <VenireSettingsScrubRow
            testID="rossi-settings-top-bar-opacity"
            label="顶栏背景透明度"
            value={s().topBarScrimOpacityPercent}
            min={10}
            max={100}
            step={5}
            suffix="%"
            onChanged={(v) => props.onPatch({ topBarScrimOpacityPercent: v })}
          />
        ) : null}
      </VenireSettingsCardGroup>
    </View>
  );
}

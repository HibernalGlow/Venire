/**
 * Tab 2: "操作" (Gesture & Input) — 1:1 Flutter Rossi `reader_settings_gesture_tab.dart` + `reader_settings_hover_section.dart`.
 */

import { Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  GRID_VIEW,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  VenireSettingsCardGroup,
  VenireSettingsFoldout,
  VenireSettingsScrubRow,
  VenireSettingsSectionHeader,
  VenireSettingsSegmentedBar,
  VenireSettingsSwitchRow,
} from "../../../../venire-ui/src/components/settings/VenireSettingsDisclosure";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type {
  ReaderPreferencePatch,
  ReaderTapPageTurnMode,
} from "../rossi_reader_preferences";
import type {
  RossiReaderSettingsActions,
  RossiReaderSettingsCapabilities,
  RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiTapModeSectionProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly showDescriptions: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiTapModeSection(props: RossiTapModeSectionProps) {
  const s = () => props.settings;
  return (
    <View testID="rossi-settings-tap-mode-section" class="flex-col" style={{ rowGap: 6 }}>
      <VenireSettingsSectionHeader title="翻页点击模式" iconSource={TUNE} />
      <VenireSettingsCardGroup>
        <VenireSettingsSegmentedBar<ReaderTapPageTurnMode>
          testID="rossi-settings-tap-mode-bar"
          selected={s().tapPageTurnMode}
          options={[
            { value: "fullScreen", label: "全屏翻页" },
            { value: "leftHand", label: "左手模式" },
            { value: "rightHand", label: "右手模式" },
          ]}
          onSelect={(mode) => props.onPatch({ tapPageTurnMode: mode })}
        />
        <VenireSettingsSwitchRow
          testID="rossi-settings-reverse-horizontal-tap"
          title="反转水平翻页方向"
          description="互换左右点击翻页的上一页与下一页热区"
          value={s().reverseHorizontalPageTurn}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ reverseHorizontalPageTurn: v })}
        />
      </VenireSettingsCardGroup>
    </View>
  );
}

export interface RossiSettingsGestureTabProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly actions: RossiReaderSettingsActions;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatch: (patch: ReaderPreferencePatch) => void;
}

export function RossiSettingsGestureTab(props: RossiSettingsGestureTabProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const s = () => props.settings;

  const doubleTapValue = (): number =>
    s().doubleTapZoom ? 1 : s().doubleTapOpenMenu ? 2 : 0;

  const hoverTopPreviewH = () => Math.max(16, Math.min(40, Math.round((s().hoverTriggerAreaTop / 120) * 38)));
  const hoverBottomPreviewH = () =>
    Math.max(16, Math.min(40, Math.round((s().hoverTriggerAreaBottom / 120) * 38)));

  const hoverRevealContent = (
    <View class="flex-col" style={{ rowGap: 8 }}>
      <VenireSettingsSwitchRow
        testID="rossi-settings-hover-reveal-enabled"
        title="边缘悬停唤出工具栏"
        description="鼠标移至阅读窗口顶部或底部边缘时自动滑出对应工具栏"
        value={s().hoverRevealEnabled}
        showDescriptions={props.showDescriptions}
        onChanged={(v) => props.onPatch({ hoverRevealEnabled: v })}
      />

      {s().hoverRevealEnabled ? (
        <>
          {/* Interactive Hover Zone Preview */}
          <View
            testID="rossi-settings-hover-preview"
            style={{
              backgroundColor: c().surfaceContainerHigh,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: c().outlineVariant,
              padding: 10,
              rowGap: 8,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
              触发热区预览
            </Text>
            <View
              style={{
                height: 112,
                borderRadius: 10,
                backgroundColor: c().surface,
                borderWidth: 1,
                borderColor: c().outlineVariant,
                overflow: "hidden",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  height: hoverTopPreviewH(),
                  backgroundColor: s().hoverRevealTop
                    ? c().primaryContainer
                    : c().surfaceContainerHighest,
                  borderBottomWidth: s().hoverShowVisualIndicator ? 2 : 1,
                  borderColor: s().hoverRevealTop ? c().primary : c().outlineVariant,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: s().hoverRevealTop ? c().onPrimaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {s().hoverRevealTop ? `顶部唤出区 · ${s().hoverTriggerAreaTop}px` : "顶部已禁用"}
                </Text>
              </View>

              <View style={{ alignItems: "center", justifyContent: "center", flex: 1 }}>
                <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>阅读视口</Text>
              </View>

              <View
                style={{
                  height: hoverBottomPreviewH(),
                  backgroundColor: s().hoverRevealBottom
                    ? c().primaryContainer
                    : c().surfaceContainerHighest,
                  borderTopWidth: s().hoverShowVisualIndicator ? 2 : 1,
                  borderColor: s().hoverRevealBottom ? c().primary : c().outlineVariant,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: s().hoverRevealBottom ? c().onPrimaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {s().hoverRevealBottom ? `底部唤出区 · ${s().hoverTriggerAreaBottom}px` : "底部已禁用"}
                </Text>
              </View>
            </View>
          </View>

          <VenireSettingsSwitchRow
            testID="rossi-settings-hover-top"
            title="顶部边缘唤出"
            description={`鼠标进入顶部 ${s().hoverTriggerAreaTop}px 区域时显示顶栏`}
            value={s().hoverRevealTop}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ hoverRevealTop: v })}
          />
          {s().hoverRevealTop ? (
            <VenireSettingsScrubRow
              testID="rossi-settings-hover-top-height"
              label="顶部唤出区高度"
              value={s().hoverTriggerAreaTop}
              min={10}
              max={120}
              step={2}
              suffix="px"
              onChanged={(v) => props.onPatch({ hoverTriggerAreaTop: v })}
            />
          ) : null}

          <VenireSettingsSwitchRow
            testID="rossi-settings-hover-bottom"
            title="底部边缘唤出"
            description={`鼠标进入底部 ${s().hoverTriggerAreaBottom}px 区域时显示底栏`}
            value={s().hoverRevealBottom}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ hoverRevealBottom: v })}
          />
          {s().hoverRevealBottom ? (
            <VenireSettingsScrubRow
              testID="rossi-settings-hover-bottom-height"
              label="底部唤出区高度"
              value={s().hoverTriggerAreaBottom}
              min={10}
              max={120}
              step={2}
              suffix="px"
              onChanged={(v) => props.onPatch({ hoverTriggerAreaBottom: v })}
            />
          ) : null}

          <VenireSettingsScrubRow
            testID="rossi-settings-hover-delay"
            label="移出隐藏延迟"
            value={s().hoverHideDelayMs}
            min={100}
            max={2000}
            step={100}
            suffix="ms"
            onChanged={(v) => props.onPatch({ hoverHideDelayMs: v })}
          />
          <VenireSettingsSwitchRow
            testID="rossi-settings-hover-indicator"
            title="显示热区边界指示"
            description="调试时高亮显示顶部和底部边缘触发线"
            value={s().hoverShowVisualIndicator}
            showDescriptions={props.showDescriptions}
            onChanged={(v) => props.onPatch({ hoverShowVisualIndicator: v })}
          />
        </>
      ) : null}
    </View>
  );

  return (
    <View testID="rossi-settings-tab-gesture" class="flex-col" style={{ rowGap: props.compact ? 10 : 12 }}>
      <RossiTapModeSection
        settings={s()}
        showDescriptions={props.showDescriptions}
        onPatch={props.onPatch}
      />

      {/* Webtoon Tap */}
      <VenireSettingsCardGroup>
        <VenireSettingsSectionHeader title="条漫点击翻页" iconSource={TUNE} />
        <VenireSettingsSwitchRow
          testID="rossi-settings-webtoon-tap"
          title="启用条漫点击翻页"
          description="条漫模式下轻点画面上下半区即可平滑翻滚一屏"
          value={s().tapPageTurnInWebtoon}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ tapPageTurnInWebtoon: v })}
        />
      </VenireSettingsCardGroup>

      {/* Double Tap */}
      <VenireSettingsCardGroup>
        <VenireSettingsSectionHeader title="双击手势" iconSource={TUNE} />
        <VenireSettingsSegmentedBar<number>
          testID="rossi-settings-double-tap-bar"
          selected={doubleTapValue()}
          options={[
            { value: 0, label: "关闭" },
            { value: 1, label: "双击缩放" },
            { value: 2, label: "双击唤出菜单" },
          ]}
          onSelect={(action) =>
            props.onPatch({
              doubleTapZoom: action === 1,
              doubleTapOpenMenu: action === 2,
            })
          }
        />
      </VenireSettingsCardGroup>

      {/* Center Tap & Quick Tools (Nine-Grid / Radial / Magnifier) */}
      <VenireSettingsCardGroup>
        <VenireSettingsSectionHeader title="中央点击与快捷交互" iconSource={GRID_VIEW} />
        <VenireSettingsSwitchRow
          testID="rossi-settings-center-tap"
          title="中央点击唤出工具栏"
          description="点击画面中心区域时切换显示或隐藏顶部与底部工具栏"
          value={s().centerTapToggleBars}
          showDescriptions={props.showDescriptions}
          onChanged={(v) =>
            props.onPatch({
              centerTapToggleBars: v,
              ...(!v && !s().doubleTapOpenMenu && !s().doubleTapZoom
                ? { doubleTapOpenMenu: true }
                : {}),
            })
          }
        />

        <View class="flex-row flex-wrap items-center" style={{ columnGap: 8, rowGap: 8 }}>
          {props.actions.onOpenNineGrid ? (
            <Button
              testID="rossi-settings-open-nine-grid"
              accessibilityLabel="预览九宫格手势热区"
              onPress={props.actions.onOpenNineGrid}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSecondaryContainer }}>
                九宫格热区预览
              </Text>
            </Button>
          ) : null}
          {props.actions.onOpenRadialMenu ? (
            <Button
              testID="rossi-settings-open-radial-menu"
              accessibilityLabel="打开径向菜单"
              onPress={props.actions.onOpenRadialMenu}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSecondaryContainer }}>
                打开径向菜单
              </Text>
            </Button>
          ) : null}
          {props.actions.onToggleLoupe ? (
            <Button
              testID="rossi-settings-toggle-loupe"
              accessibilityLabel={s().magnifierEnabled ? "关闭放大镜" : "开启放大镜"}
              onPress={props.actions.onToggleLoupe}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: s().magnifierEnabled
                  ? c().primaryContainer
                  : c().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: s().magnifierEnabled
                    ? c().onPrimaryContainer
                    : c().onSecondaryContainer,
                }}
              >
                {s().magnifierEnabled ? "放大镜：已开启" : "开启放大镜"}
              </Text>
            </Button>
          ) : null}
        </View>
      </VenireSettingsCardGroup>

      {/* Desktop Hover Reveal */}
      {!props.capabilities.isTouchDevice ? (
        <VenireSettingsFoldout
          testID="rossi-foldout-hover-reveal"
          title="边缘悬停唤出"
          summary={s().hoverRevealEnabled ? "已开启" : "已关闭"}
          iconSource={SETTINGS}
          defaultExpanded={!props.compact}
        >
          {hoverRevealContent}
        </VenireSettingsFoldout>
      ) : null}

      {/* Experimental Zoomed Continuous Scroll */}
      <VenireSettingsFoldout
        testID="rossi-foldout-experimental-gesture"
        title="实验性功能"
        summary={s().zoomedContinuousScroll ? "已开启" : "已关闭"}
        iconSource={TUNE}
      >
        <VenireSettingsSwitchRow
          testID="rossi-settings-zoomed-scroll"
          title="放大后连续滚动"
          description="条漫模式放大画面后，单指纵向拖动到达边缘时自动交由列表继续滚动"
          value={s().zoomedContinuousScroll}
          showDescriptions={props.showDescriptions}
          onChanged={(v) => props.onPatch({ zoomedContinuousScroll: v })}
        />
      </VenireSettingsFoldout>
    </View>
  );
}

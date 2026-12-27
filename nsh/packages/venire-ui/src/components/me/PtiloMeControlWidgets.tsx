/**
 * 1:1 ports of the 4 control widgets in `ptilo_me_control_widgets.dart`
 * plus the `settings:frequent` composable board slot verified against
 * `flutter_latest/ptilo/desktop/tab-me.png`.
 */

import { Canvas, Text, View } from "nsh";
import { getShapeParams } from "./me_freya_board";
import { drawMeOrganicBlob, getMeScheme } from "./me_tokens";
import type { MeWidgetBaseProps } from "./PtiloMeContentWidgets";
import {
  MeSegmentedGroup,
  PtiloMeWidgetCardShell,
  resolveMeAccent,
} from "./PtiloMeWidgetShell";

/** 3. 插画卡片小组件 (`me_card_style`, 2×1 default). */
export function MeCardStyleWidget(props: MeWidgetBaseProps) {
  const accent = () => resolveMeAccent("secondary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="插画卡片"
      accentRole="secondary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-row items-center gap-[8px]">
        <View class="w-[24px] h-[24px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[24px] h-[24px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 11.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <View class="w-[6px] h-[6px] rounded-[1.5px]" style={{ backgroundColor: accent().fg }} />
        </View>
        <Text class="text-[12px] leading-[16px] font-extrabold truncate" style={{ color: accent().onContainer }}>
          插画卡片 · 瀑布流
        </Text>
      </View>

      <MeSegmentedGroup
        selected="masonry"
        isDark={props.isDark}
        options={[
          { value: "masonry", label: "瀑布流" },
          { value: "square", label: "1:1" },
          { value: "portrait", label: "3:4" },
          { value: "landscape", label: "4:3" },
        ]}
      />
    </PtiloMeWidgetCardShell>
  );
}

/** 4. 外观与主题小组件 (`me_appearance`, 2×1 `tinted` in user's `~/.Freya`). */
export function MeAppearanceWidget(props: MeWidgetBaseProps) {
  const s = () => getMeScheme(props.isDark());
  const accent = () => resolveMeAccent("primary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="外观主题"
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-row items-center gap-[8px]">
        <View class="w-[26px] h-[26px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[26px] h-[26px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 12.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <View class="w-[7px] h-[7px] rounded-full" style={{ backgroundColor: accent().fg }} />
        </View>
        <Text class="text-[13px] leading-[17px] font-black truncate" style={{ color: accent().onContainer }}>
          Follow system
        </Text>
      </View>

      <MeSegmentedGroup
        selected={props.isDark() ? "dark" : "light"}
        isDark={props.isDark}
        options={[
          { value: "system", label: "自动选择" },
          { value: "light", label: "浅色" },
          { value: "dark", label: "深色" },
        ]}
      />

      <View class="flex-row justify-end">
        <Text class="text-[10px] leading-[12px]" style={{ color: s().onSurfaceVariant }}>
          在主题设置中可跟随系统配色
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 5. Dock 与导航小组件 (`me_dock_nav`, 1×1 `card` `ambient` `softBoom`). */
export function MeDockNavWidget(props: MeWidgetBaseProps) {
  const accent = () => resolveMeAccent("tertiary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="Dock 与导航"
      accentRole="tertiary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-row items-center gap-[8px]">
        <View class="w-[28px] h-[28px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[28px] h-[28px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 13.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <View class="w-[8px] h-[8px] rounded-[2px]" style={{ backgroundColor: accent().fg }} />
        </View>
        <Text class="text-[13px] leading-[17px] font-extrabold truncate" style={{ color: accent().onContainer }}>
          Dock 与导航 · 收起
        </Text>
      </View>

      <MeSegmentedGroup
        selected="always"
        isDark={props.isDark}
        options={[
          { value: "always", label: "始终显示" },
          { value: "selected", label: "仅选中" },
          { value: "none", label: "纯图标" },
        ]}
      />
    </PtiloMeWidgetCardShell>
  );
}

/** 6. 图床与系统小组件 (`me_system_quick`, 1×1 default). */
export function MeSystemQuickWidget(props: MeWidgetBaseProps) {
  const s = () => getMeScheme(props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="图床与系统"
      accentRole="neutral"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-row items-center gap-[6px]">
        <View class="w-[24px] h-[24px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[24px] h-[24px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 11.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = s().onSurfaceVariant;
              cx.fill();
            }}
          />
          <View class="w-[6px] h-[6px] rounded-full" style={{ backgroundColor: s().surface }} />
        </View>
        <Text class="text-[12px] leading-[16px] font-extrabold truncate" style={{ color: s().onSurface }}>
          图床 · 直连关
        </Text>
      </View>

      <MeSegmentedGroup
        selected="PIXIV"
        isDark={props.isDark}
        options={[
          { value: "PIXIV", label: "原生" },
          { value: "PIXIV_CAT", label: "cat" },
          { value: "PIXIV_RE", label: "re" },
          { value: "PIXIV_NL", label: "nl" },
        ]}
      />
    </PtiloMeWidgetCardShell>
  );
}

const FREQUENT_SETTINGS_ROWS = [
  { label: "画框信息栏与质感", count: "11×" },
  { label: "流式布局与交互 · 组件设置", count: "10×" },
  { label: "推荐画师作品数", count: "8×" },
] as const;

/** Composable setting slot (`settings:frequent`) verified against `desktop/tab-me.png`. */
export function MeFrequentSettingsWidget(props: MeWidgetBaseProps) {
  const s = () => getMeScheme(props.isDark());
  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="最常使用设置"
      subtitle="按本机修改频次排序"
      showChevron
      accentRole="tertiary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-col gap-[6px]">
        {FREQUENT_SETTINGS_ROWS.map((row) => (
          <View class="flex-row items-center justify-between gap-[6px]">
            <Text class="flex-1 text-[11px] leading-[14px] font-medium truncate" style={{ color: s().onSurface }}>
              {row.label}
            </Text>
            <Text class="text-[10px] leading-[14px] font-semibold" style={{ color: s().onSurfaceVariant }}>
              {row.count}
            </Text>
          </View>
        ))}
      </View>
    </PtiloMeWidgetCardShell>
  );
}

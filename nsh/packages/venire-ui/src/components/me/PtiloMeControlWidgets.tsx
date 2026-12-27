/**
 * 1:1 ports of the 4 control widgets in `ptilo_me_control_widgets.dart`
 * plus the `settings:frequent` composable board slot seen in the user's `~/.Freya`:
 * - `MeCardStyleWidget` (`me_card_style`)
 * - `MeAppearanceWidget` (`me_appearance`)
 * - `MeDockNavWidget` (`me_dock_nav`)
 * - `MeSystemQuickWidget` (`me_system_quick`)
 * - `MeFrequentSettingsWidget` (`settings:frequent`)
 */

import { Canvas, Text, View } from "nsh";
import { getShapeParams } from "./me_freya_board";
import { drawMeOrganicBlob, getMeScheme } from "./me_tokens";
import type { MeWidgetBaseProps } from "./PtiloMeContentWidgets";
import {
  MeMiniToggle,
  MeSegmentedGroup,
  MeSelectablePill,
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

/** 4. 外观与主题小组件 (`me_appearance`, 2×1 in user's `~/.Freya`). */
export function MeAppearanceWidget(props: MeWidgetBaseProps) {
  const accent = () => resolveMeAccent("primary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const compactHeight = () => props.placement.customHeightDp <= 128;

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
          <View class="w-[6px] h-[6px] rounded-full" style={{ backgroundColor: accent().fg }} />
        </View>
        <Text class="text-[12px] leading-[16px] font-black truncate" style={{ color: accent().onContainer }}>
          Venire EnergyUI
        </Text>
      </View>

      <MeSegmentedGroup
        selected={props.isDark() ? "dark" : "light"}
        isDark={props.isDark}
        options={[
          { value: "system", label: "自动" },
          { value: "light", label: "浅色" },
          { value: "dark", label: "深色" },
        ]}
      />

      {!compactHeight() ? (
        <View class="flex-row gap-[5px]">
          <MeSelectablePill text="苔青" dotColor="#4F7A5A" selected={false} isDark={props.isDark} />
          <MeSelectablePill text="抚云" dotColor="#2B7CE9" selected={false} isDark={props.isDark} />
          <MeSelectablePill text="Energy" dotColor="#3186FF" selected isDark={props.isDark} />
        </View>
      ) : null}
    </PtiloMeWidgetCardShell>
  );
}

/** 5. Dock 与导航小组件 (`me_dock_nav`, 1×1 in user's `~/.Freya`). */
export function MeDockNavWidget(props: MeWidgetBaseProps) {
  const accent = () => resolveMeAccent("tertiary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="Dock 导航"
      accentRole="tertiary"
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
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <View class="w-[7px] h-[7px] rounded-[2px]" style={{ backgroundColor: accent().fg }} />
        </View>
        <Text class="text-[12px] leading-[16px] font-extrabold truncate" style={{ color: accent().onContainer }}>
          Dock 导航
        </Text>
      </View>

      <MeSegmentedGroup
        selected="always"
        isDark={props.isDark}
        options={[
          { value: "always", label: "始终" },
          { value: "selected", label: "选中" },
          { value: "none", label: "图标" },
        ]}
      />

      <MeMiniToggle label="展开标签" checked isDark={props.isDark} />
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

/** Composable setting slot (`settings:frequent`) present in the user's real `~/.Freya` board. */
export function MeFrequentSettingsWidget(props: MeWidgetBaseProps) {
  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="常用设置"
      subtitle="快捷开关"
      accentRole="neutral"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      <View class="flex-col gap-[6px]">
        <MeMiniToggle label="自动刷新" checked isDark={props.isDark} />
        <MeMiniToggle label="合并单图" checked isDark={props.isDark} />
      </View>
    </PtiloMeWidgetCardShell>
  );
}

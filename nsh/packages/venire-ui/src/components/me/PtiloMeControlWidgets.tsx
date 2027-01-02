/**
 * 1:1 ports of the 4 control widgets in `ptilo_me_control_widgets.dart`
 * plus the `settings:frequent` composable board slot verified against
 * `flutter_latest/ptilo/desktop/tab-me.png`.
 */

import { Canvas, signal, Text, View } from "nsh";
import { getShapeParams } from "./me_freya_board";
import { drawMeOrganicBlob, getMeScheme } from "./me_tokens";
import type { MeWidgetBaseProps } from "./PtiloMeContentWidgets";
import {
  MeMiniToggle,
  MeSegmentedGroup,
  PtiloMeWidgetCardShell,
  resolveMeAccent,
} from "./PtiloMeWidgetShell";

export type MeCardAspectMode = "masonry" | "square" | "portrait" | "landscape";
export type MeThemeMode = "system" | "light" | "dark";
export type MeDockLabelMode = "always" | "selected" | "none";
export type MeImageHostMode = "PIXIV" | "PIXIV_CAT" | "PIXIV_RE" | "PIXIV_NL";

export interface MeFrequentSettingRow {
  readonly id?: string;
  readonly label: string;
  readonly count: string;
}

const CARD_ASPECT_LABELS: Record<MeCardAspectMode, string> = {
  masonry: "瀑布流",
  square: "1:1",
  portrait: "3:4",
  landscape: "4:3",
};

const THEME_MODE_LABELS: Record<MeThemeMode, string> = {
  system: "跟随系统",
  light: "浅色",
  dark: "深色",
};

/** 3. 插画卡片小组件 (`me_card_style`, 2×1 default). */
export function MeCardStyleWidget(
  props: MeWidgetBaseProps & {
    readonly aspectMode?: MeCardAspectMode;
    readonly onChangeAspectMode?: (mode: MeCardAspectMode) => void;
    readonly onOpenCardSettings?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const accent = () => resolveMeAccent("secondary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const localAspect = signal<MeCardAspectMode>(props.aspectMode ?? "masonry");
  const activeAspect = () => props.aspectMode ?? localAspect();

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="插画卡片"
      accentRole="secondary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenCardSettings}
    >
      <View
        testID="me_card_style_open_btn"
        role={props.onOpenCardSettings ? "button" : undefined}
        accessibilityLabel={`打开插画卡片设置，当前${CARD_ASPECT_LABELS[activeAspect()]}`}
        accessibilityState={props.onOpenCardSettings ? { disabled: false } : undefined}
        onPress={props.onOpenCardSettings}
        class="flex-row items-center gap-[8px] min-w-0"
      >
        <View class="w-[24px] h-[24px] items-center justify-center relative shrink-0" style={{ flexShrink: 0 }}>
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
        <Text
          class="text-[12px] leading-[16px] font-extrabold truncate min-w-0"
          style={{ color: accent().onContainer, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
        >
          {`插画卡片 · ${CARD_ASPECT_LABELS[activeAspect()]}`}
        </Text>
      </View>

      <MeSegmentedGroup
        testIDPrefix="me_card_style_opt"
        selected={activeAspect()}
        isDark={props.isDark}
        palette={props.palette}
        onChange={(v) => {
          const next = v as MeCardAspectMode;
          localAspect.set(next);
          props.onChangeAspectMode?.(next);
        }}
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
export function MeAppearanceWidget(
  props: MeWidgetBaseProps & {
    readonly themeMode?: MeThemeMode;
    readonly onChangeThemeMode?: (mode: MeThemeMode) => void;
    readonly onOpenThemeSettings?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const accent = () => resolveMeAccent("primary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const localMode = signal<MeThemeMode>(props.themeMode ?? "system");
  const activeMode = () => props.themeMode ?? localMode();

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="外观主题"
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenThemeSettings}
    >
      <View
        testID="me_appearance_open_btn"
        role={props.onOpenThemeSettings ? "button" : undefined}
        accessibilityLabel={`打开外观与主题设置，当前${THEME_MODE_LABELS[activeMode()]}`}
        accessibilityState={props.onOpenThemeSettings ? { disabled: false } : undefined}
        onPress={props.onOpenThemeSettings}
        class="flex-row items-center gap-[8px] min-w-0"
      >
        <View class="w-[26px] h-[26px] items-center justify-center relative shrink-0" style={{ flexShrink: 0 }}>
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
        <Text
          class="text-[13px] leading-[17px] font-black truncate min-w-0"
          style={{ color: accent().onContainer, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
        >
          {THEME_MODE_LABELS[activeMode()]}
        </Text>
      </View>

      <MeSegmentedGroup
        testIDPrefix="me_appearance_opt"
        selected={activeMode()}
        isDark={props.isDark}
        palette={props.palette}
        onChange={(v) => {
          const next = v as MeThemeMode;
          localMode.set(next);
          props.onChangeThemeMode?.(next);
        }}
        options={[
          { value: "system", label: "跟随系统" },
          { value: "light", label: "浅色" },
          { value: "dark", label: "深色" },
        ]}
      />

      <View class="flex-row justify-end min-w-0">
        <Text
          class="text-[10px] leading-[12px] truncate"
          style={{ color: s().onSurfaceVariant, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
        >
          在主题设置中可跟随系统配色
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 5. Dock 与导航小组件 (`me_dock_nav`, 1×1 `card` `ambient` `softBoom`). */
export function MeDockNavWidget(
  props: MeWidgetBaseProps & {
    readonly labelDisplayMode?: MeDockLabelMode;
    readonly onChangeLabelDisplayMode?: (mode: MeDockLabelMode) => void;
    readonly sidebarExpanded?: boolean;
    readonly onToggleSidebarExpanded?: () => void;
    readonly onOpenNavSettings?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const accent = () => resolveMeAccent("tertiary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const localLabelMode = signal<MeDockLabelMode>(props.labelDisplayMode ?? "always");
  const localExpanded = signal<boolean>(props.sidebarExpanded ?? false);
  const activeLabelMode = () => props.labelDisplayMode ?? localLabelMode();
  const expanded = () => (props.sidebarExpanded !== undefined ? props.sidebarExpanded : localExpanded());

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="Dock 与导航"
      accentRole="tertiary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenNavSettings}
    >
      <View
        testID="me_dock_nav_open_btn"
        role={props.onOpenNavSettings ? "button" : undefined}
        accessibilityLabel={`打开 Dock 与导航设置，当前侧栏${expanded() ? "展开" : "收起"}`}
        accessibilityState={props.onOpenNavSettings ? { disabled: false } : undefined}
        onPress={props.onOpenNavSettings}
        class="flex-row items-center gap-[8px] min-w-0"
      >
        <View class="w-[28px] h-[28px] items-center justify-center relative shrink-0" style={{ flexShrink: 0 }}>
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
        <Text
          class="text-[13px] leading-[17px] font-extrabold truncate min-w-0"
          style={{ color: accent().onContainer, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
        >
          {`Dock 与导航 · ${expanded() ? "展开" : "收起"}`}
        </Text>
      </View>

      <MeSegmentedGroup
        testIDPrefix="me_dock_nav_opt"
        selected={activeLabelMode()}
        isDark={props.isDark}
        palette={props.palette}
        wrap={props.placement.cols <= 1}
        onChange={(v) => {
          const next = v as MeDockLabelMode;
          localLabelMode.set(next);
          props.onChangeLabelDisplayMode?.(next);
        }}
        options={[
          { value: "always", label: "始终显示" },
          { value: "selected", label: "仅选中" },
          { value: "none", label: "纯图标" },
        ]}
      />

      {props.placement.rows >= 2 ? (
        <MeMiniToggle
          testID="me_dock_nav_sidebar_toggle"
          label="展开桌面侧栏文字标签"
          checked={expanded()}
          isDark={props.isDark}
          palette={props.palette}
          onToggle={() => {
            localExpanded.set(!expanded());
            props.onToggleSidebarExpanded?.();
          }}
        />
      ) : null}
    </PtiloMeWidgetCardShell>
  );
}

/** 6. 图床与系统小组件 (`me_system_quick`, 1×1 default). */
export function MeSystemQuickWidget(
  props: MeWidgetBaseProps & {
    readonly imageHostMode?: MeImageHostMode;
    readonly directConnect?: boolean;
    readonly onChangeImageHostMode?: (mode: MeImageHostMode) => void;
    readonly onOpenNetworkSettings?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const localHost = signal<MeImageHostMode>(props.imageHostMode ?? "PIXIV");
  const activeHost = () => props.imageHostMode ?? localHost();

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="图床与系统"
      accentRole="neutral"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenNetworkSettings}
    >
      <View
        testID="me_system_quick_open_btn"
        role={props.onOpenNetworkSettings ? "button" : undefined}
        accessibilityLabel={`打开图床与网络设置，当前${props.directConnect ? "直连已开启" : "直连已关闭"}`}
        accessibilityState={props.onOpenNetworkSettings ? { disabled: false } : undefined}
        onPress={props.onOpenNetworkSettings}
        class="flex-row items-center gap-[6px] min-w-0"
      >
        <View class="w-[24px] h-[24px] items-center justify-center relative shrink-0" style={{ flexShrink: 0 }}>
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
        <Text
          class="text-[12px] leading-[16px] font-extrabold truncate min-w-0"
          style={{ color: s().onSurface, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
        >
          {`图床 · ${props.directConnect ? "直连开" : "直连关"}`}
        </Text>
      </View>

      <MeSegmentedGroup
        testIDPrefix="me_system_quick_opt"
        selected={activeHost()}
        isDark={props.isDark}
        palette={props.palette}
        onChange={(v) => {
          const next = v as MeImageHostMode;
          localHost.set(next);
          props.onChangeImageHostMode?.(next);
        }}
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

const FREQUENT_SETTINGS_ROWS: readonly MeFrequentSettingRow[] = [
  { id: "card_meta", label: "画框信息栏与质感", count: "11×" },
  { id: "feed_flow", label: "流式布局与交互 · 组件设置", count: "10×" },
  { id: "rec_artists", label: "推荐画师作品数", count: "8×" },
];

/** Composable setting slot (`settings:frequent`) verified against `desktop/tab-me.png`. */
export function MeFrequentSettingsWidget(
  props: MeWidgetBaseProps & {
    readonly rows?: readonly MeFrequentSettingRow[];
    readonly onOpenSettings?: () => void;
    readonly onSelectRow?: (id: string, label: string) => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const rows = () => (props.rows !== undefined ? props.rows : FREQUENT_SETTINGS_ROWS);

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
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenSettings}
    >
      {rows().length > 0 ? (
        <View class="flex-col gap-[6px] min-w-0">
          {rows().map((row, idx) => (
            <View
              testID={`me_frequent_row_${row.id ?? idx}`}
              role={props.onSelectRow ? "button" : undefined}
              accessibilityLabel={`打开设置项 ${row.label}`}
              accessibilityState={props.onSelectRow ? { disabled: false } : undefined}
              onPress={() => props.onSelectRow?.(row.id ?? String(idx), row.label)}
              class="flex-row items-center justify-between gap-[6px] min-w-0"
            >
              <Text
                class="flex-1 text-[11px] leading-[14px] font-medium truncate min-w-0"
                style={{ color: s().onSurface, flexShrink: 1, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}
              >
                {row.label}
              </Text>
              <Text
                class="text-[10px] leading-[14px] font-semibold shrink-0"
                style={{ color: s().onSurfaceVariant, flexShrink: 0 }}
              >
                {row.count}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View
          accessibilityLabel="暂无常用设置"
          class="flex-1 items-center justify-center px-[8px]"
        >
          <Text class="text-[11px] leading-[14px]" style={{ color: s().onSurfaceVariant }}>
            暂无常用设置
          </Text>
        </View>
      )}
    </PtiloMeWidgetCardShell>
  );
}

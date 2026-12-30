/**
 * Extracted `PtiloDetailInspectorPanel` — Interactive customization controls for
 * `PtiloImageDetailPage` (desktop `VenireNonModalSideDrawer` Inspector and mobile
 * inline expandable panel).
 *
 * Reuses `nsh-m3@0.3.3` (`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`,
 * `Chip`, `Icon`, `IconButton`, `Slider`, `Switch`) + verified `nsh-m3/icons/rounded` icons.
 * Directly consumes `detail_customizer_contract.ts` bounds and keys (`~/.freya/`).
 */

import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
  Slider,
  Switch,
} from "nsh-m3";
import {
  ARROW_BACK as ARROW_DOWNWARD,
  CHEVRON_RIGHT as ARROW_UPWARD,
  REFRESH as RESTART_ALT,
  CLOSE as VISIBILITY_OFF,
} from "nsh-m3/icons/rounded";
import {
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_DESKTOP_LAYOUT_MODES,
  PTILO_DETAIL_FREYA_KEYS,
  PTILO_DETAIL_MOBILE_LAYOUT_MODES,
  PTILO_DETAIL_SIDE_DRAWER_BOUNDS,
  type PtiloDetailCustomizerConfig,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloDetailToolbarActionId,
} from "./detail_customizer_contract";
import type { VenireDetailScheme } from "./detail_tokens";
import {
  PtiloDetailModuleOrderCustomizer,
  type PtiloDetailModuleEntry,
} from "./PtiloDetailSidebarTabsAndOrder";

export const DETAIL_MODULE_LABELS: Readonly<Record<PtiloDetailModuleId, string>> = {
  tabs: "关联标签页",
  identity: "身份与操作卡",
  tags: "标签",
  comments: "简介与评论",
  artistMore: "画师更多作品",
  related: "相关推荐",
  stats: "作品信息",
};

export const DETAIL_TOOLBAR_LABELS: Readonly<Record<PtiloDetailToolbarActionId, string>> = {
  pin: "置顶",
  bubble: "气泡",
  layout: "布局",
  danmaku: "弹幕",
  close: "关闭",
  customize: "自定义",
};

export const DETAIL_DESKTOP_MODE_LABELS: Readonly<Record<PtiloDetailDesktopLayoutMode, string>> = {
  center: "居中",
  dockedLeft: "左停靠",
  dockedRight: "右停靠",
  floatingLeft: "左浮窗",
  floatingRight: "右浮窗",
  expanded: "展开",
};

export const DETAIL_MOBILE_MODE_LABELS: Readonly<Record<PtiloDetailMobileLayoutMode, string>> = {
  singleColumn: "单列流",
  compactSheet: "紧凑面板",
  immersive: "沉浸",
};

export function detailModuleLabel(id: PtiloDetailModuleId): string {
  const keys: Readonly<Record<PtiloDetailModuleId, string>> = {
    tabs: "detail.panel_tabs",
    identity: "detail.panel_identity",
    tags: "detail.tags",
    comments: "detail.intro_and_comments",
    artistMore: "detail.more_by_artist",
    related: "detail.related_works",
    stats: "detail.artwork_info",
  };
  return tr(keys[id]);
}

export function detailToolbarLabel(id: PtiloDetailToolbarActionId): string {
  const keys: Readonly<Record<PtiloDetailToolbarActionId, string>> = {
    pin: "detail.pin",
    bubble: "detail.bubble",
    layout: "detail.layout",
    danmaku: "detail.danmaku",
    close: "common.close",
    customize: "detail.customize",
  };
  return tr(keys[id]);
}

export function detailDesktopModeLabel(mode: PtiloDetailDesktopLayoutMode): string {
  const keys: Readonly<Record<PtiloDetailDesktopLayoutMode, string>> = {
    center: "detail.mode_center",
    dockedLeft: "detail.mode_docked_left",
    dockedRight: "detail.mode_docked_right",
    floatingLeft: "detail.mode_floating_left",
    floatingRight: "detail.mode_floating_right",
    expanded: "detail.mode_expanded",
  };
  return tr(keys[mode]);
}

export function detailMobileModeLabel(mode: PtiloDetailMobileLayoutMode): string {
  const keys: Readonly<Record<PtiloDetailMobileLayoutMode, string>> = {
    singleColumn: "detail.layout_single_column",
    compactSheet: "detail.layout_compact_sheet",
    immersive: "detail.layout_immersive",
  };
  return tr(keys[mode]);
}

export interface PtiloDetailInspectorPanelProps {
  readonly config: () => PtiloDetailCustomizerConfig;
  readonly scheme: () => VenireDetailScheme;
  readonly wideLayout: boolean;
  readonly drawerWidth: () => number;
  readonly onUpdateConfig: (next: PtiloDetailCustomizerConfig) => void;
  readonly onSetDesktopMode: (mode: PtiloDetailDesktopLayoutMode) => void;
  readonly onSetMobileMode: (mode: PtiloDetailMobileLayoutMode) => void;
  readonly onMoveToolbarAction: (id: PtiloDetailToolbarActionId, delta: -1 | 1) => void;
  readonly onToggleToolbarAction: (id: PtiloDetailToolbarActionId) => void;
  readonly onMoveModule: (id: PtiloDetailModuleId, delta: -1 | 1) => void;
  readonly onToggleModuleHidden: (id: PtiloDetailModuleId) => void;
  readonly onPersistModuleOrder?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
}

export function PtiloDetailInspectorPanel(props: PtiloDetailInspectorPanelProps) {
  const cfg = () => props.config();
  const s = () => props.scheme();
  const toolbarActions = () => cfg().globalZone.toolbarActions;
  const moduleOrder = () => cfg().globalZone.moduleOrder;

  return (
    <View class="flex-col gap-[10px]">
      {/* Layout mode + Desktop Side Drawer variant/width slider */}
      <Card
        variant="outlined"
        containerColor={s().surfaceContainerLow}
        style={{
          padding: 10,
          gap: 8,
          backgroundColor: s().surfaceContainerLow,
          borderColor: s().outlineVariant,
        }}
      >
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          {props.wideLayout ? tr("detail.desktop_layout_mode") : tr("detail.mobile_layout_mode")}
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {props.wideLayout
            ? PTILO_DETAIL_DESKTOP_LAYOUT_MODES.map((m) => {
                const selected = cfg().layout.desktopMode === m;
                const label = detailDesktopModeLabel(m);
                return (
                  <Chip
                    variant="filter"
                    label={label}
                    selected={selected}
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    onPress={() => props.onSetDesktopMode(m)}
                  />
                );
              })
            : PTILO_DETAIL_MOBILE_LAYOUT_MODES.map((m) => {
                const selected = cfg().layout.mobileMode === m;
                const label = detailMobileModeLabel(m);
                return (
                  <Chip
                    variant="filter"
                    label={label}
                    selected={selected}
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    onPress={() => props.onSetMobileMode(m)}
                  />
                );
              })}
        </View>

        {props.wideLayout ? (
          <View class="flex-col gap-[8px]">
            <ButtonGroup variant="connected" size="small">
              <ButtonGroupItem
                label={tr("detail.desktop_inspector_preset")}
                selected={cfg().sideDrawer.variant === "desktopInspector"}
                accessibilityLabel={tr("detail.desktop_inspector_preset")}
                accessibilityState={{ selected: cfg().sideDrawer.variant === "desktopInspector" }}
                onPress={() =>
                  props.onUpdateConfig({
                    ...cfg(),
                    sideDrawer: {
                      ...cfg().sideDrawer,
                      variant: "desktopInspector",
                      width: PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultInspectorWidth,
                    },
                  })
                }
              />
              <ButtonGroupItem
                label={tr("detail.landscape_split_preset")}
                selected={cfg().sideDrawer.variant === "landscapeSplit"}
                accessibilityLabel={tr("detail.landscape_split_preset")}
                accessibilityState={{ selected: cfg().sideDrawer.variant === "landscapeSplit" }}
                onPress={() =>
                  props.onUpdateConfig({
                    ...cfg(),
                    sideDrawer: {
                      ...cfg().sideDrawer,
                      variant: "landscapeSplit",
                      width: PTILO_DETAIL_SIDE_DRAWER_BOUNDS.defaultLandscapeSplitWidth,
                    },
                  })
                }
              />
            </ButtonGroup>

            {/* Interactive Side Drawer Width Slider */}
            <View class="flex-col gap-[4px]">
              <View class="flex-row items-center justify-between">
                <Text
                  class="text-[12px]"
                  style={{ color: s().onSurfaceVariant }}
                >
                  {tr("detail.sidebar_width")}
                </Text>
                <Text
                  class="text-[12px] font-bold"
                  style={{
                    color: s().onPrimaryContainer,
                    backgroundColor: s().primaryContainer,
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: 6,
                  }}
                >
                  {`${props.drawerWidth()}px`}
                </Text>
              </View>
              <Slider
                value={props.drawerWidth()}
                min={PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth}
                max={PTILO_DETAIL_SIDE_DRAWER_BOUNDS.maxWidth}
                step={10}
                ticks={true}
                valueIndicator={true}
                accessibilityLabel={tr("detail.sidebar_width")}
                onChange={(event) => {
                  const nextW =
                    typeof event.value === "number"
                      ? event.value
                      : event.value[0];
                  if (Number.isFinite(nextW)) {
                    props.onUpdateConfig({
                      ...cfg(),
                      sideDrawer: {
                        ...cfg().sideDrawer,
                        width: Math.round(nextW),
                      },
                    });
                  }
                }}
              />
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <Text
                class="flex-1 text-[12px]"
                style={{ color: s().onSurfaceVariant }}
              >
                {tr("detail.tap_main_collapse_sidebar")}
              </Text>
              <Switch
                checked={cfg().sideDrawer.dismissOnContentTap}
                accessibilityLabel={tr("detail.tap_main_collapse_sidebar")}
                accessibilityState={{ checked: cfg().sideDrawer.dismissOnContentTap }}
                onChange={(event) =>
                  props.onUpdateConfig({
                    ...cfg(),
                    sideDrawer: {
                      ...cfg().sideDrawer,
                      dismissOnContentTap: event.checked,
                    },
                  })
                }
              />
            </View>
          </View>
        ) : null}
      </Card>

      {/* Toolbar Actions Reordering (up/down) & Visibility */}
      <Card
        variant="outlined"
        containerColor={s().surfaceContainerLow}
        style={{
          padding: 10,
          gap: 6,
          backgroundColor: s().surfaceContainerLow,
          borderColor: s().outlineVariant,
        }}
      >
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          {tr("detail.toolbar_order_visibility")}
        </Text>
        {toolbarActions().length === 0 ? (
          <View
            class="flex-col gap-[2px]"
            style={{
              padding: 10,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: s().outlineVariant,
              backgroundColor: s().surfaceContainer,
            }}
          >
            <Text class="text-[12px] font-bold" style={{ color: s().onSurface }}>
              暂无可配置的工具栏操作
            </Text>
            <Text class="text-[11px]" style={{ color: s().onSurfaceVariant }}>
              可点击下方“恢复默认”重新载入工具栏按钮
            </Text>
          </View>
        ) : (
          toolbarActions().map((rule, idx) => {
            const label = detailToolbarLabel(rule.id);
            const atTop = idx === 0;
            const atBottom = idx === toolbarActions().length - 1;
            return (
              <View
                class="flex-row items-center justify-between gap-[4px]"
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  borderWidth: rule.visible ? 0 : 1,
                  borderColor: s().outlineVariant,
                  backgroundColor: rule.visible
                    ? s().surfaceContainer
                    : s().surfaceContainerLowest,
                }}
              >
                <Text
                  class="flex-1 text-[12px]"
                  style={{
                    color: rule.visible ? s().onSurface : s().onSurfaceVariant,
                  }}
                >
                  {`${idx + 1}. ${label}${rule.visible ? "" : tr("detail.panel_hidden_suffix")}`}
                </Text>
                <IconButton
                  accessibilityLabel={tr("detail.move_tool_up", { label })}
                  accessibilityState={{ disabled: atTop }}
                  variant="text"
                  size="small"
                  disabled={atTop}
                  onPress={() => props.onMoveToolbarAction(rule.id, -1)}
                >
                  <Icon source={ARROW_UPWARD} size={14} color={s().onSurfaceVariant} />
                </IconButton>
                <IconButton
                  accessibilityLabel={tr("detail.move_tool_down", { label })}
                  accessibilityState={{ disabled: atBottom }}
                  variant="text"
                  size="small"
                  disabled={atBottom}
                  onPress={() => props.onMoveToolbarAction(rule.id, 1)}
                >
                  <Icon source={ARROW_DOWNWARD} size={14} color={s().onSurfaceVariant} />
                </IconButton>
                <IconButton
                  accessibilityLabel={tr("detail.toggle_tool", { label })}
                  accessibilityState={{ checked: rule.visible, selected: !rule.visible }}
                  variant={rule.visible ? "text" : "tonal"}
                  size="small"
                  onPress={() => props.onToggleToolbarAction(rule.id)}
                >
                  <Icon
                    source={VISIBILITY_OFF}
                    size={14}
                    color={rule.visible ? "onSurfaceVariant" : "error"}
                  />
                </IconButton>
              </View>
            );
          })
        )}
      </Card>

      {/* Module Reordering & Visibility */}
      <Card
        variant="outlined"
        containerColor={s().surfaceContainerLow}
        style={{
          padding: 10,
          gap: 6,
          backgroundColor: s().surfaceContainerLow,
          borderColor: s().outlineVariant,
        }}
      >
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          {tr("detail.module_order_visibility")}
        </Text>
        {moduleOrder().length === 0 ? (
          <View
            class="flex-col gap-[2px]"
            style={{
              padding: 10,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: s().outlineVariant,
              backgroundColor: s().surfaceContainer,
            }}
          >
            <Text class="text-[12px] font-bold" style={{ color: s().onSurface }}>
              暂无可排序的侧栏模块
            </Text>
            <Text class="text-[11px]" style={{ color: s().onSurfaceVariant }}>
              可点击下方“恢复默认”重新载入默认模块顺序
            </Text>
          </View>
        ) : (
          moduleOrder().map((id, idx) => {
            const hidden = cfg().globalZone.hiddenModules.includes(id);
            const label = detailModuleLabel(id);
            const atTop = idx === 0;
            const atBottom = idx === moduleOrder().length - 1;
            return (
              <View
                class="flex-row items-center justify-between gap-[4px]"
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  borderWidth: hidden ? 1 : 0,
                  borderColor: s().outlineVariant,
                  backgroundColor: hidden
                    ? s().surfaceContainerLowest
                    : s().surfaceContainer,
                }}
              >
                <Text
                  class="flex-1 text-[12px]"
                  style={{
                    color: hidden ? s().onSurfaceVariant : s().onSurface,
                  }}
                >
                  {`${idx + 1}. ${label}${hidden ? tr("detail.panel_hidden_suffix") : ""}`}
                </Text>
                <IconButton
                  accessibilityLabel={tr("detail.move_module_up", { label })}
                  accessibilityState={{ disabled: atTop }}
                  variant="text"
                  size="small"
                  disabled={atTop}
                  onPress={() => props.onMoveModule(id, -1)}
                >
                  <Icon source={ARROW_UPWARD} size={14} color={s().onSurfaceVariant} />
                </IconButton>
                <IconButton
                  accessibilityLabel={tr("detail.move_module_down", { label })}
                  accessibilityState={{ disabled: atBottom }}
                  variant="text"
                  size="small"
                  disabled={atBottom}
                  onPress={() => props.onMoveModule(id, 1)}
                >
                  <Icon source={ARROW_DOWNWARD} size={14} color={s().onSurfaceVariant} />
                </IconButton>
                <IconButton
                  accessibilityLabel={tr("detail.toggle_module", { label })}
                  accessibilityState={{ checked: !hidden, selected: hidden }}
                  variant={hidden ? "tonal" : "text"}
                  size="small"
                  onPress={() => props.onToggleModuleHidden(id)}
                >
                  <Icon
                    source={VISIBILITY_OFF}
                    size={14}
                    color={hidden ? "error" : "onSurfaceVariant"}
                  />
                </IconButton>
              </View>
            );
          })
        )}
      </Card>

      {/* Sidebar module order customizer (persists to ~/.freya/) */}
      {props.onPersistModuleOrder ? (
        <PtiloDetailModuleOrderCustomizer
          modules={moduleOrder().map((id) => ({
            id,
            label: detailModuleLabel(id),
            visible: !cfg().globalZone.hiddenModules.includes(id),
          }))}
          onChange={(next, serialized) => {
            props.onPersistModuleOrder?.(next, serialized);
            const nextOrder = next
              .map((entry) => entry.id)
              .filter((id): id is PtiloDetailModuleId => id in DETAIL_MODULE_LABELS);
            const nextHidden = next
              .filter((entry) => !entry.visible)
              .map((entry) => entry.id)
              .filter((id): id is PtiloDetailModuleId => id in DETAIL_MODULE_LABELS);
            props.onUpdateConfig({
              ...cfg(),
              globalZone: {
                ...cfg().globalZone,
                moduleOrder: nextOrder,
                hiddenModules: nextHidden,
              },
            });
          }}
        />
      ) : null}

      {/* Footer: persistence key + Reset */}
      <View class="flex-row items-center justify-between gap-[8px]">
        <Text
          class="flex-1 text-[10px]"
          style={{ color: s().onSurfaceVariant }}
        >
          {PTILO_DETAIL_FREYA_KEYS.toolbarCustomization}
        </Text>
        <Button
          variant="outlined"
          size="small"
          label={tr("detail.reset_default")}
          accessibilityLabel={tr("detail.reset_default")}
          leadingIcon={<Icon source={RESTART_ALT} size={14} color={s().onSurfaceVariant} />}
          onPress={() => props.onUpdateConfig(PTILO_DETAIL_CUSTOMIZER_DEFAULTS)}
        />
      </View>
    </View>
  );
}

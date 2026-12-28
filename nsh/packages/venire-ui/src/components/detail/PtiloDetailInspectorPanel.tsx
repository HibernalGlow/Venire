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

  return (
    <View class="flex-col gap-[10px]">
      {/* Layout mode + Desktop Side Drawer variant/width slider */}
      <Card variant="outlined" style={{ padding: 10, gap: 8 }}>
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          {props.wideLayout ? "桌面布局模式" : "移动布局模式"}
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          {props.wideLayout
            ? PTILO_DETAIL_DESKTOP_LAYOUT_MODES.map((m) => (
                <Chip
                  variant="filter"
                  label={DETAIL_DESKTOP_MODE_LABELS[m]}
                  selected={cfg().layout.desktopMode === m}
                  onPress={() => props.onSetDesktopMode(m)}
                />
              ))
            : PTILO_DETAIL_MOBILE_LAYOUT_MODES.map((m) => (
                <Chip
                  variant="filter"
                  label={DETAIL_MOBILE_MODE_LABELS[m]}
                  selected={cfg().layout.mobileMode === m}
                  onPress={() => props.onSetMobileMode(m)}
                />
              ))}
        </View>

        {props.wideLayout ? (
          <View class="flex-col gap-[8px]">
            <ButtonGroup variant="connected" size="small">
              <ButtonGroupItem
                label="桌面检视 (340)"
                selected={cfg().sideDrawer.variant === "desktopInspector"}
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
                label="横屏分栏 (320)"
                selected={cfg().sideDrawer.variant === "landscapeSplit"}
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
                  侧栏宽度
                </Text>
                <Text
                  class="text-[12px] font-bold"
                  style={{ color: s().onSurface }}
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
                accessibilityLabel="侧栏宽度"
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

            <View class="flex-row items-center justify-between">
              <Text
                class="text-[12px]"
                style={{ color: s().onSurfaceVariant }}
              >
                点击主区收起侧栏
              </Text>
              <Switch
                checked={cfg().sideDrawer.dismissOnContentTap}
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
      <Card variant="outlined" style={{ padding: 10, gap: 6 }}>
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          工具栏排序与显隐
        </Text>
        {cfg().globalZone.toolbarActions.map((rule, idx) => (
          <View class="flex-row items-center justify-between gap-[4px]">
            <Text
              class="flex-1 text-[12px]"
              style={{
                color: rule.visible ? s().onSurface : s().onSurfaceVariant,
              }}
            >
              {`${idx + 1}. ${DETAIL_TOOLBAR_LABELS[rule.id]}${rule.visible ? "" : "（隐藏）"}`}
            </Text>
            <IconButton
              accessibilityLabel={`上移工具 ${DETAIL_TOOLBAR_LABELS[rule.id]}`}
              variant="text"
              size="small"
              disabled={idx === 0}
              onPress={() => props.onMoveToolbarAction(rule.id, -1)}
            >
              <Icon source={ARROW_UPWARD} size={14} color="onSurfaceVariant" />
            </IconButton>
            <IconButton
              accessibilityLabel={`下移工具 ${DETAIL_TOOLBAR_LABELS[rule.id]}`}
              variant="text"
              size="small"
              disabled={idx === cfg().globalZone.toolbarActions.length - 1}
              onPress={() => props.onMoveToolbarAction(rule.id, 1)}
            >
              <Icon source={ARROW_DOWNWARD} size={14} color="onSurfaceVariant" />
            </IconButton>
            <IconButton
              accessibilityLabel={`切换工具 ${DETAIL_TOOLBAR_LABELS[rule.id]}`}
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
        ))}
      </Card>

      {/* Module Reordering & Visibility */}
      <Card variant="outlined" style={{ padding: 10, gap: 6 }}>
        <Text
          class="text-[12px] leading-[16px] font-bold"
          style={{ color: s().onSurface }}
        >
          模块排序与显隐
        </Text>
        {cfg().globalZone.moduleOrder.map((id, idx) => {
          const hidden = cfg().globalZone.hiddenModules.includes(id);
          return (
            <View class="flex-row items-center justify-between gap-[4px]">
              <Text
                class="flex-1 text-[12px]"
                style={{
                  color: hidden ? s().onSurfaceVariant : s().onSurface,
                }}
              >
                {`${idx + 1}. ${DETAIL_MODULE_LABELS[id]}${hidden ? "（隐藏）" : ""}`}
              </Text>
              <IconButton
                accessibilityLabel={`上移 ${DETAIL_MODULE_LABELS[id]}`}
                variant="text"
                size="small"
                disabled={idx === 0}
                onPress={() => props.onMoveModule(id, -1)}
              >
                <Icon source={ARROW_UPWARD} size={14} color="onSurfaceVariant" />
              </IconButton>
              <IconButton
                accessibilityLabel={`下移 ${DETAIL_MODULE_LABELS[id]}`}
                variant="text"
                size="small"
                disabled={idx === cfg().globalZone.moduleOrder.length - 1}
                onPress={() => props.onMoveModule(id, 1)}
              >
                <Icon source={ARROW_DOWNWARD} size={14} color="onSurfaceVariant" />
              </IconButton>
              <IconButton
                accessibilityLabel={`切换显示 ${DETAIL_MODULE_LABELS[id]}`}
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
        })}
      </Card>

      {/* Sidebar module order customizer (persists to ~/.freya/) */}
      {props.onPersistModuleOrder ? (
        <PtiloDetailModuleOrderCustomizer
          modules={cfg().globalZone.moduleOrder.map((id) => ({
            id,
            label: DETAIL_MODULE_LABELS[id],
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
      <View class="flex-row items-center justify-between">
        <Text
          class="text-[10px]"
          style={{ color: s().onSurfaceVariant }}
        >
          {PTILO_DETAIL_FREYA_KEYS.toolbarCustomization}
        </Text>
        <Button
          variant="outlined"
          size="small"
          label="重置默认"
          leadingIcon={<Icon source={RESTART_ALT} size={14} color="onSurfaceVariant" />}
          onPress={() => props.onUpdateConfig(PTILO_DETAIL_CUSTOMIZER_DEFAULTS)}
        />
      </View>
    </View>
  );
}

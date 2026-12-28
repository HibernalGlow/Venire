/**
 * Standalone verification sandbox for Ptilo Image Detail Customization.
 *
 * Consumes:
 * - `../packages/venire-ui/src/components/detail/detail_customizer_contract`
 * - `../packages/venire-ui/src/components/expressive/VenireControlDial`
 * - `../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer`
 * - `../packages/venire-ui/src/components/expressive/expressive_theme`
 * - `nsh-m3@0.3.3` (`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`,
 *   `Divider`, `Icon`, `IconButton`, `Switch`, `Badge`) + `nsh-m3/icons/rounded`
 *
 * Designed for 13:57 `Neon` dual-platform detail page sprint verification:
 * - Desktop: `VenireNonModalSideDrawer` Inspector (`customize` / `comments`)
 * - Mobile: `VenireControlDial` radial fan + `VenireControlDialPreview`
 * - Live normalized config + `~/.freya/` key preview
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  Switch,
} from "nsh-m3";
import {
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  BOOKMARK,
  CLOSE,
  DASHBOARD,
  FAVORITE,
  FOLDER,
  LAYERS,
  LIST,
  PERSON,
  RESTART_ALT,
  SCHEDULE,
  SETTINGS,
  STAR,
  TAG,
  TUNE,
  VIEW_AGENDA,
  VISIBILITY_OFF,
} from "nsh-m3/icons/rounded";
import {
  encodePtiloDetailCustomizerConfig,
  normalizePtiloDetailCustomizerConfig,
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_DESKTOP_LAYOUT_MODES,
  PTILO_DETAIL_FREYA_KEYS,
  PTILO_DETAIL_MOBILE_LAYOUT_MODES,
  PTILO_DETAIL_TABS_MODES,
  type PtiloDetailCustomizerConfig,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailDialActionId,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloDetailTabsMode,
  type PtiloDetailToolbarActionId,
} from "../packages/venire-ui/src/components/detail/detail_customizer_contract";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireControlDial,
  VenireControlDialPreview,
  type VenireControlDialActionSpec,
  type VenireControlDialPlacement,
} from "../packages/venire-ui/src/components/expressive/VenireControlDial";
import {
  computeVenireSideDrawerWidth,
  VenireNonModalSideDrawer,
} from "../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer";

const MODULE_LABELS: Readonly<Record<PtiloDetailModuleId, string>> = {
  tabs: "关联标签页",
  identity: "身份与操作卡",
  tags: "标签分组卡",
  comments: "评论区块",
  artistMore: "画师更多作品",
  related: "相关推荐",
  stats: "统计与信息",
};

const TOOLBAR_LABELS: Readonly<Record<PtiloDetailToolbarActionId, string>> = {
  pin: "置顶",
  bubble: "气泡",
  layout: "布局",
  danmaku: "弹幕",
  close: "关闭",
  customize: "自定义",
};

const DESKTOP_MODE_LABELS: Readonly<Record<PtiloDetailDesktopLayoutMode, string>> = {
  center: "居中",
  dockedLeft: "左停靠",
  dockedRight: "右停靠",
  floatingLeft: "左浮窗",
  floatingRight: "右浮窗",
  expanded: "展开",
};

const MOBILE_MODE_LABELS: Readonly<Record<PtiloDetailMobileLayoutMode, string>> = {
  singleColumn: "单列流",
  compactSheet: "紧凑面板",
  immersive: "沉浸",
};

const DIAL_ACTION_SPECS: readonly VenireControlDialActionSpec<PtiloDetailDialActionId>[] = [
  { id: "bookmark", label: "收藏", iconSvg: FAVORITE },
  { id: "follow", label: "关注", iconSvg: PERSON },
  { id: "download", label: "下载", iconSvg: FOLDER },
  { id: "keep", label: "暂存", iconSvg: BOOKMARK },
  { id: "watchLater", label: "稍后看", iconSvg: SCHEDULE },
  { id: "translate", label: "翻译", iconSvg: TAG },
  { id: "reader", label: "阅读", iconSvg: VIEW_AGENDA },
  { id: "comments", label: "评论", iconSvg: LIST },
  { id: "customize", label: "自定义", iconSvg: TUNE },
  { id: "toggleLayout", label: "布局", iconSvg: LAYERS },
  { id: "openExternal", label: "外链", iconSvg: DASHBOARD },
  { id: "share", label: "精选", iconSvg: STAR },
];

const PLACEMENT_OPTIONS: readonly { readonly id: VenireControlDialPlacement; readonly label: string }[] = [
  { id: "auto", label: "自动" },
  { id: "dial_bottom_left", label: "左下转盘" },
  { id: "dial_bottom_right", label: "右下转盘" },
  { id: "bar_bottom_center", label: "居中底栏" },
];

function PreviewContent(props: {
  readonly appearance: () => "light" | "dark";
  readonly onToggleAppearance: () => void;
}) {
  const theme = useVenireExpressiveTheme();

  const platform = signal<"desktop" | "mobile">("desktop");
  const drawerOpen = signal(true);
  const drawerPanel = signal<"customize" | "comments">("customize");
  const dialExpanded = signal(true);
  const lastAction = signal("就绪：切换参数观察实时预览");
  const config = signal<PtiloDetailCustomizerConfig>(PTILO_DETAIL_CUSTOMIZER_DEFAULTS);

  const updateConfig = (next: PtiloDetailCustomizerConfig) => {
    config.set(normalizePtiloDetailCustomizerConfig(next));
  };

  const setDesktopMode = (desktopMode: PtiloDetailDesktopLayoutMode) => {
    const cur = config();
    updateConfig({ ...cur, layout: { ...cur.layout, desktopMode } });
    lastAction.set(`桌面布局 → ${DESKTOP_MODE_LABELS[desktopMode]}`);
  };

  const setMobileMode = (mobileMode: PtiloDetailMobileLayoutMode) => {
    const cur = config();
    updateConfig({ ...cur, layout: { ...cur.layout, mobileMode } });
    lastAction.set(`移动布局 → ${MOBILE_MODE_LABELS[mobileMode]}`);
  };

  const setTabsMode = (tabsMode: PtiloDetailTabsMode) => {
    const cur = config();
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, tabsMode } });
    lastAction.set(`标签页模式 → ${tabsMode}`);
  };

  const toggleToolbarAction = (id: PtiloDetailToolbarActionId) => {
    const cur = config();
    const toolbarActions = cur.globalZone.toolbarActions.map((rule) =>
      rule.id === id ? { ...rule, visible: !rule.visible } : rule,
    );
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, toolbarActions } });
    lastAction.set(`工具栏项「${TOOLBAR_LABELS[id]}」显隐已切换`);
  };

  const toggleModuleHidden = (id: PtiloDetailModuleId) => {
    const cur = config();
    const hidden = new Set(cur.globalZone.hiddenModules);
    if (hidden.has(id)) hidden.delete(id);
    else hidden.add(id);
    updateConfig({
      ...cur,
      globalZone: { ...cur.globalZone, hiddenModules: [...hidden] },
    });
    lastAction.set(`模块「${MODULE_LABELS[id]}」显隐已切换`);
  };

  const moveModule = (id: PtiloDetailModuleId, delta: -1 | 1) => {
    const cur = config();
    const order = [...cur.globalZone.moduleOrder];
    const idx = order.indexOf(id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= order.length) return;
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    updateConfig({ ...cur, globalZone: { ...cur.globalZone, moduleOrder: order } });
    lastAction.set(`模块「${MODULE_LABELS[id]}」已${delta < 0 ? "上移" : "下移"}`);
  };

  const setDialPlacement = (placement: VenireControlDialPlacement) => {
    const cur = config();
    updateConfig({ ...cur, controlDial: { ...cur.controlDial, placement } });
    lastAction.set(`转盘位置 → ${placement}`);
  };

  const resetDefaults = () => {
    config.set(PTILO_DETAIL_CUSTOMIZER_DEFAULTS);
    lastAction.set("已恢复默认自定义契约配置");
  };

  const encodedPreview = () => JSON.stringify(encodePtiloDetailCustomizerConfig(config()), null, 2);

  const visibleModules = () =>
    config().globalZone.moduleOrder.filter(
      (id) => !config().globalZone.hiddenModules.includes(id),
    );

  const drawerWidth = () =>
    computeVenireSideDrawerWidth(
      config().sideDrawer.variant,
      config().sideDrawer.width,
      config().sideDrawer.maxContainerWidth,
    );

  const inspectorPanel = () => (
    <Scroll style={{ flex: 1 }}>
      <View style={{ gap: 12, paddingBottom: 16 }}>
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label="实时自定义"
            selected={drawerPanel() === "customize"}
            onPress={() => drawerPanel.set("customize")}
          />
          <ButtonGroupItem
            label="完整评论"
            selected={drawerPanel() === "comments"}
            onPress={() => drawerPanel.set("comments")}
          />
        </ButtonGroup>

        {drawerPanel() === "customize" ? (
          <View style={{ gap: 12 }}>
            <Card variant="outlined" style={{ padding: 10, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                侧抽屉形态
              </Text>
              <ButtonGroup variant="connected" size="small">
                <ButtonGroupItem
                  label="桌面检视 (340)"
                  selected={config().sideDrawer.variant === "desktopInspector"}
                  onPress={() =>
                    updateConfig({
                      ...config(),
                      sideDrawer: {
                        ...config().sideDrawer,
                        variant: "desktopInspector",
                        width: 340,
                      },
                    })
                  }
                />
                <ButtonGroupItem
                  label="横屏分栏 (320)"
                  selected={config().sideDrawer.variant === "landscapeSplit"}
                  onPress={() =>
                    updateConfig({
                      ...config(),
                      sideDrawer: {
                        ...config().sideDrawer,
                        variant: "landscapeSplit",
                        width: 320,
                      },
                    })
                  }
                />
              </ButtonGroup>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                  点击主区收起侧栏
                </Text>
                <Switch
                  checked={config().sideDrawer.dismissOnContentTap}
                  onChange={(event) =>
                    updateConfig({
                      ...config(),
                      sideDrawer: { ...config().sideDrawer, dismissOnContentTap: event.checked },
                    })
                  }
                />
              </View>
            </Card>

            <Card variant="outlined" style={{ padding: 10, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                工具栏显隐
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {config().globalZone.toolbarActions.map((rule) => (
                  <Chip
                    variant="filter"
                    label={TOOLBAR_LABELS[rule.id]}
                    selected={rule.visible}
                    onPress={() => toggleToolbarAction(rule.id)}
                  />
                ))}
              </View>
            </Card>

            <Card variant="outlined" style={{ padding: 10, gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                模块排序与显隐
              </Text>
              {config().globalZone.moduleOrder.map((id, idx) => {
                const hidden = config().globalZone.hiddenModules.includes(id);
                return (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 4,
                      paddingVertical: 2,
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        color: hidden
                          ? theme().colors.onSurfaceVariant
                          : theme().colors.onSurface,
                      }}
                    >
                      {`${idx + 1}. ${MODULE_LABELS[id]}${hidden ? "（隐藏）" : ""}`}
                    </Text>
                    <IconButton
                      accessibilityLabel={`上移 ${MODULE_LABELS[id]}`}
                      variant="text"
                      size="small"
                      disabled={idx === 0}
                      onPress={() => moveModule(id, -1)}
                    >
                      <Icon source={ARROW_UPWARD} size={14} color="onSurfaceVariant" />
                    </IconButton>
                    <IconButton
                      accessibilityLabel={`下移 ${MODULE_LABELS[id]}`}
                      variant="text"
                      size="small"
                      disabled={idx === config().globalZone.moduleOrder.length - 1}
                      onPress={() => moveModule(id, 1)}
                    >
                      <Icon source={ARROW_DOWNWARD} size={14} color="onSurfaceVariant" />
                    </IconButton>
                    <IconButton
                      accessibilityLabel={`切换显示 ${MODULE_LABELS[id]}`}
                      variant={hidden ? "tonal" : "text"}
                      size="small"
                      onPress={() => toggleModuleHidden(id)}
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
          </View>
        ) : (
          <Card variant="outlined" style={{ padding: 12, gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              完整评论侧栏占位（待 Wave 2 接入 imageDetail.ts）
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              此处复用 VenireNonModalSideDrawer 承载 PtiloDetailFullCommentsPane，支持加载态、空态与分页失败重试。
            </Text>
          </Card>
        )}
      </View>
    </Scroll>
  );

  const stageBody = () => (
    <Scroll style={{ flex: 1 }}>
      <View style={{ padding: 16, gap: 14 }}>
        {/* Header controls */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: theme().colors.onSurface }}>
              详情页自定义沙盒（Neon 预演）
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {lastAction()}
            </Text>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <ButtonGroup variant="connected" size="small">
              <ButtonGroupItem
                label="桌面侧栏"
                selected={platform() === "desktop"}
                onPress={() => platform.set("desktop")}
              />
              <ButtonGroupItem
                label="移动转盘"
                selected={platform() === "mobile"}
                onPress={() => platform.set("mobile")}
              />
            </ButtonGroup>

            <Button
              variant="tonal"
              size="small"
              label={props.appearance() === "dark" ? "深色" : "浅色"}
              onPress={props.onToggleAppearance}
            />

            <Button
              variant="outlined"
              size="small"
              label="重置默认"
              leadingIcon={<Icon source={RESTART_ALT} size={15} color="onSurfaceVariant" />}
              onPress={resetDefaults}
            />

            {platform() === "desktop" ? (
              <Button
                variant={drawerOpen() ? "filled" : "tonal"}
                size="small"
                label={drawerOpen() ? "收起侧栏" : "打开侧栏"}
                leadingIcon={
                  <Icon
                    source={drawerOpen() ? CLOSE : SETTINGS}
                    size={15}
                    color={drawerOpen() ? "onPrimary" : "onSecondaryContainer"}
                  />
                }
                onPress={() => drawerOpen.set(!drawerOpen())}
              />
            ) : null}
          </View>
        </View>

        <Divider orientation="horizontal" color="outlineVariant" />

        {/* Layout mode + Tabs mode bar */}
        <Card variant="filled" style={{ padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              {platform() === "desktop"
                ? `桌面布局模式（当前：${DESKTOP_MODE_LABELS[config().layout.desktopMode]}）`
                : `移动布局模式（当前：${MOBILE_MODE_LABELS[config().layout.mobileMode]}）`}
            </Text>
            <Chip
              variant="assist"
              label={
                platform() === "desktop"
                  ? `Inspector ${drawerWidth()}px`
                  : `Dial R${Math.round(config().controlDial.radius)}`
              }
            />
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {platform() === "desktop"
              ? PTILO_DETAIL_DESKTOP_LAYOUT_MODES.map((m) => (
                  <Chip
                    variant="filter"
                    label={DESKTOP_MODE_LABELS[m]}
                    selected={config().layout.desktopMode === m}
                    onPress={() => setDesktopMode(m)}
                  />
                ))
              : PTILO_DETAIL_MOBILE_LAYOUT_MODES.map((m) => (
                  <Chip
                    variant="filter"
                    label={MOBILE_MODE_LABELS[m]}
                    selected={config().layout.mobileMode === m}
                    onPress={() => setMobileMode(m)}
                  />
                ))}
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              标签页模式：
            </Text>
            {PTILO_DETAIL_TABS_MODES.map((mode) => (
              <Chip
                variant="assist"
                label={mode}
                selected={config().globalZone.tabsMode === mode}
                onPress={() => setTabsMode(mode)}
              />
            ))}
          </View>
        </Card>

        {/* Active module preview */}
        <Card variant="outlined" style={{ padding: 12, gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            当前渲染模块顺序（共 {visibleModules().length} 项）
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {visibleModules().map((id, idx) => (
              <Chip
                variant="assist"
                label={`${idx + 1}. ${MODULE_LABELS[id]}`}
              />
            ))}
          </View>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {`持久化键：${PTILO_DETAIL_FREYA_KEYS.toolbarCustomization} / ${PTILO_DETAIL_FREYA_KEYS.controlDialBindings} / ${PTILO_DETAIL_FREYA_KEYS.sideDrawerConfig}`}
          </Text>
        </Card>

        {/* Control dial live preview */}
        <Card variant="outlined" style={{ padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              VenireControlDial 实时预览
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {PLACEMENT_OPTIONS.map((opt) => (
                <Chip
                  variant="filter"
                  label={opt.label}
                  selected={config().controlDial.placement === opt.id}
                  onPress={() => setDialPlacement(opt.id)}
                />
              ))}
            </View>
          </View>

          <VenireControlDialPreview
            testID="detail-customizer-dial-preview"
            actions={DIAL_ACTION_SPECS}
            bindings={config().controlDial}
            isPhone={platform() === "mobile"}
          />

          {platform() === "mobile" ? (
            <View style={{ alignItems: "center", paddingTop: 4 }}>
              <VenireControlDial
                testID="detail-customizer-dial-live"
                actions={DIAL_ACTION_SPECS}
                bindings={config().controlDial}
                isPhone={true}
                expanded={dialExpanded()}
                onExpandedChange={(next) => dialExpanded.set(next)}
                onAction={(id) => lastAction.set(`转盘触发动作 → ${id}`)}
              />
            </View>
          ) : null}
        </Card>

        {/* Encoded ~/.freya/ JSON preview */}
        <Card variant="filled" style={{ padding: 12, gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
            编码 JSON 预览（~/.freya/ 落盘格式）
          </Text>
          <Text
            style={{
              fontSize: 11,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {encodedPreview()}
          </Text>
        </Card>
      </View>
    </Scroll>
  );

  return (
    <View
      testID="detail-customizer-preview-root"
      style={{
        flex: 1,
        backgroundColor: theme().colors.surface,
      }}
    >
      {platform() === "desktop" ? (
        <VenireNonModalSideDrawer
          testID="detail-customizer-side-drawer"
          open={drawerOpen()}
          variant={config().sideDrawer.variant}
          width={config().sideDrawer.width}
          maxContainerWidth={config().sideDrawer.maxContainerWidth}
          dismissOnContentTap={config().sideDrawer.dismissOnContentTap}
          title={drawerPanel() === "customize" ? "详情页自定义" : "完整评论"}
          subtitle={`${config().sideDrawer.variant} · ${drawerWidth()}px`}
          onDismiss={() => drawerOpen.set(false)}
          drawerContent={inspectorPanel()}
        >
          {stageBody()}
        </VenireNonModalSideDrawer>
      ) : (
        stageBody()
      )}
    </View>
  );
}

export function DetailCustomizerPreviewShowcase() {
  const appearance = signal<"light" | "dark">("dark");
  return (
    <VenireExpressiveThemeProvider
      preset="emeraldMist"
      appearanceOverride={appearance()}
    >
      <PreviewContent
        appearance={() => appearance()}
        onToggleAppearance={() => appearance.set(appearance() === "dark" ? "light" : "dark")}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(DetailCustomizerPreviewShowcase);

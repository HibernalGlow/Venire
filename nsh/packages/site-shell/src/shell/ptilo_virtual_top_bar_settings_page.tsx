// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_virtual_top_bar_settings_page.dart
import { Scroll, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type VirtualMobileBubblePlacement = "bottomRight" | "bottomLeft" | "topRight" | "hidden";

export interface VirtualTopBarTabOption {
  readonly id: number;
  readonly label: string;
}

export interface VirtualTopBarActionSpec {
  readonly id: string;
  readonly label: string;
  readonly pinned: boolean;
}

export interface VirtualTopBarManagedPage {
  readonly id: string;
  readonly label: string;
  readonly hasOverride?: boolean;
}

export interface PtiloVirtualTopBarSettingsPageProps {
  readonly managedPages?: readonly VirtualTopBarManagedPage[];
  readonly bubblePlacement?: VirtualMobileBubblePlacement;
  readonly compactActions?: boolean;
  readonly showTabLabels?: boolean;
  readonly onChangeBubblePlacement?: (placement: VirtualMobileBubblePlacement) => void;
  readonly onToggleCompactActions?: (enabled: boolean) => void;
  readonly onToggleShowTabLabels?: (enabled: boolean) => void;
  readonly onOpenPageEditor?: (pageId: string) => void;
  readonly onClearPageOverride?: (pageId: string) => void;
  readonly onResetDefaults?: () => void;
  readonly onClose?: () => void;
}

const BUBBLE_PLACEMENT_OPTIONS: readonly {
  readonly id: VirtualMobileBubblePlacement;
  readonly label: string;
}[] = [
  { id: "bottomRight", label: "右下角" },
  { id: "bottomLeft", label: "左下角" },
  { id: "topRight", label: "右上角" },
  { id: "hidden", label: "隐藏" },
];

export const DEFAULT_VIRTUAL_TOP_BAR_TABS: readonly VirtualTopBarTabOption[] = [
  { id: 0, label: "推荐" },
  { id: 1, label: "标签" },
];

export const DEFAULT_VIRTUAL_PAGE_ACTION_SPECS: readonly VirtualTopBarActionSpec[] = [
  { id: "layout", label: "布局", pinned: true },
  { id: "filter", label: "筛选", pinned: true },
  { id: "refresh", label: "刷新", pinned: true },
  { id: "search", label: "搜索", pinned: true },
  { id: "more", label: "更多", pinned: false },
];

export const DEFAULT_MANAGED_PAGES: readonly VirtualTopBarManagedPage[] = [
  { id: "recommend", label: "推荐" },
  { id: "discover", label: "发现" },
  { id: "following", label: "关注" },
  { id: "library", label: "收藏" },
  { id: "search", label: "搜索" },
];

export function Tree__PtiloVirtualTopBarSettingsPageState__virtualTabs() {
  return DEFAULT_VIRTUAL_TOP_BAR_TABS;
}

export function Tree__PtiloVirtualTopBarSettingsPageState__virtualPageActionSpecs() {
  return DEFAULT_VIRTUAL_PAGE_ACTION_SPECS;
}

export function Tree__SubPageSectionHeader_build(props: {
  readonly title?: string;
  readonly subtitle?: string;
}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <View class="flex-col" style={{ gap: 2 }}>
      <Text style={{ fontSize: 14, fontWeight: "800", color: themeState().colors.onSurface }}>
        {props.title ?? ""}
      </Text>
      {props.subtitle ? (
        <Text style={{ fontSize: 11.5, color: themeState().colors.onSurfaceVariant }}>
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__VirtualTopBarPreviewCard_build(props: {
  readonly compactActions?: boolean;
  readonly showTabLabels?: boolean;
  readonly activeTabId?: number;
  readonly onSelectTab?: (tabId: number) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const activeTab = () => props.activeTabId ?? 0;

  return (
    <Card
      testID="virtual-top-bar-preview-card"
      variant="outlined"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
    >
      <View class="flex-col" style={{ padding: 14, gap: 12 }}>
        <View class="flex-row items-center justify-between">
          <Text style={{ fontSize: 12, fontWeight: "700", color: themeState().colors.onSurfaceVariant }}>
            虚拟顶栏实时预览
          </Text>
          <Badge
            inline={true}
            label={props.compactActions ? "紧凑动作" : "标准动作"}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
        <Card variant="filled" shape="large" containerColor="surfaceContainerHigh">
          <View
            class="flex-row items-center justify-between"
            style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}
          >
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {DEFAULT_VIRTUAL_TOP_BAR_TABS.map((tab) => (
                <ButtonGroupItem
                  selected={tab.id === activeTab()}
                  label={props.showTabLabels === false ? `${tab.id + 1}` : tab.label}
                  accessibilityLabel={`预览标签：${tab.label}`}
                  onPress={() => props.onSelectTab?.(tab.id)}
                />
              ))}
            </ButtonGroup>
            <View class="flex-row items-center" style={{ gap: 4 }}>
              {DEFAULT_VIRTUAL_PAGE_ACTION_SPECS.filter((a) =>
                props.compactActions ? a.pinned : true,
              ).map((spec) => (
                <Badge
                  inline={true}
                  label={spec.label}
                  containerColor="surfaceContainerHighest"
                  contentColor="onSurface"
                />
              ))}
            </View>
          </View>
        </Card>
      </View>
    </Card>
  );
}

export function Tree__PtiloVirtualTopBarSettingsPageState_build(
  props: PtiloVirtualTopBarSettingsPageProps = {},
) {
  const themeState = useVenireExpressiveTheme();
  const previewTabId = signal(0);
  const localCompact = signal(Boolean(props.compactActions));
  const localShowLabels = signal(props.showTabLabels !== false);
  const localBubble = signal<VirtualMobileBubblePlacement>(props.bubblePlacement ?? "bottomRight");

  const compact = () => props.compactActions ?? localCompact();
  const showLabels = () => (props.showTabLabels !== undefined ? props.showTabLabels : localShowLabels());
  const bubble = () => props.bubblePlacement ?? localBubble();
  const pages = () => props.managedPages ?? DEFAULT_MANAGED_PAGES;

  return (
    <Scroll style={{ flex: 1, backgroundColor: themeState().colors.surface }}>
      <View
        testID="virtual-top-bar-settings-page"
        class="flex-col"
        style={{ padding: 16, gap: 16 }}
      >
        <View class="flex-row items-center justify-between">
          <Tree__SubPageSectionHeader_build
            title="顶栏与悬浮气泡设置"
            subtitle="统一管理全局默认顶栏动作密度与各页面覆盖规则"
          />
          {props.onResetDefaults ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="重置顶栏全局默认设置"
              label="恢复默认"
              onPress={props.onResetDefaults}
            />
          ) : null}
        </View>

        <Tree__VirtualTopBarPreviewCard_build
          compactActions={compact()}
          showTabLabels={showLabels()}
          activeTabId={previewTabId()}
          onSelectTab={(id) => previewTabId.set(id)}
        />

        <Card variant="outlined" shape="large" containerColor="surfaceContainerLow">
          <View class="flex-col" style={{ padding: 14, gap: 12 }}>
            <View class="flex-row items-center justify-between">
              <Text style={{ fontSize: 13, fontWeight: "700", color: themeState().colors.onSurface }}>
                紧凑动作按钮
              </Text>
              <Switch
                checked={compact()}
                onChange={(e) => {
                  localCompact.set(e.checked);
                  props.onToggleCompactActions?.(e.checked);
                }}
              />
            </View>
            <Divider />
            <View class="flex-row items-center justify-between">
              <Text style={{ fontSize: 13, fontWeight: "700", color: themeState().colors.onSurface }}>
                显示标签文字
              </Text>
              <Switch
                checked={showLabels()}
                onChange={(e) => {
                  localShowLabels.set(e.checked);
                  props.onToggleShowTabLabels?.(e.checked);
                }}
              />
            </View>
          </View>
        </Card>

        <View class="flex-col" style={{ gap: 8 }}>
          <Tree__SubPageSectionHeader_build
            title="移动端悬浮气泡位置"
            subtitle="控制快捷入口气泡在窄屏视口中的停靠角"
          />
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {BUBBLE_PLACEMENT_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={bubble() === opt.id}
                label={opt.label}
                accessibilityLabel={`悬浮气泡位置：${opt.label}`}
                onPress={() => {
                  localBubble.set(opt.id);
                  props.onChangeBubblePlacement?.(opt.id);
                }}
              />
            ))}
          </ButtonGroup>
        </View>

        <View class="flex-col" style={{ gap: 8 }}>
          <Tree__SubPageSectionHeader_build
            title="页面覆盖规则"
            subtitle="可为单个页面独立定制或清除覆盖"
          />
          {pages().map((page) => (
            <Card variant="outlined" shape="large" containerColor="surfaceContainerLow">
              <View
                class="flex-row items-center justify-between"
                style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}
              >
                <View class="flex-row items-center" style={{ gap: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: themeState().colors.onSurface }}>
                    {page.label}
                  </Text>
                  <Badge
                    inline={true}
                    label={page.hasOverride ? "已覆盖" : "跟随全局"}
                    containerColor={page.hasOverride ? "primaryContainer" : "surfaceContainerHighest"}
                    contentColor={page.hasOverride ? "onPrimaryContainer" : "onSurfaceVariant"}
                  />
                </View>
                <View class="flex-row items-center" style={{ gap: 6 }}>
                  {page.hasOverride && props.onClearPageOverride ? (
                    <Button
                      variant="text"
                      size="extraSmall"
                      accessibilityLabel={`清除${page.label}页面顶栏覆盖`}
                      label="清除"
                      onPress={() => props.onClearPageOverride?.(page.id)}
                    />
                  ) : null}
                  {props.onOpenPageEditor ? (
                    <Button
                      variant="tonal"
                      size="extraSmall"
                      accessibilityLabel={`定制${page.label}页面顶栏`}
                      label="定制"
                      onPress={() => props.onOpenPageEditor?.(page.id)}
                    />
                  ) : null}
                </View>
              </View>
            </Card>
          ))}
        </View>

        {props.onClose ? (
          <View class="flex-row justify-end">
            <Button variant="tonal" size="small" label="完成" onPress={props.onClose} />
          </View>
        ) : null}
      </View>
    </Scroll>
  );
}

export function Tree_PtiloVirtualTopBarSettingsPage_open(
  props: PtiloVirtualTopBarSettingsPageProps = {},
) {
  return <Tree__PtiloVirtualTopBarSettingsPageState_build {...props} />;
}

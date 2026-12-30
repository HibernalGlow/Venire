/**
 * Real imported Group B workspace switcher popover harness (1920x1209).
 * Directly mounts `VenireWorkspaceSwitcherPopover` from
 * `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover`
 * inside `VenireExpressiveThemeProvider` with zero hardcoded mock canvas.
 *
 * Every callback is wired to real reactive state:
 * - Workspace switching updates active item, badge, and stage content
 * - Dismiss / rail trigger closes and re-opens the popover
 * - Fullscreen toggle collapses the 70px rail and expands the workspace stage
 * - Manage workspaces opens an inline sheet to add new workspaces or toggle pin state
 */

import { mount, signal, Text, View } from "nsh";
import { setShimAppearance } from "./nsh-m3.shim";
import { VenireWorkspaceSwitcherPopover } from "../../../packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover";
import type { VenireSwitcherWorkspaceItem } from "../../../packages/venire-ui/src/components/bubbles/types";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";

const INITIAL_WORKSPACES: readonly VenireSwitcherWorkspaceItem[] = [
  {
    id: "ws-recommend",
    name: "推荐画廊",
    iconText: "P",
    subtitle: "32 位关注画师 · 实时更新",
    accentColor: "#5D7A44",
    pinned: true,
  },
  {
    id: "ws-manga",
    name: "夜航漫画",
    iconText: "漫",
    subtitle: "读至第 14 话 · 68%",
    accentColor: "#4F6D7A",
    badgeText: "68%",
  },
  {
    id: "ws-novel",
    name: "星海轻小说",
    iconText: "书",
    subtitle: "小说系列 · 12 章",
    accentColor: "#9C4146",
    badgeText: "12章",
  },
];

export function RealBubblesPopover() {
  const isDark = signal(true);
  const workspaces = signal<readonly VenireSwitcherWorkspaceItem[]>(INITIAL_WORKSPACES);
  const activeWorkspaceId = signal("ws-recommend");
  const popoverOpen = signal(true);
  const isFullscreen = signal(false);
  const manageOpen = signal(false);
  const createdCount = signal(0);

  const activeWorkspace = () =>
    workspaces().find((w) => w.id === activeWorkspaceId()) ?? workspaces()[0];

  const createWorkspace = () => {
    const nextNum = createdCount() + 1;
    createdCount.set(nextNum);
    const newId = `ws-custom-${nextNum}`;
    const newItem: VenireSwitcherWorkspaceItem = {
      id: newId,
      name: `新建空间 ${nextNum}`,
      iconText: "新",
      subtitle: "自定义工作空间",
      accentColor: "#3E5BA9",
      badgeText: "新",
    };
    workspaces.set([...workspaces(), newItem]);
    activeWorkspaceId.set(newId);
    manageOpen.set(false);
    popoverOpen.set(true);
  };

  const togglePin = (id: string) => {
    workspaces.set(
      workspaces().map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w)),
    );
  };

  const renderStage = (dark: boolean) => {
    setShimAppearance(dark ? "dark" : "light");
    return (
    <View
      class="w-[1920px] h-[1209px] relative"
      style={{
        backgroundColor: dark ? "#11140E" : "#F8FAF0",
      }}
    >
      {/* Left rail hidden in fullscreen mode */}
      {!isFullscreen() ? (
        <View
          class="absolute left-0 top-0 bottom-0 w-[70px] items-center justify-end pb-[24px]"
          style={{
            backgroundColor: dark ? "#1E211A" : "#ECEFE4",
          }}
        >
          <View
            testID="open-switcher"
            role="button"
            accessibilityLabel="打开工作区切换面板"
            onPress={() => popoverOpen.set(!popoverOpen())}
            class="w-[44px] h-[44px] rounded-full items-center justify-center"
            style={{
              backgroundColor: dark ? "#2E3129" : "#DDE4CE",
            }}
          >
            <Text
              class="text-[14px] font-semibold"
              style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
            >
              {activeWorkspace().iconText}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Active workspace stage summary */}
      <View
        class="absolute top-[40px] flex-col gap-[6px]"
        style={{
          left: isFullscreen() ? 40 : 102,
        }}
      >
        <Text
          class="text-[22px] font-semibold"
          style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
        >
          {`当前空间：${activeWorkspace().name}`}
        </Text>
        <Text
          class="text-[13px]"
          style={{ color: dark ? "#A9ADA1" : "#5B6053" }}
        >
          {`${activeWorkspace().subtitle} · ${isFullscreen() ? "全屏模式" : "常规模式"}`}
        </Text>
      </View>

      <VenireWorkspaceSwitcherPopover
        workspaces={workspaces()}
        activeWorkspaceId={() => activeWorkspaceId()}
        isDark={() => dark}
        themeMode={() => "calm_m3e"}
        open={() => popoverOpen()}
        panelWidth={336}
        anchorLeft={isFullscreen() ? 24 : 82}
        anchorTop={300}
        showScrim={true}
        reducedMotion={true}
        onSelectWorkspace={(id) => {
          activeWorkspaceId.set(id);
        }}
        onManageWorkspaces={() => {
          manageOpen.set(true);
        }}
        onToggleFullscreen={() => {
          isFullscreen.set(!isFullscreen());
        }}
        onDismiss={() => {
          popoverOpen.set(false);
        }}
      />

      {/* Real inline workspace management panel */}
      {manageOpen() ? (
        <View
          class="absolute left-[440px] top-[300px] w-[320px] p-[16px] flex-col gap-[10px]"
          style={{
            borderRadius: 24,
            backgroundColor: dark ? "#1C1F18" : "#FFFFFF",
            borderWidth: 1,
            borderColor: dark ? "#3A3E35" : "#D4D9CB",
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text
              class="text-[15px] font-semibold"
              style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
            >
              管理工作空间
            </Text>
            <View
              testID="close-manage"
              role="button"
              accessibilityLabel="关闭管理面板"
              onPress={() => manageOpen.set(false)}
              class="px-[10px] py-[4px] rounded-full"
              style={{ backgroundColor: dark ? "#2E3129" : "#ECEFE4" }}
            >
              <Text
                class="text-[12px]"
                style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
              >
                关闭
              </Text>
            </View>
          </View>

          {workspaces().map((ws) => (
            <View class="flex-row items-center justify-between py-[4px]">
              <Text
                class="text-[13px] truncate"
                style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
              >
                {ws.pinned ? `${ws.name} ★` : ws.name}
              </Text>
              <View
                role="button"
                accessibilityLabel={`切换置顶 ${ws.name}`}
                onPress={() => togglePin(ws.id)}
                class="px-[8px] py-[3px] rounded-full"
                style={{ backgroundColor: dark ? "#2E3129" : "#DDE4CE" }}
              >
                <Text
                  class="text-[11px]"
                  style={{ color: dark ? "#E2E3D9" : "#1A1C16" }}
                >
                  {ws.pinned ? "取消置顶" : "置顶"}
                </Text>
              </View>
            </View>
          ))}

          <View
            testID="create-workspace"
            role="button"
            accessibilityLabel="新建工作空间"
            onPress={createWorkspace}
            class="w-full h-[38px] rounded-full items-center justify-center"
            style={{ backgroundColor: dark ? "#49533E" : "#5D7A44" }}
          >
            <Text class="text-[13px] font-medium" style={{ color: "#FFFFFF" }}>
              + 新建工作空间
            </Text>
          </View>
        </View>
      ) : null}

      <View
        testID="toggle-theme"
        role="button"
        accessibilityLabel="切换主题"
        onPress={() => isDark.set(!isDark())}
        class="absolute right-[20px] top-[20px] px-[14px] py-[8px] rounded-full"
        style={{
          backgroundColor: dark ? "#2E3129" : "#DDE4CE",
        }}
      >
        <Text
          class="text-[12px] font-medium"
          style={{
            color: dark ? "#E2E3D9" : "#1A1C16",
          }}
        >
          {dark ? "Dark" : "Light"}
        </Text>
      </View>
    </View>
    );
  };

  return isDark() ? (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      {renderStage(true)}
    </VenireExpressiveThemeProvider>
  ) : (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="light">
      {renderStage(false)}
    </VenireExpressiveThemeProvider>
  );
}

mount(RealBubblesPopover);
export default RealBubblesPopover;

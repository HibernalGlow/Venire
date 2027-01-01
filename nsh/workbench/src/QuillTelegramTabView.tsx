import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
/**
 * Standalone Telegram site view hosting `HibernalGlow/quill` directly inside
 * Venire's content area while preserving the Venire Telegram sidebar (`NSH-88`).
 *
 * - macOS AppKit (`native` target) with `libvenire_quill_view.dylib`:
 *   mounts the borderless Quill `NSView` (`dev.venire/quill`) filling the
 *   content area and dispatches sidebar tab/search/menu/theme commands into it.
 * - GPUI Fast target: mounts Quill directly through the host's registered
 *   same-process `NativeComponent`, without loading a second GPUI runtime.
 * - Fallback before `libvenire_quill_view.dylib` is built: displays runtime
 *   paths (TDLib 1.8.73 in `~/.freya/shared`, isolated `QUILL_DATA_ROOT`) and
 *   allows Mode 2 external launch/stop.
 */

import {
  computed,
  effect,
  linkedSignal,
  nativeComponent,
  Scroll,
  signal,
  Text,
  View,
  type NativeComponentRef,
} from "nsh";
import { Input } from "nsh/base";
import { QuillNative } from "venire-quill-native";
import { nativeWorkspaceViewStyle } from "./nativeWorkspaceView";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  QUILL_SIDEBAR_ACTIONS,
  QUILL_SIDEBAR_TABS,
  buildQuillNavigateCommand,
  buildQuillSearchCommand,
  buildQuillSetOptionsCommand,
  buildQuillTabCommand,
  buildQuillThemePalette,
  normalizeQuillOutboundEvent,
  type QuillMenuAction,
  type QuillNativeCommand,
  type QuillOutboundEvent,
  type QuillSidebarTab,
} from "./quillContract";

const QuillNativeView = nativeComponent<
  { theme?: Record<string, unknown> | string; locale?: string },
  { event: Record<string, unknown> }
>("dev.venire/quill", {
  props: ["theme", "locale"],
  events: ["event"],
});

export interface QuillTelegramTabViewProps {
  readonly compact: boolean;
  readonly switcherOpen?: () => boolean;
  readonly isDark: () => boolean;
  readonly locale?: string;
  readonly amoledBlack?: boolean;
  readonly onToggleTheme: () => void;
  readonly onChatClosed?: (chatId:string) => void;
  readonly onOutboundEvent?: (event: QuillOutboundEvent) => void;
  /** Set true when hosted inside outer `VenireSidebar` (`PtiloStandaloneSiteShell` parity). */
  readonly hideSidebar?: boolean;
  /** Optional command stream dispatched by the outer `VenireSidebar`. */
  readonly pendingCommand?: () => { readonly seq: number; readonly command: QuillNativeCommand } | null;
}

const ACTION_GROUPS = ["个人与动态", "群组与频道", "工具与账号"] as const;

interface QuillRuntimeStatus {
  readonly available?: boolean;
  readonly nativeViewAvailable?: boolean;
  readonly running?: boolean;
  readonly quillPath?: string;
  readonly viewDylibPath?: string;
  readonly tdjsonPath?: string;
  readonly dataDir?: string;
  readonly tdlibVersion?: string;
  readonly credentialsConfigured?: boolean;
  readonly lastError?: string;
}

function readStatus(): QuillRuntimeStatus {
  try {
    return JSON.parse(QuillNative.statusJson()) as QuillRuntimeStatus;
  } catch {
    return {};
  }
}

export function QuillTelegramTabView(props: QuillTelegramTabViewProps) {
  // The host module is the source of truth. AppKit hosts report the registered
  // dylib, while the GPUI Fast host reports its same-process NativeComponent.
  const nativeAvailable = QuillNative.nativeViewAvailable();
  // Keep menu actions from resetting the last tab. Local sidebar clicks can
  // still select a tab when the view runs without an outer sidebar.
  const requestedTab = computed<QuillSidebarTab>((previous) => {
    const command = props.pendingCommand?.()?.command;
    const tab = command?.type === "tab" ? command.tab : undefined;
    return tab === "chats" || tab === "contacts" || tab === "calls"
      ? tab
      : previous ?? "chats";
  });
  const activeTab = linkedSignal<QuillSidebarTab>(requestedTab);
  const searchQuery = signal("");
  const nativeFailed = signal<string | null>(null);
  const status = signal<QuillRuntimeStatus>(readStatus());
  const actionNote = signal<string | null>(null);
  const nativeRef = signal<NativeComponentRef | null>(null);

  const expressiveTheme = useVenireExpressiveTheme();
  const c = () => expressiveTheme().colors;
  const dark = () => props.isDark();
  const material = SystemMaterial();
  const bg = () => material.content(dark() && props.amoledBlack ? "#000000" : c().surface);
  const cardBg = () => c().surfaceContainerLow;
  const panelBg = () => c().surfaceContainerLowest;
  const borderColor = () => c().outlineVariant;
  const surfaceHigh = () => c().surfaceContainerHigh;
  const textPrimary = () => c().onSurface;
  const textMuted = () => c().onSurfaceVariant;
  const accent = () => c().primary;
  const accentSoft = () => c().secondaryContainer;

  const quillTheme = (): Record<string, unknown> => {
    const colors = c();
    return buildQuillThemePalette(dark(), {
      accent: colors.primary,
      accentInk: colors.onPrimary,
      bg: dark() && props.amoledBlack ? "#000000" : colors.surface,
      surface: colors.surfaceContainerLow,
      sidebar: colors.surfaceContainerLowest,
      text: colors.onSurface,
      textMuted: colors.onSurfaceVariant,
      border: colors.outlineVariant,
      outlineVariant: colors.primary,
      selection: colors.secondaryContainer,
      selectionText: colors.onSecondaryContainer,
      error: colors.error,
    });
  };

  const sendCommand = (cmd: { readonly type: string; readonly [k: string]: unknown }) => {
    if (nativeAvailable) nativeRef()?.command(cmd.type, cmd);
  };

  // Tabs are commands, including re-selecting Chats after opening a panel.
  // A second reactive tab prop would also fetch Contacts and Calls twice.
  let lastCommandSeq = -1;
  if (props.pendingCommand) {
    effect(() => {
      const next = props.pendingCommand?.();
      if (!nativeRef() || !next || next.seq === lastCommandSeq) return;
      lastCommandSeq = next.seq;
      sendCommand(next.command);
    });
  }

  const handleSelectTab = (tab: QuillSidebarTab) => {
    activeTab.set(tab);
    sendCommand(buildQuillTabCommand(tab));
  };

  const handleNavigate = (action: QuillMenuAction, label: string) => {
    actionNote.set(`已派发 Quill 指令：${label}`);
    sendCommand(buildQuillNavigateCommand(action));
  };

  const handleSearchChange = (value: string) => {
    searchQuery.set(value);
    sendCommand(buildQuillSearchCommand(value));
  };

  const handleToggleNightMode = () => {
    props.onToggleTheme();
    sendCommand(
      buildQuillSetOptionsCommand({
        locale: props.locale,
        theme: quillTheme(),
      }),
    );
  };

  const handleLaunchExternal = () => {
    try {
      const res = JSON.parse(QuillNative.launch("{}")) as {
        ok?: boolean;
        pid?: number;
        alreadyRunning?: boolean;
        error?: string;
      };
      actionNote.set(
        res.ok
          ? res.alreadyRunning
            ? "Quill 已在运行中"
            : `已启动 Quill 进程 (PID ${res.pid ?? "?"})`
          : `启动失败：${res.error ?? "未知错误"}`,
      );
    } catch (err) {
      actionNote.set(`启动失败：${String(err)}`);
    }
    status.set(readStatus());
  };

  const handleStopExternal = () => {
    try {
      QuillNative.stop();
      actionNote.set("已停止外置 Quill 进程");
    } catch (err) {
      actionNote.set(`停止失败：${String(err)}`);
    }
    status.set(readStatus());
  };

  const renderSidebar = () => (
    <View
      class={props.compact ? "w-full px-[12px] py-[10px] gap-[10px]" : "w-[244px] h-full p-[12px] gap-[12px] shrink-0"}
      style={{
        backgroundColor: panelBg(),
        borderRightWidth: props.compact ? 0 : 1,
        borderBottomWidth: props.compact ? 1 : 0,
        borderColor: borderColor(),
      }}
    >
      {/* Search box mirroring Quill top menu filter */}
      <Input
        value={searchQuery()}
        accessibilityLabel="搜索聊天、联系人或菜单"
        placeholder="搜索聊天、联系人或菜单…"
        onChange={(e) => handleSearchChange(e.value)}
        class="w-full h-[32px] px-[10px] rounded-[9px] text-[12px]"
        style={{ backgroundColor: cardBg(), color: textPrimary() }}
      />

      {/* Primary tabs mirroring Quill SidebarTab (聊天 / 联系人 / 通话) */}
      <View class="flex-row gap-[6px]">
        {QUILL_SIDEBAR_TABS.map((tab) => {
          const selected = activeTab() === tab.id;
          return (
            <View
              role="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              onPress={() => handleSelectTab(tab.id)}
              class="flex-1 py-[7px] px-[6px] rounded-[9px] items-center justify-center"
              style={{
                backgroundColor: selected ? accentSoft() : surfaceHigh(),
                borderWidth: 1,
                borderColor: selected ? accent() : "transparent",
              }}
            >
              <Text
                class="text-[12px] leading-[15px] font-semibold"
                style={{ color: selected ? accent() : textPrimary() }}
              >
                {tab.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Menu grid items mirroring Quill main_menu_grid.rs */}
      <Scroll class="flex-1">
        <View class="gap-[12px]">
          {ACTION_GROUPS.map((group) => (
            <View class="gap-[4px]">
              <Text
                class="text-[10px] leading-[13px] font-bold px-[6px]"
                style={{ color: textMuted() }}
              >
                {group}
              </Text>
              {QUILL_SIDEBAR_ACTIONS.filter((a) => a.group === group).map((item) => (
                <View
                  role="button"
                  accessibilityLabel={item.label}
                  onPress={() => handleNavigate(item.id, item.label)}
                  class="flex-row items-center gap-[8px] px-[8px] py-[7px] rounded-[8px]"
                  style={{ backgroundColor: "transparent" }}
                >
                  <VenireGlyph name={item.glyph} size={15} color={() => textMuted()} />
                  <Text
                    class="text-[12px] leading-[16px]"
                    style={{ color: textPrimary() }}
                  >
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Scroll>

      {/* Night mode switch synced with Venire theme */}
      <View
        role="button"
        accessibilityLabel="夜间模式"
        onPress={handleToggleNightMode}
        class="flex-row items-center justify-between px-[10px] py-[8px] rounded-[10px]"
        style={{
          backgroundColor: cardBg(),
          borderWidth: 1,
          borderColor: borderColor(),
        }}
      >
        <Text class="text-[12px] leading-[16px] font-medium" style={{ color: textPrimary() }}>
          夜间模式
        </Text>
        <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: accent() }}>
          {dark() ? "已开启" : "已关闭"}
        </Text>
      </View>
    </View>
  );

  const renderContentArea = () => {
    if (nativeAvailable && !nativeFailed()) {
      return (
        <View class="flex-1 overflow-hidden" style={{ backgroundColor: bg() }}>
          <QuillNativeView
            ref={(node) => {
              nativeRef.set(node);
            }}
            testID="telegram-quill-native"
            theme={quillTheme()}
            locale={props.locale}
            onEvent={(raw) => {
              if (raw?.type === "ready") {
                nativeRef()?.command(
                  "setOptions",
                  buildQuillSetOptionsCommand({
                    locale: props.locale,
                    theme: quillTheme(),
                  }),
                );
                return;
              }
              if (raw?.type === "failed") {
                nativeFailed.set(String(raw.reason ?? "libvenire_quill_view.dylib 加载失败"));
                return;
              }
              if (raw?.type === "chat_closed" && typeof raw.chatId === "string") {
                props.onChatClosed?.(raw.chatId);
                return;
              }
              const parsed = normalizeQuillOutboundEvent(raw);
              if (parsed) {
                props.onOutboundEvent?.(parsed);
              }
            }}
            style={nativeWorkspaceViewStyle(props.switcherOpen?.() ?? false)}
          />
        </View>
      );
    }

    const st = status();
    return (
      <View class="flex-1 items-center justify-center p-[24px]" style={{ backgroundColor: bg() }}>
        <View
          class="w-full max-w-[560px] rounded-[16px] p-[20px] gap-[12px]"
          style={{
            backgroundColor: cardBg(),
            borderWidth: 1,
            borderColor: borderColor(),
          }}
        >
          <Text class="text-[16px] leading-[22px] font-bold" style={{ color: textPrimary() }}>
            Quill 内容区未挂载（macOS native dylib 尚未构建或当前为非 AppKit 宿主）
          </Text>
          <Text class="text-[12px] leading-[18px]" style={{ color: textMuted() }}>
            左侧 Venire Telegram 侧栏与指令契约已就绪；`native` 宿主通过 `libvenire_quill_view.dylib`（`dev.venire/quill`）直接内嵌到本区域，`gpui` 宿主将走零 dylib 同进程 `NativeComponent`。
          </Text>
          <View class="gap-[4px] pt-[4px]">
            <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
              TDLib {st.tdlibVersion ?? "1.8.73"}：{st.tdjsonPath || "未找到（需置于 ~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib）"}
            </Text>
            <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
              内嵌 dylib：{st.viewDylibPath || "未找到 libvenire_quill_view.dylib"}
            </Text>
            <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
              独立数据目录：{st.dataDir || "~/.freya/projects/quill"}
            </Text>
            <Text class="text-[11px] leading-[16px]" style={{ color: textMuted() }}>
              Quill 可执行文件：{st.quillPath || "未找到"}
            </Text>
          </View>
          {nativeFailed() ? (
            <Text class="text-[11px] leading-[16px]" style={{ color: c().error }}>
              {nativeFailed()}
            </Text>
          ) : null}
          {actionNote() ? (
            <Text class="text-[11px] leading-[16px]" style={{ color: accent() }}>
              {actionNote()}
            </Text>
          ) : null}
          <View class="flex-row gap-[8px] pt-[6px]">
            <View
              role="button"
              accessibilityLabel="临时以独立窗口启动 Quill"
              onPress={handleLaunchExternal}
              class="px-[14px] py-[8px] rounded-[10px]"
              style={{ backgroundColor: accentSoft(), borderWidth: 1, borderColor: accent() }}
            >
              <Text class="text-[12px] leading-[16px] font-semibold" style={{ color: accent() }}>
                临时外部启动 Quill
              </Text>
            </View>
            {st.running ? (
              <View
                role="button"
                accessibilityLabel="停止 Quill"
                onPress={handleStopExternal}
                class="px-[14px] py-[8px] rounded-[10px]"
                style={{ backgroundColor: surfaceHigh(), borderWidth: 1, borderColor: borderColor() }}
              >
                <Text class="text-[12px] leading-[16px]" style={{ color: textPrimary() }}>
                  停止
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View
      testID="telegram-workspace-host"
      class={props.compact ? "flex-1 flex-col overflow-hidden" : "flex-1 flex-row overflow-hidden"}
      style={{ backgroundColor: bg() }}
    >
      {props.hideSidebar ? null : renderSidebar()}
      {renderContentArea()}
    </View>
  );
}

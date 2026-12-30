import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";

export interface PtiloExpressiveSlimRailProps {
  destinations: readonly VenireSidebarDestinationSpec[];
  workspaceIcon: () => string;
  selectedId: () => string;
  onSelect: (id: string) => void;
  isDark?: () => boolean;
  onToggleTheme: () => void;
  onOpenWorkspaceSwitcher: () => void;
}

/**
 * Slim Expressive desktop rail driven dynamically by `~/.freya/`
 * navigation destinations (`sharedStore.resolveDesktopDestinations()`)
 * and `useVenireExpressiveTheme()` semantic colors.
 */
export function PtiloExpressiveSlimRail(props: PtiloExpressiveSlimRailProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const dark = () => props.isDark?.() ?? theme().isDark;
  const railBg = () => c().surfaceContainerLow;
  const railBorder = () => (dark() ? c().outline : c().outlineVariant);
  const pillBg = () => (dark() ? c().surfaceContainerHigh : c().surfaceContainer);
  const pillBorder = () => c().outlineVariant;
  const activeBg = () => c().primaryContainer;
  const accent = () => c().primary;
  const textStrong = () => c().onSurface;
  const iconIdle = () => c().onSurfaceVariant;
  const iconActive = () => c().onPrimaryContainer;
  const homeId = () => props.destinations[0]?.id ?? "recommend";
  const homeLabel = () => props.destinations[0]?.label ?? "首页";

  return (
    <View
      class="w-[60px] h-full flex-col items-center justify-between py-[12px] shrink-0"
      style={{
        backgroundColor: railBg(),
        borderRightWidth: 1,
        borderRightColor: railBorder(),
      }}
    >
      <View class="flex-col items-center gap-[8px]">
        <View
          role="button"
          accessibilityLabel="切换工作区"
          accessibilityState={{ selected: false }}
          onPress={props.onOpenWorkspaceSwitcher}
          class="w-[38px] h-[38px] rounded-[12px] items-center justify-center mb-[6px]"
          style={{
            backgroundColor: pillBg(),
            borderWidth: 1,
            borderColor: pillBorder(),
          }}
        >
          <Text
            class="text-[16px] leading-[20px] font-extrabold"
            style={{ color: textStrong() }}
          >
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>

        {props.destinations.map((item) => {
          const active = props.selectedId() === item.id;
          return (
            <View
              role="button"
              accessibilityLabel={active ? `${item.label}（当前选中）` : item.label}
              accessibilityState={{ selected: active }}
              onPress={() => props.onSelect(item.id)}
              class="w-[46px] h-[38px] rounded-[12px] flex-row items-center justify-center relative"
              style={{ backgroundColor: active ? activeBg() : "transparent" }}
            >
              {active ? (
                <View
                  class="absolute left-[2px] w-[3px] h-[16px] rounded-full"
                  style={{ backgroundColor: accent() }}
                />
              ) : null}
              <VenireGlyph
                name={item.glyph}
                size={18}
                color={() => (active ? iconActive() : iconIdle())}
              />
            </View>
          );
        })}
      </View>

      <View class="flex-col items-center gap-[10px]">
        <View
          role="button"
          accessibilityLabel={dark() ? "切换为浅色主题" : "切换为深色主题"}
          accessibilityState={{ selected: dark() }}
          onPress={props.onToggleTheme}
          class="w-[36px] h-[36px] rounded-full items-center justify-center"
          style={{
            backgroundColor: activeBg(),
            borderWidth: 1,
            borderColor: accent(),
          }}
        >
          <Text
            class="text-[11px] leading-[14px] font-extrabold"
            style={{ color: iconActive() }}
          >
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>
        <View
          role="button"
          accessibilityLabel={dark() ? "外观设置（当前深色模式）" : "外观设置（当前浅色模式）"}
          accessibilityState={{ selected: false }}
          onPress={props.onToggleTheme}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
          style={{ backgroundColor: "transparent" }}
        >
          <VenireGlyph name="sliders" size={16} color={iconIdle} />
        </View>
        <View
          role="button"
          accessibilityLabel={
            props.selectedId() === homeId()
              ? `当前位于${homeLabel()}`
              : `返回${homeLabel()}`
          }
          accessibilityState={{ selected: props.selectedId() === homeId() }}
          onPress={() => props.onSelect(homeId())}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
          style={{
            backgroundColor:
              props.selectedId() === homeId() ? pillBg() : "transparent",
          }}
        >
          <VenireGlyph
            name="sidebar"
            size={16}
            color={() => (props.selectedId() === homeId() ? accent() : iconIdle())}
          />
        </View>
      </View>
    </View>
  );
}

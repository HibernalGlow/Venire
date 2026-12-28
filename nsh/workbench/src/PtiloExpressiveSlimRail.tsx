import { Text, View } from "nsh";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { VenireSidebarDestinationSpec } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";

export interface PtiloExpressiveSlimRailProps {
  destinations: readonly VenireSidebarDestinationSpec[];
  workspaceIcon: () => string;
  selectedId: () => string;
  onSelect: (id: string) => void;
  isDark: () => boolean;
  onToggleTheme: () => void;
  onOpenWorkspaceSwitcher: () => void;
}

/**
 * Slim Expressive olive-green desktop rail driven dynamically by `~/.freya/`
 * navigation destinations (`sharedStore.resolveDesktopDestinations()`).
 */
export function PtiloExpressiveSlimRail(props: PtiloExpressiveSlimRailProps) {
  const dark = () => props.isDark();
  const railBg = () => (dark() ? "#10130E" : "#EEF2E9");
  const railBorder = () => (dark() ? "#1F251C" : "#D6DFCF");
  const pillBg = () => (dark() ? "#1F261B" : "#DFE8D7");
  const activeBg = () => (dark() ? "#2E3D21" : "#CBE3B2");
  const accent = () => (dark() ? "#A7D37C" : "#2E5B12");
  const iconIdle = () => (dark() ? "#9DA696" : "#4E5947");
  const iconActive = () => (dark() ? "#E8F5DA" : "#1B3B08");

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
          onPress={props.onOpenWorkspaceSwitcher}
          class="w-[38px] h-[38px] rounded-[12px] items-center justify-center mb-[6px]"
          style={{ backgroundColor: pillBg() }}
        >
          <Text class="text-[16px] leading-[20px] font-extrabold" style={{ color: accent() }}>
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>

        {props.destinations.map((item) => {
          const active = props.selectedId() === item.id;
          return (
            <View
              role="button"
              accessibilityLabel={item.label}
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
          accessibilityLabel="切换明暗主题"
          onPress={props.onToggleTheme}
          class="w-[36px] h-[36px] rounded-full items-center justify-center"
          style={{ backgroundColor: activeBg(), borderWidth: 1, borderColor: accent() }}
        >
          <Text class="text-[11px] leading-[14px] font-extrabold" style={{ color: accent() }}>
            {props.workspaceIcon().slice(0, 2)}
          </Text>
        </View>
        <View
          role="button"
          accessibilityLabel="外观设置"
          onPress={props.onToggleTheme}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
        >
          <VenireGlyph name="sliders" size={16} color={iconIdle} />
        </View>
        <View
          role="button"
          accessibilityLabel="返回首页"
          onPress={() => props.onSelect(props.destinations[0]?.id ?? "recommend")}
          class="w-[36px] h-[34px] rounded-[10px] items-center justify-center"
        >
          <VenireGlyph name="sidebar" size={16} color={iconIdle} />
        </View>
      </View>
    </View>
  );
}

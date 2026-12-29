import { Text, View } from "nsh";
import { VenireMotionScope } from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlobalCarousel } from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import { VenireBubbleInlineEntry } from "../../../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";
import { VenireEnergyFloatingDock } from "../../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";

export default function Nsh68MotionMobileStage() {
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage" appearanceOverride="dark"
    >
      <VenireMotionScope tier="rich">
        <View class="w-full h-full flex-1 relative p-[12px] gap-[10px]" style={{ backgroundColor: "#11140E" }}>
          <Text class="text-[14px] font-bold" style={{ color: "#E2E3D8" }}>
            Ptilo 移动端 · M3 Motion
          </Text>
          <VenireGlobalCarousel
            items={[
              { id: "m1", title: "轮播主舞台", subtitle: "slowSpatial · 300ms", badge: "M3E" },
              { id: "m2", title: "下一张作品", subtitle: "zero-overshoot" },
            ]}
            aspectHeight={190}
            showArrows={false}
          />
          <VenireBubbleInlineEntry
            item={{
              workspaceId: "ws-mobile",
              kind: "artist",
              displayTitle: "底部工作区气泡",
              itemCount: 12,
            }}
            selected={() => true}
            sidebarExpanded={() => true}
            isDark={() => true}
            themeMode={() => "calm_m3e"}
            onSelect={() => {}}
            onDismiss={() => {}}
          />
          <VenireEnergyFloatingDock
            destinations={[
              { id: "hub", label: "发现", glyph: "hub", family: "green" },
              { id: "list", label: "排行", glyph: "list", family: "yellow" },
              { id: "search", label: "搜索", glyph: "search", family: "blue" },
              { id: "user", label: "我的", glyph: "user", family: "violet" },
            ]}
            activeId={() => "hub"}
            onSelect={() => {}}
            isDark={() => true}
            workspaceShort={() => "PT"}
            onPressWorkspace={() => {}}
          />
        </View>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

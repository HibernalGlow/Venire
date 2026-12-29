import { Text, View } from "nsh";
import {
  VenireMotionScope,
  type VenireMotionTier,
} from "../../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloDetailSidebarModes } from "../../../packages/venire-ui/src/components/detail/PtiloDetailSidebarModes";
import { VenireGlobalCarousel } from "../../../packages/venire-ui/src/components/carousel/VenireGlobalCarousel";
import { Tree_PtiloExpressiveDialogShell_build } from "../../../packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell";
import { VenireBubbleInlineEntry } from "../../../packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry";

export function Nsh68MotionDesktopStage(props: {
  readonly motionTier?: VenireMotionTier;
  readonly reducedMotion?: boolean;
} = {}) {
  const tier = props.motionTier ?? "rich";
  const reduced = Boolean(props.reducedMotion);

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage" appearanceOverride="dark"
    >
      <VenireMotionScope tier={reduced ? "off" : tier}>
        <View class="w-full h-full flex-1" style={{ backgroundColor: "#11140E" }}>
          <PtiloDetailSidebarModes
            mode="dockedRight"
            expanded={true}
            availableWidth={960}
            availableHeight={605}
            sidebarWidth={320}
            motionTier={tier}
            reducedMotion={reduced}
            onChangeMode={() => {}}
            onChangeExpanded={() => {}}
            background={
              <View class="flex-1 p-[16px] gap-[12px]">
                <VenireGlobalCarousel
                  items={[
                    { id: "c1", title: "Expressive Motion · mediaStage (slowSpatial)", subtitle: "Critically-damped zero-overshoot", badge: "M3E" },
                    { id: "c2", title: "Detail Sidebar 4 Modes", subtitle: "dockedLeft / dockedRight / floatingCenter / fullFloating", badge: "4-Mode" },
                  ]}
                  aspectHeight={260}
                  motionTier={() => tier}
                  reducedMotion={() => reduced}
                />
                <Tree_PtiloExpressiveDialogShell_build
                  title="全局动效参数校验"
                  subtitle="overlayDialog · fastSpatial (k=620, c=49.85)"
                  motionTier={tier}
                  reducedMotion={reduced}
                  onClose={() => {}}
                >
                  <Text class="text-[12px]" style={{ color: "#C5C8BA" }}>
                    {reduced ? "reducedMotion=true · 瞬时落位零变换" : "tier=rich · 临界阻尼零过冲"}
                  </Text>
                </Tree_PtiloExpressiveDialogShell_build>
              </View>
            }
            sidebar={
              <View class="flex-1 p-[12px] gap-[10px]">
                <Text class="text-[14px] font-bold" style={{ color: "#E2E3D8" }}>
                  详情侧栏 · dockedRight
                </Text>
                <VenireBubbleInlineEntry
                  item={{
                    workspaceId: "ws-ptilo",
                    kind: "artist",
                    displayTitle: "Ptilo 发现流",
                    itemCount: 24,
                  }}
                  selected={() => true}
                  selectionProgress={() => 0.5}
                  sidebarExpanded={() => true}
                  isDark={() => true}
                  themeMode={() => "calm_m3e"}
                  motionTier={() => tier}
                  reducedMotion={() => reduced}
                  onSelect={() => {}}
                  onDismiss={() => {}}
                />
              </View>
            }
          />
        </View>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

export default Nsh68MotionDesktopStage;

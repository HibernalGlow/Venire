import { View } from "nsh";
import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { VenireWindowChromeMetrics } from "../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";

// In fused mode the traffic-light band occupies the top of the workspace.
// Paint disjoint rectangles behind the existing layout, without moving controls.
export function DesktopMaterialGround(props: { color: () => string; windowColor: () => string }) {
  const material = SystemMaterial();
  const height = VenireWindowChromeMetrics.titleBarHeight;
  return <>
    <View testID="desktop-fused-titlebar-tint" class="absolute top-0 left-0 right-0"
      style={{ pointerEvents: "none", height, backgroundColor: material.paint("window", props.windowColor()) }} />
    <View class="absolute left-0 right-0 bottom-0"
      style={{ pointerEvents: "none", top: height, backgroundColor: material.paint("content", props.color()) }} />
  </>;
}

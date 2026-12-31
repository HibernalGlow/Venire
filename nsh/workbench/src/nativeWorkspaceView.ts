import type { ViewStyle } from "nsh";

// GPUI inserts a blocking hitbox for every visible native component, even
// beneath an NSH overlay. Zero opacity skips native prepaint without losing
// the mounted chat/browser or its layout. Also exclude it from NSH hit tests.
export function nativeWorkspaceViewStyle(covered: boolean): ViewStyle {
  return {
    flex: 1,
    width: "100%",
    height: "100%",
    opacity: covered ? 0 : 1,
    pointerEvents: covered ? "none" : "auto",
  };
}

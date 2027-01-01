import { Scroll, Text, View, signal } from "nsh";
import { DetailPositionMenu } from "../../../packages/venire-ui/src/components/detail/DetailPositionMenu";
import {
  readPlacement,
  type DetailPosition,
} from "../../../packages/venire-ui/src/components/detail/detail_zone";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";

const ALL_POSITIONS: DetailPosition[] = [
  "dockedLeft",
  "dockedRight",
  "floatingLeft",
  "floatingRight",
  "floatingCenter",
  "domeSheet",
  "fullFloating",
];

export function Nsh121DetailCruxParity() {
  const position = signal<DetailPosition>("dockedRight");
  const isDark = signal(true);
  const placement = () => {
    const p = position();
    return readPlacement({
      presentationStyle:
        p === "floatingCenter"
          ? "floatingCenter"
          : p === "domeSheet"
            ? "domeSheet"
            : "sidePanel",
      sidebarSide: p === "dockedLeft" || p === "floatingLeft" ? "left" : "right",
      sidebarPinned: p === "dockedLeft" || p === "dockedRight",
      freeFloating: p === "fullFloating",
      sidebarWidth: 420,
    });
  };

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View
        testID="nsh121-root"
        class="flex-1 p-[16px]"
        style={{ backgroundColor: isDark() ? "#111410" : "#F7FBF1" }}
      >
        <Scroll class="flex-1">
          <View class="gap-[12px]">
            <View class="flex-row items-center justify-between">
              <Text
                style={{
                  color: isDark() ? "#E2E4DC" : "#191D16",
                  fontSize: 16,
                  fontWeight: "600",
                }}
              >
                {`NSH-121 Detail Crux (${position()})`}
              </Text>
            </View>
            <DetailPositionMenu
              position={position}
              select={(next) => {
                position(next);
              }}
            />
            <View
              testID="nsh121-placement-summary"
              class="p-[12px] rounded-[12px] gap-[4px]"
              style={{ backgroundColor: isDark() ? "#1D211B" : "#ECEFE6" }}
            >
              <Text style={{ color: isDark() ? "#C4C8BC" : "#43483E", fontSize: 12 }}>
                {`style=${placement().presentationStyle} side=${placement().sidebarSide} pinned=${String(placement().sidebarPinned)} freeFloating=${String(placement().freeFloating)}`}
              </Text>
              <Text style={{ color: isDark() ? "#9DA296" : "#74796D", fontSize: 11 }}>
                {`modes=${ALL_POSITIONS.length} scope=recommend width=${placement().sidebarWidth}`}
              </Text>
            </View>
          </View>
        </Scroll>
      </View>
    </VenireExpressiveThemeProvider>
  );
}

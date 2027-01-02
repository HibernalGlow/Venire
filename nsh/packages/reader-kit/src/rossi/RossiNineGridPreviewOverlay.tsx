import { Text, View } from "nsh";
import {
  DEFAULT_NINE_GRID_LABELS,
  NINE_GRID_AREAS,
  actionDisplayLabel,
  getNineGridActionMap,
  type OperationBindingEntry,
} from "./rossi_operation_binding";

export interface RossiNineGridPreviewOverlayProps {
  readonly open: boolean;
  readonly bindings: readonly OperationBindingEntry[];
  readonly device: "mouse" | "touch";
  readonly onTapCell: (normX: number, normY: number) => void;
}

export function RossiNineGridPreviewOverlay(props: RossiNineGridPreviewOverlayProps) {
  if (!props.open) return null;
  const actionMap = getNineGridActionMap(props.bindings, props.device);
  return (
    <View
      testID="rossi-nine-grid-overlay"
      class="absolute inset-0 flex-col"
      style={{ zIndex: 50, pointerEvents: "auto" }}
    >
      {[0, 1, 2].map(row => (
        <View class="flex-1 flex-row">
          {[0, 1, 2].map(col => {
            const area = NINE_GRID_AREAS[row * 3 + col];
            const act = actionMap[area];
            return (
              <View
                role="button"
                accessibilityLabel={`${DEFAULT_NINE_GRID_LABELS[area]}：${actionDisplayLabel(act)}`}
                testID={`rossi-nine-grid-${area}`}
                onPress={() => props.onTapCell((col + 0.5) / 3, (row + 0.5) / 3)}
                class="flex-1 items-center justify-center"
                style={{
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.28)",
                  backgroundColor: area === "middle-center" ? "rgba(49,134,255,0.18)" : "rgba(0,0,0,0.16)",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>
                  {DEFAULT_NINE_GRID_LABELS[area]}
                </Text>
                <Text style={{ fontSize: 10, color: "rgba(255,255,255,0.86)" }}>
                  {actionDisplayLabel(act)}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

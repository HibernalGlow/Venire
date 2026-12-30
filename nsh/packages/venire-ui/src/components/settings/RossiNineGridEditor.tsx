/**
 * Interactive 3×3 nine-grid tap-zone editor (`NSH-94`).
 * Reuses `nsh-m3@0.3.3` + `useVenireExpressiveTheme()`, zero hardcoded hex palette.
 */

import { signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import {
  ACTION_LABEL_FALLBACK,
  DEFAULT_NINE_GRID_LABELS,
  NINE_GRID_AREAS,
  actionDisplayLabel,
  getNineGridActionMap,
  setNineGridCellAction,
  type ActionCatalogEntry,
  type BindingPresetId,
  type NineGridArea,
  type OperationBindingEntry,
} from "../../../../reader-kit/src/rossi/rossi_operation_binding";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface RossiNineGridEditorProps {
  readonly bindings: readonly OperationBindingEntry[];
  readonly catalog?: readonly ActionCatalogEntry[];
  readonly device?: "mouse" | "touch";
  readonly onChangeBindings: (next: readonly OperationBindingEntry[]) => void;
  readonly onApplyPreset: (presetId: BindingPresetId) => void;
}

const NINE_GRID_ROWS: readonly (readonly NineGridArea[])[] = [
  ["top-left", "top-center", "top-right"],
  ["middle-left", "middle-center", "middle-right"],
  ["bottom-left", "bottom-center", "bottom-right"],
];

const QUICK_ACTIONS = [
  "reader.page-left",
  "reader.page-right",
  "reader.next-page",
  "reader.previous-page",
  "reader.toggle-controls",
  "reader.zoom-in",
  "reader.zoom-out",
  "reader.reset-view",
  "reader.open-radial-menu",
  "reader.toggle-bookmark",
  "reader.open-detail",
  "reader.next-chapter",
  "reader.previous-chapter",
] as const;

export function RossiNineGridEditor(props: RossiNineGridEditorProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const device = () => props.device ?? "mouse";
  const selectedArea = signal<NineGridArea | null>(null);
  const actionMap = () => getNineGridActionMap(props.bindings, device());

  const handleAssign = (actionId: string | null) => {
    const area = selectedArea();
    if (!area) return;
    props.onChangeBindings(setNineGridCellAction(props.bindings, area, actionId, device()));
    selectedArea.set(null);
  };

  const cellOptions = () => {
    const known = new Set<string>(QUICK_ACTIONS);
    for (const entry of props.catalog ?? []) {
      if (entry.implemented !== false && entry.id.startsWith("reader.")) {
        known.add(entry.id);
      }
    }
    return [...known];
  };

  return (
    <View
      testID="rossi-nine-grid-editor"
      class="flex-col"
      style={{
        rowGap: 12,
        padding: 16,
        borderRadius: 20,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
        <View class="flex-col" style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
            九宫格点击区（{device() === "touch" ? "触屏" : "鼠标"}）
          </Text>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            点击任意格子即可重新绑定动作；空间翻页动作会自动随左开/右开阅读方向翻转。
          </Text>
        </View>
        <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          <Button
            testID="nine-grid-preset-neo"
            variant="tonal"
            size="small"
            label="Neo 默认"
            onPress={() => props.onApplyPreset("neo_default")}
          />
          <Button
            testID="nine-grid-preset-right"
            variant="outlined"
            size="small"
            label="右手模式"
            onPress={() => props.onApplyPreset("right_hand")}
          />
          <Button
            testID="nine-grid-preset-left"
            variant="outlined"
            size="small"
            label="左手模式"
            onPress={() => props.onApplyPreset("left_hand")}
          />
        </View>
      </View>

      <View class="flex-col" style={{ rowGap: 8 }}>
        {NINE_GRID_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} class="flex-row" style={{ columnGap: 8 }}>
            {row.map((area) => {
              const active = selectedArea() === area;
              const actionId = actionMap()[area];
              const isCenter = area === "middle-center";
              return (
                <View
                  key={area}
                  testID={`nine-grid-cell-${area}`}
                  role="button"
                  accessibilityLabel={`${DEFAULT_NINE_GRID_LABELS[area]}：${actionDisplayLabel(actionId, props.catalog)}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => selectedArea.set(active ? null : area)}
                  class="flex-1 flex-col items-center justify-center rounded-[14px] px-[10px] py-[14px]"
                  style={{
                    minHeight: 74,
                    rowGap: 4,
                    backgroundColor: active
                      ? c().primaryContainer
                      : isCenter
                        ? c().secondaryContainer
                        : c().surfaceContainerHigh,
                    borderWidth: active ? 2 : 1,
                    borderColor: active ? c().primary : c().outlineVariant,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: active ? c().onPrimaryContainer : c().onSurfaceVariant,
                    }}
                  >
                    {DEFAULT_NINE_GRID_LABELS[area]}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      textAlign: "center",
                      color: active
                        ? c().onPrimaryContainer
                        : isCenter
                          ? c().onSecondaryContainer
                          : c().onSurface,
                    }}
                  >
                    {actionId ? actionDisplayLabel(actionId, props.catalog) : "未绑定"}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {selectedArea() ? (
        <View
          testID="rossi-nine-grid-action-picker"
          class="flex-col"
          style={{
            rowGap: 8,
            padding: 12,
            borderRadius: 14,
            backgroundColor: c().surfaceContainer,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
              选择「{DEFAULT_NINE_GRID_LABELS[selectedArea()!]}」动作
            </Text>
            <Button
              testID="nine-grid-clear-cell"
              variant="text"
              size="small"
              label="清空该格"
              onPress={() => handleAssign(null)}
            />
          </View>
          <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
            {cellOptions().map((actId) => (
              <Chip
                key={actId}
                testID={`nine-grid-assign-${actId}`}
                label={ACTION_LABEL_FALLBACK[actId] ?? actionDisplayLabel(actId, props.catalog)}
                selected={actionMap()[selectedArea()!] === actId}
                onPress={() => handleAssign(actId)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
        共 {NINE_GRID_AREAS.length} 个独立区域，已绑定{" "}
        {NINE_GRID_AREAS.filter((a) => Boolean(actionMap()[a])).length} 格。
      </Text>
    </View>
  );
}

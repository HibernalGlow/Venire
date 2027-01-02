/**
 * Radial menu overlay driven by `OperationBinding.radialLayout` geometry (`NSH-94`).
 * Renders concentric rings of selectable actions sharing the exact polar math
 * with Rust's `wulfperl::operation_binding::radial::slot_at`.
 */

import { signal, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import {
  actionDisplayLabel,
  type ActionCatalogEntry,
  type RadialHitResult,
  type RadialSlotLayout,
} from "./rossi_operation_binding";

export interface RossiRadialMenuOverlayProps {
  readonly open: boolean;
  readonly slots: readonly RadialSlotLayout[];
  readonly catalog?: readonly ActionCatalogEntry[];
  readonly centerX?: number;
  readonly centerY?: number;
  readonly isDark?: boolean;
  readonly onHitTest?: (dx: number, dy: number) => RadialHitResult | null;
  readonly onSelectSlot: (slot: RadialSlotLayout) => void;
  readonly onClose: () => void;
}

export function RossiRadialMenuOverlay(props: RossiRadialMenuOverlayProps) {
  const stageSize = 360;
  const center = stageSize / 2;
  const activeHit = signal<RadialHitResult | null>(null);

  const handleStagePointer = (x: number, y: number) => {
    if (!props.onHitTest) return;
    activeHit.set(props.onHitTest(x - center, y - center));
  };

  return (
    <>
      {props.open ? (
        <View
          testID="rossi-radial-menu-overlay"
          accessibilityLabel="径向轮盘菜单"
          role="dialog"
          class="absolute inset-0 items-center justify-center"
          style={{
            backgroundColor: (props.isDark ?? true) ? "rgba(0,0,0,0.52)" : "rgba(0,0,0,0.30)",
            zIndex: 80,
          }}
          onPress={() => {
            activeHit.set(null);
            props.onClose();
          }}
        >
          <View
            testID="rossi-radial-stage"
            class="relative items-center justify-center"
            style={{
              width: stageSize,
              height: stageSize,
              borderRadius: stageSize / 2,
              backgroundColor: (props.isDark ?? true) ? "rgba(0,0,0,0.38)" : "rgba(255,255,255,0.42)",
              borderWidth: 1,
              borderColor: (props.isDark ?? true) ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.12)",
            }}
            onMouseMove={(e) => handleStagePointer(e.position.x, e.position.y)}
            onMouseLeave={() => activeHit.set(null)}
          >
            {props.slots
              .filter((s) => s.selectable)
              .map((slot) => {
                const rad = (slot.midDeg * Math.PI) / 180;
                const r = Math.min(148, (slot.innerRadius + slot.outerRadius) * 0.5);
                const x = center + Math.cos(rad) * r - 44;
                const y = center + Math.sin(rad) * r - 18;
                const label =
                  slot.label || actionDisplayLabel(slot.legacyAction, props.catalog);
                const isActive =
                  activeHit()?.level === slot.level && activeHit()?.index === slot.index;
                return (
                  <View
                    testID={`rossi-radial-slot-${slot.level}-${slot.index}`}
                    role="button"
                    accessibilityLabel={`轮盘动作：${label}`}
                    onPress={() => {
                      activeHit.set(null);
                      props.onSelectSlot(slot);
                    }}
                    class="absolute"
                    style={{
                      left: Math.round(x),
                      top: Math.round(y),
                      width: 88,
                      minHeight: 34,
                    }}
                  >
                    <Card
                      variant={isActive ? "outlined" : "filled"}
                      containerColor={isActive ? "primaryContainer" : "surfaceContainerHigh"}
                      radius={12}
                    >
                      <View class="items-center justify-center px-[8px] py-[6px]">
                        <Text
                          style={{ fontSize: 11, fontWeight: "600", textAlign: "center" }}
                        >
                          {label}
                        </Text>
                      </View>
                    </Card>
                  </View>
                );
              })}

            <View class="items-center justify-center">
              <Button
                testID="rossi-radial-close-btn"
                variant="tonal"
                size="small"
                label="关闭"
                accessibilityLabel="关闭轮盘菜单"
                onPress={() => {
                  activeHit.set(null);
                  props.onClose();
                }}
              />
            </View>
          </View>
        </View>
      ) : null}
    </>
  );
}

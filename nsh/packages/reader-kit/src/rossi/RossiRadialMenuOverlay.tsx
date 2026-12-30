/**
 * Radial menu overlay driven by `OperationBinding.radialLayout` geometry (`NSH-94`).
 * Renders concentric rings of selectable actions sharing the exact polar math
 * with Rust's `wulfperl::operation_binding::radial::slot_at`.
 */

import { Text, View } from "nsh";
import { Button } from "nsh-m3";
import {
  actionDisplayLabel,
  type ActionCatalogEntry,
  type RadialSlotLayout,
} from "./rossi_operation_binding";

export interface RossiRadialMenuOverlayProps {
  readonly open: boolean;
  readonly slots: readonly RadialSlotLayout[];
  readonly catalog?: readonly ActionCatalogEntry[];
  readonly centerX?: number;
  readonly centerY?: number;
  readonly isDark?: boolean;
  readonly onSelectSlot: (slot: RadialSlotLayout) => void;
  readonly onClose: () => void;
}

export function RossiRadialMenuOverlay(props: RossiRadialMenuOverlayProps) {
  if (!props.open) return null;
  const dark = props.isDark ?? true;
  const bgScrim = dark ? "rgba(0,0,0,0.52)" : "rgba(0,0,0,0.32)";
  const ringBg = dark ? "rgba(28,30,36,0.94)" : "rgba(248,249,252,0.96)";
  const borderCol = dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.12)";
  const textCol = dark ? "#F2F4F8" : "#1A1C22";
  const selectable = props.slots.filter((s) => s.selectable);

  const stageSize = 360;
  const center = stageSize / 2;

  return (
    <View
      testID="rossi-radial-menu-overlay"
      accessibilityLabel="径向轮盘菜单"
      role="dialog"
      class="absolute inset-0 items-center justify-center"
      style={{ backgroundColor: bgScrim, zIndex: 80 }}
      onPress={props.onClose}
    >
      <View
        class="relative items-center justify-center"
        style={{
          width: stageSize,
          height: stageSize,
          borderRadius: stageSize / 2,
          backgroundColor: dark ? "rgba(18,20,24,0.45)" : "rgba(255,255,255,0.45)",
          borderWidth: 1,
          borderColor: borderCol,
        }}
      >
        {selectable.map((slot) => {
          const rad = (slot.midDeg * Math.PI) / 180;
          const r = Math.min(148, (slot.innerRadius + slot.outerRadius) * 0.5);
          const x = center + Math.cos(rad) * r - 42;
          const y = center + Math.sin(rad) * r - 18;
          const label =
            slot.label || actionDisplayLabel(slot.legacyAction, props.catalog);
          return (
            <View
              key={`${slot.menuId}-${slot.level}-${slot.index}`}
              testID={`rossi-radial-slot-${slot.level}-${slot.index}`}
              role="button"
              accessibilityLabel={`轮盘动作：${label}`}
              onPress={() => props.onSelectSlot(slot)}
              class="absolute items-center justify-center px-[8px] py-[6px] rounded-[12px]"
              style={{
                left: Math.round(x),
                top: Math.round(y),
                width: 84,
                minHeight: 34,
                backgroundColor: ringBg,
                borderWidth: 1,
                borderColor: borderCol,
              }}
            >
              <Text
                numberOfLines={1}
                style={{ fontSize: 11, fontWeight: "600", color: textCol, textAlign: "center" }}
              >
                {label}
              </Text>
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
            onPress={props.onClose}
          />
        </View>
      </View>
    </View>
  );
}

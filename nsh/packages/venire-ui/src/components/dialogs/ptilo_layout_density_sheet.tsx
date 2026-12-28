// vendor/ptilo/flutter/lib/features/dialogs/ptilo_layout_density_sheet.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloLayoutDensityPreset = "compact" | "standard" | "spacious";

export interface PtiloLayoutDensitySheetProps {
  visible?: boolean;
  initialPreset?: PtiloLayoutDensityPreset;
  onApply?: (preset: PtiloLayoutDensityPreset) => void;
  onClose?: () => void;
}

export function Tree_showPtiloLayoutDensitySheet(props: PtiloLayoutDensitySheetProps = {}) {
  const theme = useVenireExpressiveTheme();
  const preset = signal<PtiloLayoutDensityPreset>(props.initialPreset ?? "standard");

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-layout-density-sheet" class="w-full p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh">
        <View class="p-[18px] gap-[12px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            布局密度
          </Text>
          <View class="flex-row flex-wrap gap-[8px]">
            <Chip variant="filter" selected={preset() === "compact"} label="紧凑" onPress={() => preset.set("compact")} />
            <Chip variant="filter" selected={preset() === "standard"} label="标准" onPress={() => preset.set("standard")} />
            <Chip variant="filter" selected={preset() === "spacious"} label="舒适" onPress={() => preset.set("spacious")} />
          </View>
          <View class="flex-row items-center justify-end gap-[8px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              testID="layout-density-apply-btn"
              variant="filled"
              size="small"
              label="应用"
              onPress={() => props.onApply?.(preset())}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

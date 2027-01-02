import { Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { OperationBinding } from "venire-reader";
import {
  checkBindingConflicts,
  loadActionCatalog,
  loadDefaultBundle,
  loadPresetBindings,
  loadRadialSlots,
  migrateBindingBundle,
  type BindingConflict,
  type BindingPresetId,
  type OperationBindingEntry,
} from "../../../packages/reader-kit/src/rossi/rossi_operation_binding";
import { RossiRadialMenuOverlay } from "../../../packages/reader-kit/src/rossi/RossiRadialMenuOverlay";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiOperationBindingEditor } from "../../../packages/venire-ui/src/components/settings/RossiOperationBindingEditor";

export function Nsh94StageInner(props: { readonly mobile?: boolean }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const initial = loadDefaultBundle(OperationBinding);
  const catalog = loadActionCatalog(OperationBinding);
  const radialSlots = loadRadialSlots(OperationBinding);
  const bindings = signal<readonly OperationBindingEntry[]>(initial?.bindings ?? []);
  const conflicts = signal<readonly BindingConflict[]>([]);
  const radialOpen = signal(false);
  const lastRadialAction = signal<string | null>(null);

  const updateBindings = (next: readonly OperationBindingEntry[]) => {
    bindings.set(next);
    conflicts.set(checkBindingConflicts(OperationBinding, next).conflicts);
  };

  const applyPreset = (presetId: BindingPresetId) => {
    updateBindings(loadPresetBindings(OperationBinding, presetId));
  };

  const injectConflict = () => {
    const dup: OperationBindingEntry = {
      id: "conflict-test-dup",
      action: "reader.previous-page",
      context: "reader",
      enabled: true,
      input: { device: "keyboard", code: "Space" },
    };
    updateBindings([...bindings(), dup]);
  };

  return (
    <View
      testID="nsh94-stage-root"
      class="flex-1 flex-col"
      style={{
        width: props.mobile ? 585 : 1920,
        height: 1209,
        backgroundColor: c().surface,
        position: "relative",
      }}
    >
      <View
        class="flex-row items-center flex-wrap"
        style={{
          paddingHorizontal: props.mobile ? 16 : 28,
          paddingVertical: 14,
          columnGap: 16,
          rowGap: 8,
          borderBottomWidth: 1,
          borderColor: c().outlineVariant,
          backgroundColor: c().surfaceContainerLow,
        }}
      >
        <View class="flex-col" style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: c().onSurface }}>
            阅读器设置 · 操作绑定与九宫格
          </Text>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            NSH-94 · Rust 核心统一解析（九宫格 / 键鼠 / 滚轮 / 径向轮盘）
          </Text>
        </View>
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <Button
            testID="nsh94-inject-conflict"
            variant="outlined"
            size="small"
            label="模拟冲突"
            onPress={injectConflict}
          />
          <Button
            testID="nsh94-toggle-radial"
            variant="tonal"
            size="small"
            label="打开轮盘"
            onPress={() => radialOpen.update((v) => !v)}
          />
        </View>
      </View>

      {lastRadialAction() ? (
        <View style={{ paddingHorizontal: props.mobile ? 16 : 28, paddingTop: 8 }}>
          <Text testID="nsh94-radial-result" style={{ fontSize: 12, color: c().primary }}>
            轮盘已触发：{lastRadialAction()}
          </Text>
        </View>
      ) : null}

      <Scroll class="flex-1">
        <View
          style={{
            paddingHorizontal: props.mobile ? 14 : 28,
            paddingVertical: 18,
            maxWidth: props.mobile ? 585 : 1080,
          }}
        >
          <RossiOperationBindingEditor
            bindings={bindings()}
            catalog={catalog}
            conflicts={conflicts()}
            onUpdateBindings={updateBindings}
            onApplyPreset={applyPreset}
            onSave={() => {}}
            onExportJson={() =>
              JSON.stringify(
                { format: "rossi.operation-bindings", version: 2, bindings: bindings() },
                null,
                2,
              )
            }
            onImportJson={(raw) => {
              const res = migrateBindingBundle(OperationBinding, raw);
              if (!res.ok || !res.document) return { ok: false, error: res.error };
              bindings.set(res.document.bindings);
              conflicts.set(res.conflicts);
              return { ok: true };
            }}
          />
        </View>
      </Scroll>

      <RossiRadialMenuOverlay
        open={radialOpen()}
        slots={radialSlots}
        catalog={catalog}
        isDark={theme().isDark}
        onSelectSlot={(slot) => {
          radialOpen.set(false);
          lastRadialAction.set(slot.label || slot.legacyAction || slot.itemId || "unknown");
        }}
        onClose={() => radialOpen.set(false)}
      />
    </View>
  );
}

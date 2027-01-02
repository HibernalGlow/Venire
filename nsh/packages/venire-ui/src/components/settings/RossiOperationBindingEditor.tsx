import { tr } from "../../i18n/nsh_i18n";
/**
 * Full operation binding customization panel (`NSH-94`).
 * Includes context filter, search, nine-grid editor (mouse + touch),
 * conflict blocker, JSON bundle import/export, and factory reset.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Chip, Slider, Switch, TextField } from "nsh-m3";
import {
  actionDisplayLabel,
  formatInputDescriptor,
  type ActionCatalogEntry,
  type BindingConflict,
  type BindingPresetId,
  type OperationBindingEntry,
} from "../../../../reader-kit/src/rossi/rossi_operation_binding";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { withAlpha } from "../expressive/VenireActionGlowPalette";
import type { WheelPaging, WheelPagingControls } from "../../../../reader-kit/src/rossi/rossi_wheel";
import { RossiNineGridEditor } from "./RossiNineGridEditor";

export interface RossiOperationBindingEditorProps {
  readonly bindings: readonly OperationBindingEntry[];
  readonly wheelControls?: WheelPagingControls;
  readonly wheelPaging?: WheelPaging;
  readonly onWheelPagingChange?: (value: WheelPaging) => void;
  readonly bindingsRuntime?: boolean;
  readonly onBindingsRuntimeChange?: (enabled: boolean) => void;
  readonly invertWheelDirection?: boolean;
  readonly onInvertWheelDirectionChange?: (inverted: boolean) => void;
  readonly catalog?: readonly ActionCatalogEntry[];
  readonly conflicts: readonly BindingConflict[];
  readonly onUpdateBindings: (next: readonly OperationBindingEntry[]) => void;
  readonly onApplyPreset: (presetId: BindingPresetId) => void;
  readonly onSave: () => boolean | void;
  readonly onExportJson: () => string;
  readonly onImportJson: (raw: string) => { ok: boolean; error?: string };
}

const CONTEXT_FILTERS = ["all", "reader", "global", "video", "panel", "modal"] as const;

export function RossiOperationBindingEditor(props: RossiOperationBindingEditorProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const errorSurface = () => withAlpha(c().error, theme().isDark ? 0.22 : 0.14);
  const searchQuery = signal("");
  const contextFilter = signal<string>("all");
  const gridDevice = signal<"mouse" | "touch">("mouse");
  const bundleDraft = signal("");
  const statusMsg = signal<string | null>(null);
  const ioOpen = signal(false);

  const wheel = props.wheelControls;
  const changeWheel = (value: WheelPaging) => {
    statusMsg.set(null);
    props.onWheelPagingChange?.(value);
  };
  const wheelSlider = (field: keyof WheelPaging, label: string, unit: string, step: number) => {
    if (!wheel) return null;
    const value = () => (props.wheelPaging ?? wheel.defaults)[field];
    const caption = () => `${tr(label)} · ${value()} ${tr(unit)}`;
    return (
      <View class="flex-col gap-1">
        <Text class="text-sm" style={{ color: c().onSurface }}>{caption()}</Text>
        <Slider
          testID={`binding-wheel-${field}`}
          accessibilityLabel={caption()}
          min={wheel.min[field]} max={wheel.max[field]} step={step}
          value={value()}
          onChange={e => {
            if (typeof e.value === "number") {
              changeWheel({ ...(props.wheelPaging ?? wheel.defaults), [field]: Math.round(e.value) });
            }
          }}
        />
      </View>
    );
  };

  const hasConflicts = () => props.conflicts.length > 0;
  const conflictIds = () => {
    const ids = new Set<string>();
    for (const conflict of props.conflicts) {
      for (const id of conflict.bindingIds) ids.add(id);
    }
    return ids;
  };

  const filtered = () => {
    const q = searchQuery().trim().toLowerCase();
    const ctx = contextFilter();
    return props.bindings.filter((b) => {
      if (ctx !== "all" && b.context !== ctx) return false;
      if (!q) return true;
      const label = actionDisplayLabel(b.action, props.catalog).toLowerCase();
      const inputStr = formatInputDescriptor(b.input).toLowerCase();
      return (
        b.action.toLowerCase().includes(q) ||
        label.includes(q) ||
        inputStr.includes(q)
      );
    });
  };

  const toggleEnabled = (id: string, enabled: boolean) => {
    props.onUpdateBindings(
      props.bindings.map((b) => (b.id === id ? { ...b, enabled } : b)),
    );
  };

  const secondary = () => props.bindings.find(b=>b.context==="reader" && b.input.device==="mouse"
    && b.input.button===2 && b.input.action==="press" && !b.input.area);
  const setSecondary = (action:string) => {
    const row=secondary();
    props.onUpdateBindings(row ? props.bindings.map(b=>b.id===row.id ? {...b,action,enabled:true}:b)
      : [...props.bindings,{id:"venire-reader-back-secondary",context:"reader",action,enabled:true,
        input:{device:"mouse",button:2,action:"press"}}]);
  };
  const removeBinding = (id: string) => {
    props.onUpdateBindings(props.bindings.filter((b) => b.id !== id));
  };

  return (
    <View testID="rossi-operation-binding-editor" class="flex-col" style={{ rowGap: 14 }}>
      <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
        <View class="flex-col" style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: c().onSurface }}>
            阅读器操作绑定与九宫格
          </Text>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            同上下文存在冲突时将阻止保存；绑定包与 Rossi / neoview JSON 格式互通。
          </Text>
        </View>
        <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          <Button
            testID="binding-io-toggle-btn"
            variant="outlined"
            size="small"
            label={ioOpen() ? "收起导入/导出" : "导入 / 导出 JSON"}
            onPress={() => {
              if (!ioOpen()) {
                bundleDraft.set(props.onExportJson());
              }
              ioOpen.update((v) => !v);
            }}
          />
          <Button
            testID="binding-save-btn"
            variant="filled"
            size="small"
            label={hasConflicts() ? `存在 ${props.conflicts.length} 处冲突` : "保存绑定"}
            disabled={hasConflicts()}
            onPress={() => {
              if (hasConflicts()) return;
              statusMsg.set(tr(props.onSave() === false ? "rossi.save_failed" : "rossi.binding_saved"));
            }}
          />
        </View>
      </View>

      <View class="flex-row flex-wrap items-center justify-between gap-2">
        <Text style={{color:c().onSurface}}>{tr("rossi.secondary_click")}</Text>
        <ButtonGroup variant="connected" size="small">
          {(["reader.back","radial.open-default"] as const).map(action =>
            <ButtonGroupItem testID={"binding-secondary-"+action}
              label={tr(action==="reader.back" ? "rossi.return_browse" : "rossi.open_radial")}
              selected={secondary()?.enabled && secondary()?.action===action}
              onPress={()=>setSecondary(action)} />)}
        </ButtonGroup>
      </View>
      {props.onBindingsRuntimeChange ? (
        <View testID="binding-runtime-toggle" class="flex-row items-center justify-between" style={{ columnGap: 12 }}>
          <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: c().onSurface }}>启用阅读器自定义操作绑定</Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>关闭后将暂停九宫格、键盘及滚轮绑定派发</Text>
          </View>
          <Switch
            testID="binding-runtime-switch"
            checked={props.bindingsRuntime ?? true}
            onChange={(e) => props.onBindingsRuntimeChange?.(e.checked)}
          />
        </View>
      ) : null}
      {props.onInvertWheelDirectionChange ? (
        <View testID="binding-invert-wheel-toggle" class="flex-row items-center justify-between" style={{ columnGap: 12 }}>
          <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: c().onSurface }}>反转滚轮翻页方向</Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>适用于自然滚动或反向滚轮操作习惯</Text>
          </View>
          <Switch
            testID="binding-invert-wheel-switch"
            checked={props.invertWheelDirection ?? false}
            onChange={(e) => props.onInvertWheelDirectionChange?.(e.checked)}
          />
        </View>
      ) : null}
      {hasConflicts() ? (
        <View
          testID="binding-conflict-banner"
          style={{
            padding: 12,
            borderRadius: 12,
            backgroundColor: errorSurface(),
            borderWidth: 1,
            borderColor: c().error,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().error }}>
            检测到 {props.conflicts.length} 处同上下文输入冲突，请禁用或移除冲突项后再保存。
          </Text>
        </View>
      ) : null}

      {statusMsg() ? (
        <Text testID="binding-status-msg" style={{ fontSize: 12, color: c().primary }}>
          {statusMsg()}
        </Text>
      ) : null}

      {ioOpen() ? (
        <View
          testID="binding-io-panel"
          class="flex-col"
          style={{
            rowGap: 8,
            padding: 14,
            borderRadius: 14,
            backgroundColor: c().surfaceContainer,
            borderWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <TextField
            value={bundleDraft()}
            onChange={(e) => bundleDraft.set(e.value)}
            placeholder="粘贴 neoview / Rossi 绑定包 JSON"
            multiline
          />
          <View class="flex-row" style={{ columnGap: 8 }}>
            <Button
              testID="binding-import-apply-btn"
              variant="filled"
              size="small"
              label="校验并导入"
              onPress={() => {
                const res = props.onImportJson(bundleDraft());
                statusMsg.set(res.ok ? "绑定包已导入并通过校验" : `导入失败：${res.error ?? "格式无效"}`);
              }}
            />
            <Button
              testID="binding-export-refresh-btn"
              variant="tonal"
              size="small"
              label="刷新导出 JSON"
              onPress={() => bundleDraft.set(props.onExportJson())}
            />
          </View>
        </View>
      ) : null}

      {wheel && props.onWheelPagingChange ? (
        <View testID="binding-wheel-paging" class="flex-col gap-2">
          <View class="flex-row items-center justify-between flex-wrap">
            <Text class="font-semibold" style={{ color: c().onSurface }}>{tr("rossi.wheel_paging")}</Text>
            <Button variant="text" label={tr("rossi.wheel_reset")}
              onPress={() => changeWheel(wheel.defaults)} />
          </View>
          <Text class="text-xs" style={{ color: c().onSurfaceVariant }}>{tr("rossi.wheel_hint")}</Text>
          {wheelSlider("intervalMs", "rossi.wheel_interval", "rossi.wheel_ms", 20)}
          {wheelSlider("reverseMs", "rossi.wheel_reverse", "rossi.wheel_ms", 20)}
          {wheelSlider("threshold", "rossi.wheel_threshold", "rossi.wheel_points", 4)}
        </View>
      ) : null}

      <View class="flex-row items-center" style={{ columnGap: 8 }}>
        <Chip
          testID="binding-device-mouse"
          label="鼠标九宫格"
          selected={gridDevice() === "mouse"}
          onPress={() => gridDevice.set("mouse")}
        />
        <Chip
          testID="binding-device-touch"
          label="触屏九宫格"
          selected={gridDevice() === "touch"}
          onPress={() => gridDevice.set("touch")}
        />
      </View>

      <RossiNineGridEditor
        bindings={props.bindings}
        catalog={props.catalog}
        device={gridDevice()}
        onChangeBindings={props.onUpdateBindings}
        onApplyPreset={(preset) => {
          props.onApplyPreset(preset);
          statusMsg.set("已应用预设");
        }}
      />

      <View class="flex-col" style={{ rowGap: 10 }}>
        <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
          {CONTEXT_FILTERS.map((ctx) => (
            <Chip
              testID={`binding-ctx-${ctx}`}
              label={ctx === "all" ? "全部" : ctx}
              selected={contextFilter() === ctx}
              onPress={() => contextFilter.set(ctx)}
            />
          ))}
        </View>
        <TextField
          value={searchQuery()}
          onChange={(e) => searchQuery.set(e.value)}
          placeholder="搜索动作名、按键或九宫格区域…"
        />
      </View>

      <Scroll style={{ maxHeight: 340 }}>
        <View class="flex-col" style={{ rowGap: 8 }}>
          {filtered().map((b) => {
            const conflicted = conflictIds().has(b.id);
            return (
              <View
                testID={`binding-row-${b.id}`}
                class="flex-row items-center justify-between px-[12px] py-[10px] rounded-[12px]"
                style={{
                  backgroundColor: conflicted ? errorSurface() : c().surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: conflicted ? c().error : c().outlineVariant,
                }}
              >
                <View class="flex-1 flex-col" style={{ rowGap: 2, paddingRight: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
                    {actionDisplayLabel(b.action, props.catalog)}
                  </Text>
                  <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                    [{b.context}] {formatInputDescriptor(b.input)}
                  </Text>
                </View>
                <View class="flex-row items-center" style={{ columnGap: 8 }}>
                  <Switch
                    checked={b.enabled}
                    onChange={(e) => toggleEnabled(b.id, e.checked)}
                  />
                  <Button
                    variant="text"
                    size="small"
                    label="移除"
                    onPress={() => removeBinding(b.id)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </Scroll>
    </View>
  );
}

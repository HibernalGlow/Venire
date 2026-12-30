import { context, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Switch } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsDynamicStageFrame, stageNodes, stagePin } from "./SettingsLiveScene";
import {
  VenireLivePreviewDisplayMode, VenireLivePreviewInteraction, VenireLivePreviewOverflow,
  VenireLivePreviewPlacement, VenireLivePreviewStageOnlyScope, VenirePreviewLayerScope,
  type VenireLivePreviewItem, type VenireLivePreviewStrings, type VenirePreviewLayerRegistry,
} from "./settings_kit_preview_parity_models";
export * from "./settings_kit_preview_parity_models";

export interface VenirePreviewTogglePipBadgeProps { value: boolean; isDark?: boolean; isEnergy?: boolean }
export function VenirePreviewTogglePipBadge(props: VenirePreviewTogglePipBadgeProps) {
  return <Badge inline label={props.value ? "✓" : "−"} containerColor={props.value ? "primaryContainer" : "surfaceContainerHigh"} />;
}
export interface VenirePreviewCyclePipBadgeProps { active: boolean; isDark?: boolean; isEnergy?: boolean }
export function VenirePreviewCyclePipBadge(props: VenirePreviewCyclePipBadgeProps) {
  return <Badge inline label="↻" containerColor={props.active ? "primaryContainer" : "surfaceContainerHigh"} />;
}

const LayerRegistry = context<VenirePreviewLayerRegistry | null>(null);
export interface VenirePreviewLayerCaptureStageProps {
  readonly registry: VenirePreviewLayerRegistry;
  readonly stage: unknown;
  readonly width: number;
  readonly revision: number;
  readonly isTargetVisible: (id: string) => boolean;
}

/** 在指定舞台宽度下渲染真实预览舞台并注册子图层。 */
export function VenirePreviewLayerCaptureStage(props: VenirePreviewLayerCaptureStageProps) {
  return <LayerRegistry.Provider value={props.registry}>
    <View style={{ width: props.width }}>{props.stage as JSX.Element}</View>
  </LayerRegistry.Provider>;
}

export interface VenirePreviewLayerTargetProps {
  readonly id: string;
  readonly child: unknown;
  readonly registry?: VenirePreviewLayerRegistry | null;
}

/** 包裹可被图层拆解捕获的子节点。 */
export function VenirePreviewLayerTarget(props: VenirePreviewLayerTargetProps) {
  const registry = props.registry ?? LayerRegistry() ?? VenirePreviewLayerScope.maybeOf();
  if (!registry) return <View>{props.child as never}</View>;
  return <View onLayout={e => {
    const { width, height } = e.bounds.size;
    if (width > 0 && height > 0) registry.capture(props.id, width, height, props.child);
  }}>{props.child as JSX.Element}</View>;
}

type TargetHost = (id: string, child: JSX.Element) => JSX.Element;
const PreviewHost = context<TargetHost | null>(null);
export interface VenirePreviewTargetProps { readonly id: string; readonly child: unknown }
export function VenirePreviewTarget(props: VenirePreviewTargetProps) {
  const host = PreviewHost();
  return host ? host(props.id, props.child as JSX.Element) : <View>{props.child as JSX.Element}</View>;
}

export interface VenireWidgetPlacement {
  readonly widgetId: string;
  readonly column: number;
  readonly row: number;
  readonly colSpan?: number;
  readonly rowSpan?: number;
}

export interface VenireSettingsLivePreviewProps {
  readonly items: readonly VenireLivePreviewItem[];
  readonly stageBuilder: (context?: unknown) => unknown;
  readonly strings: VenireLivePreviewStrings;
  readonly overflow?: VenireLivePreviewOverflow;
  readonly initialDisplayMode?: VenireLivePreviewDisplayMode;
  readonly enableCanvasMode?: boolean;
  readonly enableLayoutCustomization?: boolean;
  readonly narrowBreakpoint?: number;
  readonly minStageWidth?: number;
  readonly calloutCardWidth?: number;
  readonly calloutGap?: number;
  readonly popoverWidth?: number;
  readonly stageSpacerCells?: number;
  readonly initialPlacements?: readonly VenireWidgetPlacement[];
  readonly onPlacementsChanged?: (next: readonly VenireWidgetPlacement[]) => void;
  readonly onPinItem?: (item: VenireLivePreviewItem) => void;
  readonly availableWidth?: number;
  readonly isDark?: boolean;
  readonly isEnergy?: boolean;
}

function isInPlaceDirect(item: VenireLivePreviewItem): boolean {
  return (
    item.interaction === VenireLivePreviewInteraction.toggle ||
    item.interaction === VenireLivePreviewInteraction.cycle
  );
}

/** Flutter-style target API, using the same measured scene as the settings pages. */
export function VenireSettingsLivePreview(props: VenireSettingsLivePreviewProps) {
  const theme = useVenireExpressiveTheme();
  const mode = signal(props.initialDisplayMode ?? VenireLivePreviewDisplayMode.auto);
  const selected = signal<string | null>(null);
  const stageOnly = VenireLivePreviewStageOnlyScope.isStageOnly();
  const entries = new Map(props.items.map(item => [item.id, item]));
  const linked = (item: VenireLivePreviewItem) => !stageOnly && !isInPlaceDirect(item) &&
    props.overflow !== "popover" && (props.overflow === "callout" || item.placement !== "inline");
  const pins = new Map(props.items.filter(linked).map(item => [item.id, stagePin()]));
  const details = (item: VenireLivePreviewItem) => {
    if (item.onOpenEditor) item.onOpenEditor();
    else selected.set(selected() === item.id ? null : item.id);
  };
  const host: TargetHost = (id, child) => {
    const entry = entries.get(id);
    if (!entry || stageOnly) return child;
    const pin = pins.get(id);
    return <View ref={pin?.ref} onLayout={pin?.measure} testID={"preview-target-" + id}
      role="button" accessibilityLabel={entry.label}
      onLongPress={() => details(entry)}
      onPress={() => {
        if (entry.interaction === "toggle" && entry.onVisibleChanged) entry.onVisibleChanged(!entry.visible);
        else if (entry.interaction === "cycle" && entry.onCycle) entry.onCycle();
        else details(entry);
      }}>
      {child}
    </View>;
  };
  const editor = (item: VenireLivePreviewItem, close = false) => <Card variant="filled" containerColor="surfaceContainer">
    <View class="p-[12px] gap-[6px]">
      <View class="flex-row flex-wrap items-center gap-[6px]">
        {item.onVisibleChanged ? <Switch checked={item.visible} label={item.label}
          onChange={e => item.onVisibleChanged?.(e.checked)} /> :
          <Text style={{ color: theme().colors.onSurface, fontWeight: "700" }}>{item.label}</Text>}
        {props.onPinItem ? <Button variant="tonal" size="extraSmall" label={props.strings.pin ?? tr("board.pin")}
          onPress={() => props.onPinItem?.(item)} /> : null}
        {close ? <Button variant="text" size="extraSmall" label={props.strings.close} onPress={() => selected.set(null)} /> : null}
      </View>
      {item.description ? <Text style={{ color: theme().colors.onSurfaceVariant }}>{item.description}</Text> : null}
      {item.hasEditor ? item.editorBuilder() as JSX.Element : null}
    </View>
  </Card>;
  const stage = <PreviewHost.Provider value={host}>{props.stageBuilder() as JSX.Element}</PreviewHost.Provider>;
  if (stageOnly) return stage;
  const modes = [
    ["auto", props.strings.modeCallout ?? tr("board.callout")],
    ["canvas", props.strings.modeCanvas ?? tr("board.canvas")],
    ["list", props.strings.modeList ?? tr("board.list")],
  ] as const;
  return <View class="gap-[8px]">
    {props.enableCanvasMode !== false ? <ButtonGroup variant="connected" size="extraSmall">
      {modes.map(([id, label]) => <ButtonGroupItem selected={mode() === id} label={label} onPress={() => mode.set(id)} />)}
    </ButtonGroup> : null}
    <SettingsDynamicStageFrame mode={() => mode() === "auto" ? "callout" : mode() === "list" ? "list" : "canvas"}
      compact={(props.availableWidth ?? Infinity) < (props.narrowBreakpoint ?? 560)}
      left={stage} right={stageNodes(...props.items.filter(linked).map(item => ({
        id: item.id, title: item.label, target: "stage", pin: pins.get(item.id), content: editor(item),
      })))} />
    {selected() && entries.has(selected()!) ? editor(entries.get(selected()!)!, true) : null}
  </View>;
}

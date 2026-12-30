import { Canvas, computed, signal, Text, View, type JSX, type ViewRef } from "nsh";
import { Button } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { connect, fitScene, type Box, type Edge, type Point } from "./stageGeometry";
import type { PtiloDynamicStageSectionId, SettingsStageViewMode } from "./settings_dynamic_stage_contract";

export type StageNode = {
  id: string;
  content: JSX.Element;
  target?: string;
  title?: string;
  /** Measured child, relative to its node. */
  pin?: StagePin;
};
export interface StageNodes { nodes: StageNode[] }
export const stageNodes = (...nodes: StageNode[]): StageNodes => ({ nodes });
export interface SettingsDynamicStageFrameProps {
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
  readonly variant?: PtiloDynamicStageSectionId | "default";
  readonly left: JSX.Element | StageNodes;
  readonly right: JSX.Element | StageNodes;
}

/** Measure both views in one native layout pass. Discard stale async replies. */
export function stagePin() {
  const box = signal<Box | null>(null);
  let owner: ViewRef | null = null, target: ViewRef | null = null, revision = 0;
  const measure = async () => {
    const token = ++revision;
    if (!owner || !target) { box.set(null); return; }
    const [root, child] = await Promise.all([owner.measure(), target.measure()]);
    if (token !== revision) return;
    box.set(root && child ? {
      x: child.pagePosition.x - root.pagePosition.x,
      y: child.pagePosition.y - root.pagePosition.y,
      ...child.bounds.size,
    } : null);
  };
  return {
    box, measure,
    root: (v: ViewRef | null) => { owner = v; void measure(); },
    ref: (v: ViewRef | null) => { target = v; void measure(); },
  };
}
type StagePin = ReturnType<typeof stagePin>;

export function SettingsStageLeaderLines(props: { edges: () => Edge[] }) {
  return <Canvas testID="settings-live-edges" class="absolute inset-0" style={{ pointerEvents: "none" }}
    draw={(cx) => {
      for (const { from: a, to: b, horizontal, color } of props.edges()) {
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
        cx.strokeStyle = color;
        cx.fillStyle = color;
        cx.lineWidth = 1.6;
        cx.beginPath();
        cx.moveTo(a.x, a.y);
        if (horizontal) cx.bezierCurveTo(x, a.y, x, b.y, b.x, b.y);
        else cx.bezierCurveTo(a.x, y, b.x, y, b.x, b.y);
        cx.stroke();
        for (const p of [a, b]) {
          cx.beginPath();
          cx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          cx.fill();
        }
      }
    }} />;
}

function unpack(input: JSX.Element | StageNodes, id: string, target?: string): StageNode[] {
  if (input && typeof input === "object" && "nodes" in input) return input.nodes;
  return [{ id, content: input, target }];
}

export function SettingsDynamicStageFrame(props: SettingsDynamicStageFrameProps) {
  const colors = useVenireExpressiveTheme();
  const c = () => colors().colors;
  const variant = props.variant ?? "default";
  const left = unpack(props.left, "stage");
  const right = unpack(props.right, "controls", left[0]?.id);
  const nodes = [...left, ...right];
  const width = signal(props.compact ? 340 : 760);
  const heights = signal<Record<string, number>>({});
  const offsets = signal<Record<string, Point>>({});
  const camera = signal({ x: 0, y: 0, scale: 1 });
  const layers = signal(false);
  const active = signal("");
  const canvas = () => props.mode() === "canvas";
  const single = () => !canvas() && (props.mode() === "list" || props.compact || width() < 560);
  const numbered = () => single() && props.mode() === "callout";
  const viewport = () => props.compact ? 480 : 620;
  const accent = (index: number) => [c().primary, c().tertiary, c().secondary][index % 3];
  const layout = computed(() => {
    const boxes: Record<string, Box> = {};
    const gap = canvas() ? 84 : 42;
    const w = single() ? width() : canvas() ? 364 : (width() - gap) / 2;
    let height = 0;
    for (const col of [left, right]) {
      let y = single() ? height : 0;
      for (const node of col) {
        const delta = canvas() ? offsets()[node.id] : undefined;
        const h = heights()[node.id] ?? 160;
        const x = single() || col === left ? 0 : w + gap;
        boxes[node.id] = { x: x + (delta?.x ?? 0), y: y + (delta?.y ?? 0), width: w, height: h };
        y += h + 12;
      }
      height = Math.max(height, y);
    }
    return { boxes, height: Math.max(0, height - 12), width: single() ? w : w * 2 + gap };
  });
  const box = (id: string) => layout().boxes[id];
  const links = nodes.filter(n => n.target);
  const edges = computed(() => {
    const lines: Edge[] = [];
    if (single()) return lines;
    links.forEach((node, i) => {
      const target = node.target!;
      if (!heights()[target] || !heights()[node.id]) return;
      const parent = box(target);
      const pin = node.pin?.box();
      if (node.pin && !pin) return;
      const source = pin ? { ...pin, x: parent.x + pin.x, y: parent.y + pin.y } : parent;
      const line = connect(node.id, source, box(node.id), accent(i));
      if (line) lines.push(line);
    });
    return lines;
  });
  const fit = () => camera.set(fitScene(Object.values(layout().boxes), width(), viewport()));
  const zoom = (factor: number) => {
    const prev = camera();
    const scale = Math.min(2.5, Math.max(0.1, prev.scale * factor));
    const adjust = (pos: number, center: number) => center + (pos - center) * scale / prev.scale;
    camera.set({ scale, x: adjust(prev.x, width() / 2), y: adjust(prev.y, viewport() / 2) });
  };
  let start: Point = { x: 0, y: 0 };
  const drag = (id: string) => ({
    onStartShouldSetResponder: () => canvas(),
    onResponderTerminationRequest: () => false,
    onResponderGrant: () => {
      active.set(id);
      start = id ? offsets()[id] ?? { x: 0, y: 0 } : camera();
      return true;
    },
    onResponderMove: (_e: unknown, g: { dx: number; dy: number }) => {
      const scale = id ? camera().scale : 1;
      const next = { x: start.x + g.dx / scale, y: start.y + g.dy / scale };
      if (id) offsets.update(all => ({ ...all, [id]: next }));
      else camera.set({ ...next, scale });
    },
    onResponderRelease: () => active.set(""),
    onResponderTerminate: () => active.set(""),
  });
  const toolbar = () => (
    <View class="flex-row flex-wrap items-center gap-[6px]">
      <Button size="extraSmall" variant="tonal" label="−" accessibilityLabel={tr("board.zoomOut")} onPress={() => zoom(0.8)} />
      <Text testID="stage-scale" style={{ color: c().onSurface }}>{Math.round(camera().scale * 100)}%</Text>
      <Button size="extraSmall" variant="tonal" label="+" accessibilityLabel={tr("board.zoomIn")} onPress={() => zoom(1.25)} />
      <Button testID="stage-fit" size="extraSmall" variant="tonal" label={tr("board.fit")} onPress={fit} />
      <Button testID="stage-layers" size="extraSmall" variant={layers() ? "filled" : "tonal"}
        label={tr("board.layers")} onPress={() => layers.update(v => !v)} />
      <Button testID="stage-reset" size="extraSmall" variant="outlined" label={tr("board.reset")}
        onPress={() => { offsets.set({}); layers.set(false); fit(); }} />
    </View>
  );
  const handles = new Map<string, ViewRef>();
  const nodeView = (node: StageNode) => {
    const related = links.filter(n => n.id === node.id || n.target === node.id);
    const title = () => node.title ?? tr("board." + (left.includes(node) ? "stage" : "controls"));
    const pins = links.filter(n => n.target === node.id && n.pin);
    return (
      <View testID={"stage-node-" + node.id}
        ref={ref => {
          if (ref) handles.set(node.id, ref);
          else handles.delete(node.id);
          pins.forEach(n => n.pin!.root(ref));
        }}
        onLayout={e => {
          const h = e.bounds.size.height;
          if (h > 0 && h !== heights()[node.id]) heights.update(all => ({ ...all, [node.id]: h }));
          pins.forEach(n => void n.pin!.measure());
        }}
        style={{ position: "absolute", left: box(node.id).x, top: box(node.id).y, width: box(node.id).width,
          zIndex: active() === node.id ? 2 : 0, rowGap: 4 }}>
        {canvas() ? (
          <View testID={"stage-drag-" + node.id} {...drag(node.id)} accessibilityLabel={title()}
            class="flex-row items-center gap-[6px]" style={{ paddingHorizontal: 12, height: 32,
              backgroundColor: c().surfaceContainerHigh, borderRadius: 16, cursor: "grab" }}>
            <Text style={{ color: c().onSurfaceVariant }}>⠿</Text>
            <Text style={{ color: c().onSurface, fontSize: 12 }}>{title()}</Text>
          </View>
        ) : null}
        {numbered() && related.length ? (
          <View class="flex-row flex-wrap gap-[4px]">
            {related.map(n => <Button variant="tonal" size="extraSmall" label={String(links.indexOf(n) + 1)}
              onPress={() => handles.get(n.id === node.id ? n.target! : n.id)?.reveal({ vertical: "nearest" })} />)}
          </View>
        ) : null}
        {node.content}
      </View>
    );
  };
  let autoFit = true;
  return (
    <View testID={"settings-stage-" + props.mode() + "-" + variant} style={{ width: "100%", rowGap: 8 }}
      onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}>
      {canvas() ? toolbar() : null}
      <View style={{ height: canvas() ? viewport() : layout().height, overflow: "hidden", position: "relative",
        backgroundColor: canvas() ? c().surfaceContainerLow : undefined, borderRadius: canvas() ? 18 : 0 }}>
        {canvas() ? <View class="absolute inset-0" testID="stage-pan" accessibilityLabel={tr("board.pan")} {...drag("")} /> : null}
        <View style={{ position: "absolute", left: canvas() ? camera().x : 0, top: canvas() ? camera().y : 0,
          width: layout().width, height: layout().height, transformOrigin: "0% 0%",
          transform: [{ scale: canvas() ? camera().scale : 1 }], pointerEvents: "box-none" }}
          onLayout={() => {
            if (autoFit && canvas() && nodes.every(n => heights()[n.id])) { autoFit = false; fit(); }
          }}>
          {nodes.map(nodeView)}
          {!single() ? <SettingsStageLeaderLines edges={edges} /> : null}
        </View>
      </View>
      {canvas() && layers() ? (
        <View class="flex-row flex-wrap gap-[6px]">
          {nodes.map((n, i) => <Button size="extraSmall" variant="tonal"
            label={String(i + 1) + " · " + (n.title ?? tr(left.includes(n) ? "board.stage" : "board.controls"))}
            onPress={() => camera.set(fitScene([box(n.id)], width(), viewport()))} />)}
        </View>
      ) : null}
    </View>
  );
}

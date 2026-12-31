import { Canvas, computed, context, signal, Text, View, type JSX, type ViewRef } from "nsh";
import { Button, Shape } from "nsh-m3";
import { pickRandomExpressiveShape } from "../expressive/expressive_shapes";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { connect, fitScene, type Box, type Edge, type Point } from "./stageGeometry";
import type { PtiloDynamicStageSectionId, SettingsStageViewMode } from "./settings_dynamic_stage_contract";

export type StageNode = {
  id: string;
  content: JSX.Element;
  target?: string;
  title?: string;
  layer?: () => string;
  /** Re-render an inert copy of the target, clipped to the mounted child. */
  fragment?: { frame: StagePin; render: () => JSX.Element };
  /** Measured child, relative to its node. */
  pin?: StagePin;
  /** Leave a badge row at its lower edge to avoid crossing adjacent labels. */
  lowerPort?: boolean;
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
export function stagePin(copy?: () => JSX.Element) {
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
    box, measure, copy,
    root: (v: ViewRef | null) => { owner = v; void measure(); },
    ref: (v: ViewRef | null) => { target = v; void measure(); },
  };
}
type StagePin = ReturnType<typeof stagePin>;

// The live tree owns measurement. A layer can render the same target without
// replacing its ref, duplicating input handlers or starting a second player.
export function stageTarget(render: (binding: {
  ref?: StagePin["ref"]; onLayout?: StagePin["measure"];
}) => JSX.Element) {
  const pin = stagePin(() => render({}));
  return { ...pin, live: () => render({ref: pin.ref, onLayout: pin.measure}) };
}

export function SettingsStageLeaderLines(props: { edges: () => Edge[] }) {
  return <Canvas testID="settings-live-edges" class="absolute inset-0" style={{ pointerEvents: "none" }}
    draw={(cx) => {
      for (const { from: a, to: b, horizontal, color, exitX } of props.edges()) {
        const x = ((exitX ?? a.x) + b.x) / 2, y = (a.y + b.y) / 2;
        cx.strokeStyle = color;
        cx.fillStyle = color;
        cx.lineWidth = 1.6;
        cx.beginPath();
        cx.moveTo(a.x, a.y);
        if (exitX !== undefined) cx.lineTo(exitX, a.y);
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

function viewportState() {
  return {
    editing: signal(false),
    shapeSeed: signal(0),
    offsets: signal<Record<string, Point>>({}),
    manualCamera: signal<(Point & {scale: number}) | null>(null),
    layers: signal(false),
  };
}

/** Scoped to a settings page. Store refreshes can replace editor JSX without losing the camera. */
export function stageWorkspace(board: (props: { section: string; nodes: StageNode[] }) => JSX.Element) {
  const scenes = new Map<string, ReturnType<typeof viewportState>>();
  return { board, state(section: string) {
    if (!scenes.has(section)) scenes.set(section, viewportState());
    return scenes.get(section)!;
  } };
}
export const StageWorkspace = context<ReturnType<typeof stageWorkspace> | null>(null);

/** Both editor cards and toggle rows follow the active section's shape control. */
export function SettingsStageEmblem(props: {
  section: PtiloDynamicStageSectionId;
  name: VenireGlyphName;
  seedKey?: string;
  tone?: "primary" | "secondary" | "tertiary";
}) {
  const theme = useVenireExpressiveTheme();
  const scene = StageWorkspace()?.state(props.section);
  const tone = props.tone ?? "secondary";
  return <Shape size={26} containerColor={tone === "tertiary" ? "tertiaryContainer"
      : tone === "primary" ? "primaryContainer" : "secondaryContainer"}
    shape={pickRandomExpressiveShape({seedKey: props.seedKey ?? props.name, shuffleSeed: scene?.shapeSeed()})}>
    <VenireGlyph name={props.name} size={15} color={() => theme().colors[tone]} />
  </Shape>;
}

export function SettingsDynamicStageFrame(props: SettingsDynamicStageFrameProps) {
  const colors = useVenireExpressiveTheme();
  const c = () => colors().colors;
  const variant = props.variant ?? "default";
  const left = unpack(props.left, "stage");
  const right = unpack(props.right, "controls", left[0]?.id);
  const nodes = [...left, ...right];
  if (variant === "about" || variant === "fushiMedia") {
    return <View testID={"settings-content-" + variant}
      style={{ width: "100%", alignSelf: "center", maxWidth: variant === "about" ? 600 : 900, rowGap: 12 }}>
      {nodes.map(node => node.content)}
    </View>;
  }
  const width = signal(props.compact ? 340 : 760);
  const heights = signal<Record<string, number>>({});
  const workspace = StageWorkspace();
  const state = workspace?.state(variant) ?? viewportState();
  const { offsets, manualCamera, layers } = state;
  const active = signal("");
  const hovered = signal("");
  const highlight = (id: string) => (active() || hovered()) === id;
  const canvas = () => props.mode() === "canvas";
  const single = () => !canvas() && (props.mode() === "list" || props.compact || width() < 560);
  const numbered = () => single() && props.mode() === "callout";
  const viewport = () => props.compact ? 480 : 620;
  const accent = (index: number) => [c().primary, c().tertiary, c().secondary][index % 3];
  const links = nodes.filter(n => n.target);
  const split = () => canvas() && layers() && links.length > 0;
  const layerId = (id: string) => "layer-" + id;
  const layout = computed(() => {
    const boxes: Record<string, Box> = {};
    const gap = canvas() ? 84 : variant === "cards" ? 16 : 42;
    const dual = variant !== "cards" && !canvas() && !single() && width() >= 1060 && right.length > 1;
    const w = single() ? width() : canvas() ? 364 : dual ? (width() - 2 * gap) / 3 : (width() - gap) / 2;
    const columns = dual
      ? [right.filter((_, i) => i % 2 === 0), left, right.filter((_, i) => i % 2 === 1)]
      : [left, right];
    let height = 0;
    for (const [index, col] of columns.entries()) {
      let y = single() ? height : 0;
      for (const node of col) {
        const delta = canvas() ? offsets()[node.id] : undefined;
        const h = heights()[node.id] ?? 160;
        const x = single() ? 0 : index * (w + gap + (split() ? 188 + gap : 0));
        boxes[node.id] = { x: x + (delta?.x ?? 0), y: y + (delta?.y ?? 0), width: w, height: h };
        y += h + 12;
      }
      height = Math.max(height, y);
    }
    if (split()) {
      let bottom = 0;
      for (const link of links) {
        const id = layerId(link.id), editor = boxes[link.id];
        const delta = offsets()[id];
        const h = heights()[id] ?? 96;
        const y = Math.max(bottom, editor.y + (editor.height - h) / 2);
        boxes[id] = { x: w + gap + (delta?.x ?? 0), y: y + (delta?.y ?? 0), width: 188, height: h };
        bottom = y + h + 12;
      }
      height = Math.max(height, bottom);
    }
    return { boxes, height: Math.max(0, height - 12), width: canvas() ? w * 2 + gap + (split() ? 188 + gap : 0) : width() };
  });
  const box = (id: string) => layout().boxes[id] ?? { x: 0, y: 0, width: 0, height: 0 };
  const edges = computed(() => {
    const lines: Edge[] = [];
    if (single()) return lines;
    links.forEach((node, i) => {
      const target = node.target!;
      if (!heights()[target] || !heights()[node.id]) return;
      const parent = box(target);
      const pin = node.pin?.box();
      if (!parent || (node.pin && !pin)) return;
      const source = pin ? { ...pin, x: parent.x + pin.x, y: parent.y + pin.y } : parent;
      const path = split() ? [source, box(layerId(node.id)), box(node.id)] : [source, box(node.id)];
      for (let j = 1; j < path.length; ++j) {
        const line = connect(node.id, path[j - 1], path[j], accent(i));
        if (!line) continue;
        // Carry the line out of the preview first so it cannot cross controls below it.
        if (j === 1 && line.horizontal && pin) {
          if (node.lowerPort) line.from.y = source.y + source.height;
          const exit = line.to.x > line.from.x ? parent.x + parent.width : parent.x;
          if ((exit - line.from.x) * (line.to.x - exit) >= 0) line.exitX = exit;
        }
        lines.push(line);
      }
    });
    return lines;
  });
  const camera = computed(() => manualCamera() ?? fitScene(Object.values(layout().boxes), width(), viewport()));
  const fit = () => manualCamera.set(null);
  const screen = (p: Point): Point => canvas()
    ? { x: camera().x + p.x * camera().scale, y: camera().y + p.y * camera().scale }
    : p;
  const screenEdges = computed(() => edges().map(e => ({ ...e, from: screen(e.from), to: screen(e.to),
    exitX: e.exitX === undefined ? undefined : screen({x: e.exitX, y: 0}).x })));
  const zoom = (factor: number, center: Point = {x: width() / 2, y: viewport() / 2}) => {
    if (!Number.isFinite(factor) || factor <= 0 || factor === 1) return;
    const prev = camera();
    const scale = Math.min(2.5, Math.max(0.1, prev.scale * factor));
    const adjust = (pos: number, center: number) => center + (pos - center) * scale / prev.scale;
    manualCamera.set({ scale, x: adjust(prev.x, center.x), y: adjust(prev.y, center.y) });
  };
  let start: Point = { x: 0, y: 0 }, origin = start;
  const drag = (id: string) => ({
    focusable: true,
    captureKeys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
    onKeyDown: (e: { key: string }) => {
      if (!canvas() || !e.key.startsWith("Arrow")) return;
      if (!manualCamera()) manualCamera.set(camera());
      const step = id ? 12 / camera().scale : 12;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      if (id) offsets.update(all => ({ ...all, [id]: { x: (all[id]?.x ?? 0) + dx, y: (all[id]?.y ?? 0) + dy } }));
      else manualCamera.set({ ...camera(), x: camera().x + dx, y: camera().y + dy });
    },
    onStartShouldSetResponder: () => canvas(),
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: { pageX: number; pageY: number }) => {
      origin = { x: e.pageX, y: e.pageY };
      active.set(id);
      start = id ? offsets()[id] ?? { x: 0, y: 0 } : camera();
      return true;
    },
    onResponderMove: (e: { pageX: number; pageY: number }) => {
      if (!manualCamera()) manualCamera.set(camera());
      const scale = id ? camera().scale : 1;
      const next = { x: start.x + (e.pageX - origin.x) / scale, y: start.y + (e.pageY - origin.y) / scale };
      if (id) offsets.update(all => ({ ...all, [id]: next }));
      else manualCamera.set({ ...next, scale: camera().scale });
    },
    onResponderRelease: () => active.set(""),
    onResponderTerminate: () => active.set(""),
  });
  const toolbar = () => (
    <View class="flex-row flex-wrap items-center gap-[6px]">
      <Button testID="stage-zoom-out" size="extraSmall" variant="tonal" label="−" accessibilityLabel={tr("board.zoomOut")} onPress={() => zoom(0.8)} />
      <Text testID="stage-scale" style={{ color: c().onSurface }}>{Math.round(camera().scale * 100)}%</Text>
      <Button testID="stage-zoom-in" size="extraSmall" variant="tonal" label="+" accessibilityLabel={tr("board.zoomIn")} onPress={() => zoom(1.25)} />
      <Button testID="stage-fit" size="extraSmall" variant="tonal" label={tr("board.fit")} onPress={() => { fit(); }} />
      <Button testID="stage-layers" size="extraSmall" variant={layers() ? "filled" : "tonal"}
        label={tr("board.layers")} onPress={() => { layers.update(v => !v); fit(); }} />
      <Button testID="stage-reset" size="extraSmall" variant="outlined" label={tr("board.reset")}
        onPress={() => { offsets.set({}); layers.set(false); fit(); }} />
    </View>
  );
  const focus = (boxes: Box[]) => {
    manualCamera.set(fitScene(boxes, width(), viewport()));
  };
  const handles = new Map<string, ViewRef>();
  const nodeView = (node: StageNode) => {
    const related = links.filter(n => n.id === node.id || n.target === node.id);
    const title = () => node.title ?? tr("board." + (left.includes(node) ? "stage" : "controls"));
    const pins = links.filter(n => n.target === node.id && n.pin);
    return (
      <View testID={"stage-node-" + node.id}
        onMouseEnter={() => hovered.set(node.id)}
        onMouseLeave={() => { if (hovered() === node.id) hovered.set(""); }}
        onFocusIn={() => hovered.set(node.id)}
        onFocusOut={() => hovered.set("")}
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
        style={{ position: "absolute", left: screen(box(node.id)).x, top: screen(box(node.id)).y,
          width: box(node.id).width, transformOrigin: "0% 0%",
          transform: [{scale: canvas() ? camera().scale : 1}],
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
            {related.map(n => <Button testID={"stage-link-" + node.id + "-" + n.id} variant="tonal" size="extraSmall" label={String(links.indexOf(n) + 1)}
              onPress={() => handles.get(n.id === node.id ? n.target! : n.id)?.reveal({ vertical: "nearest" })} />)}
          </View>
        ) : null}
        {node.content}
        {!single() ? related.map(n => {
          const rect = n.target === node.id ? n.pin?.box() : null;
          if (n.target === node.id && !rect && related.length > 1) return null;
          return <View style={{ position: "absolute", pointerEvents: "none",
            ...(rect ? { left: rect.x, top: rect.y, width: rect.width, height: rect.height }
              : { top: 0, bottom: 0, left: 0, right: 0 }),
            borderWidth: highlight(n.id) ? 2 : 1, borderRadius: rect ? 6 : 16,
            borderColor: accent(links.indexOf(n)), opacity: highlight(n.id) ? 1 : 0.55 }} />;
        }) : null}
      </View>
    );
  };

  const fragment = (link: StageNode) => {
    const target = link.pin?.box();
    const frame = link.fragment ? link.fragment.frame.box() : target;
    const render = link.fragment?.render ?? link.pin?.copy;
    if (!render || !frame || !target || target.width <= 0 || target.height <= 0) return null;
    const scale = Math.min(1, 162 / target.width, 128 / target.height);
    return <View testID={"stage-fragment-" + link.id} style={{ pointerEvents: "none",
      width: target.width * scale, height: target.height * scale, overflow: "hidden", alignSelf: "center" }}>
      <View style={{ position: "absolute", left: (frame.x - target.x) * scale, top: (frame.y - target.y) * scale,
        width: frame.width, height: frame.height, transformOrigin: "0% 0%", transform: [{scale}] }}>
        {render()}
      </View>
    </View>;
  };
  const layerView = (link: StageNode, i: number) => nodeView({
    id: layerId(link.id),
    title: link.title ?? tr("board.controls") + " " + (i + 1),
    content: <View role="button" testID={"stage-layer-focus-" + link.id}
      onPress={() => focus([box(link.target!), box(layerId(link.id)), box(link.id)])}
      style={{ padding: 12, rowGap: 4, borderRadius: 12, borderWidth: 1, borderColor: accent(i), backgroundColor: c().surfaceContainer }}>
      {fragment(link)}
      <Text style={{ color: accent(i), fontSize: 12, fontWeight: "700" }}>{link.layer?.() ?? link.title ?? tr("board.stage")}</Text>
      <Text style={{ color: c().onSurfaceVariant, fontSize: 11 }}>
        {link.pin && !link.pin.box() ? "—" : Math.round((link.pin?.box() ?? box(link.target!)).width) + " × " +
          Math.round((link.pin?.box() ?? box(link.target!)).height)}
      </Text>
    </View>,
  });
  return (
    <View testID={"settings-stage-" + props.mode() + "-" + variant} style={{ width: "100%", rowGap: 8 }}
      onLayout={e => { if (e.bounds.size.width > 0) width.set(e.bounds.size.width); }}>
      {workspace && (props.mode() === "list" || (!canvas() && state.editing())) ? workspace.board({ section: variant, nodes }) : <>
      {canvas() ? toolbar() : null}
      <View testID="stage-viewport"
        onWheel={canvas() ? e => {
          const unit = e.deltaMode === "lines" ? 32 : 1;
          if (e.modifiers.control || e.modifiers.platform) {
            zoom(Math.exp(-e.delta.y * unit / 280), e.position);
          } else {
            const {x, y, scale} = camera();
            manualCamera.set({x: x - e.delta.x * unit, y: y - e.delta.y * unit, scale});
          }
        } : undefined}
        onPinch={canvas() ? e => zoom(1 + e.delta, e.position) : undefined}
        onPinchEnd={canvas() ? e => zoom(e.scale) : undefined}
        style={{ height: canvas() ? viewport() : layout().height, overflow: "hidden", position: "relative",
        backgroundColor: canvas() ? c().surfaceContainerLow : undefined, borderRadius: canvas() ? 18 : 0 }}>
        {canvas() ? <Canvas class="absolute inset-0" style={{ pointerEvents: "none", opacity: 0.3 }}
          draw={(cx, size) => {
            const { x, y, scale } = camera();
            const pitch = 24 * scale * Math.max(1, Math.ceil(0.55 / scale));
            cx.fillStyle = c().outlineVariant;
            cx.beginPath();
            for (let i = x % pitch; i < size.width; i += pitch) {
              for (let j = y % pitch; j < size.height; j += pitch) {
                cx.moveTo(i + 1.1, j);
                cx.arc(i, j, 1.1, 0, Math.PI * 2);
              }
            }
            cx.fill();
          }} /> : null}
        {canvas() ? <View class="absolute inset-0" testID="stage-pan" accessibilityLabel={tr("board.pan")} {...drag("")} /> : null}
        {/* Keep each native node at its actual screen origin so compact
            viewports do not clip controls against a full-size world frame. */}
        <View class="absolute inset-0" style={{pointerEvents: "box-none"}}>
          {split() ? links.map(layerView) : null}
          {nodes.map(nodeView)}
        </View>
        {!single() ? <SettingsStageLeaderLines edges={screenEdges} /> : null}
      </View>
      {canvas() && layers() ? (
        <View class="flex-row flex-wrap gap-[6px]">
          {links.length ? <Button testID="stage-focus-layers" size="extraSmall" variant="tonal" label={tr("board.focusLayers")}
            onPress={() => focus(links.map(n => box(layerId(n.id))))} /> : null}
          {nodes.map((n, i) => <Button testID={"stage-focus-" + n.id} size="extraSmall" variant="tonal"
            label={String(i + 1) + " · " + (n.title ?? tr(left.includes(n) ? "board.stage" : "board.controls"))}
            onPress={() => focus([box(n.id)])} />)}
        </View>
      ) : null}
      </>}
    </View>
  );
}

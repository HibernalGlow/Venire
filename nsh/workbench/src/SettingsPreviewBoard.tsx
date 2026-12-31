import { Scroll, signal, Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { StageWorkspace, type StageNode } from "../../packages/venire-ui/src/components/settings/SettingsLiveScene";
import { createWidgetPlacement } from "../../packages/venire-ui/src/components/widget_board";
import { FreyaWidgetBoard } from "./FreyaWidgetBoard";

const STAGE = "__venire_preview_stage__";

/** The board owns positions only. The same editors are mounted in every mode. */
export function SettingsPreviewBoard(props: { section: string; nodes: StageNode[] }) {
  const state = StageWorkspace()?.state(props.section);
  const measured = signal<Record<string, number>>({});
  const measure = (id: string, height: number) => {
    if (height > 0 && measured()[id] !== Math.ceil(height)) {
      measured.update(prev => ({ ...prev, [id]: Math.ceil(height) }));
    }
  };
  const lookup = new Map(props.nodes.map(n => [n.id === "stage" ? STAGE : n.id, n]));
  const defaults = Array.from(lookup.keys(), id => createWidgetPlacement({
    id, span: { cols: 2, rows: id === STAGE ? 6 : 2 },
    chromeMode: "ambient", surfaceStyle: "transparent",
  }));
  return <FreyaWidgetBoard boardKey={"settings.preview." + props.section}
    editing={state?.editing} toggleEditing={() => state?.editing.update(value => !value)}
    title={tr("board.detail")} cellHeight={50} defaults={defaults}
    fittedHeight={item => item.span.rows === defaults.find(d => d.id === item.id)?.span.rows
      ? measured()[item.id] : undefined}
    titleFor={id => lookup.get(id)?.title ?? tr(id === STAGE ? "board.stage" : "board.controls")}
    render={scope => <Scroll class="flex-1">
      <View testID={"stage-node-" + lookup.get(scope.id)?.id}
        onLayout={e => measure(scope.id, e.bounds.size.height)}>
        {lookup.get(scope.id)?.content ?? <Text>{tr("board.unavailable")} · {scope.id}</Text>}
      </View>
    </Scroll>} />;
}

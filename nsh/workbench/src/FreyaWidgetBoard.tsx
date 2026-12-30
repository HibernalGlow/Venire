import { BoardSettings, SettingWidget, WidgetPicker } from "./SettingWidgets";
import { signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import {
  VenireWidgetBoard, VenireWidgetBoardHeader, VenireWidgetCardShell,
  type VenireWidgetPlacement, type VenireWidgetScope,
} from "../../packages/venire-ui/src/components/widget_board";
import { VENIRE_WIDGET_CONTAINER_POOL, useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useWidgetBoard, type BoardTransport } from "./widgetBoardBridge";

export function FreyaWidgetBoard(props: {
  boardKey: string;
  defaults: readonly VenireWidgetPlacement[];
  title?: string;
  editing?: () => boolean;
  toggleEditing?: () => void;
  titleFor?: (id: string) => string;
  cellHeight?: number;
  fixedCells?: boolean;
  fittedHeight?: (item: VenireWidgetPlacement) => number | undefined;
  transport?: BoardTransport;
  render: (scope: VenireWidgetScope) => JSX.Element;
}) {
  const store = BoardSettings();
  const pageTop = props.boardKey.startsWith("pageTop.");
  const pinnable = pageTop || props.boardKey === "me";
  const theme = useVenireExpressiveTheme();
  const port = useWidgetBoard(props.boardKey, props.defaults, props.transport);
  const localEdit = signal(false);
  const editing = () => props.editing?.() ?? localEdit();
  const toggle = () => !port.view() ? undefined : props.toggleEditing ? props.toggleEditing() : localEdit.update(v => !v);
  const title = (id: string) => props.titleFor?.(id) ?? tr("board." + id);
  return (
    <View style={{ width: "100%", rowGap: 8 }}>
      {port.error() ? (
        <View class="flex-row items-center gap-[8px]">
          <Text style={{ flex: 1, color: theme().colors.error }}>{tr("board.error")} · {port.error()}</Text>
          <Button testID="layout-retry" size="small" variant="tonal" label={tr("board.retry")} onPress={port.retry} />
        </View>
      ) : null}
      {port.view() && (editing() || !props.editing) ? (
        <VenireWidgetBoardHeader title={props.title ?? tr("board." + props.boardKey)}
          isEditing={editing()} onToggleEditing={toggle}
          onShuffleShapes={editing() ? () => port.dispatch({ op: "shuffle", seed: Date.now() >>> 0, tokens: VENIRE_WIDGET_CONTAINER_POOL }) : undefined}
          onResetBoard={() => port.dispatch({ op: "reset" })} />
      ) : null}
      {pinnable && store && editing() && port.view() ? <WidgetPicker port={port} /> : null}
      <VenireWidgetBoard slotKeyPrefix={props.boardKey + "_slot_"}
        port={port} placements={port.view()?.items ?? props.defaults}
        isEditing={Boolean(port.view()) && editing()} onToggleEditing={toggle}
        minCellHeight={props.cellHeight} baseCellHeight={props.cellHeight}
        maxCellHeight={props.fixedCells || props.fittedHeight ? props.cellHeight : undefined}
        spacing={props.fixedCells || props.fittedHeight ? 8 : undefined} fittedHeight={props.fittedHeight}
        canRemoveCard={id => id !== "__venire_preview_stage__"}
        titleResolver={title}
        renderItem={(scope, controls) => (
          <VenireWidgetCardShell title={title(scope.id)} seedKey={scope.id}
            testID={"widget-content-" + scope.id}
            widthDp={scope.widthDp} heightDp={scope.heightDp} padding={0}
            isEditing={scope.isEditing} editControls={controls}
            surfaceStyle={pinnable && scope.presentation === "native" ? "transparent" : scope.surfaceStyle}
            chromeMode={pinnable && scope.presentation === "native" ? "ambient" : scope.chromeMode}
            shapeToken={scope.shapeToken}>
            <View style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>{pinnable && store && (scope.id.startsWith("setting:") || scope.id.startsWith("settings:"))
              ? <SettingWidget id={scope.id} store={store} native={scope.presentation === "native"} /> : props.render(scope)}</View>
          </VenireWidgetCardShell>
        )} />
    </View>
  );
}

export function PageTopBoard(props: { page: "discover" | "search" | "following" | "library" }) {
  if (!BoardSettings()) return null;
  const edit = signal(false);
  return <View style={{ paddingHorizontal: 12 }}>
    {!edit() ? <View style={{ alignSelf: "flex-end" }}>
      <Button size="extraSmall" variant="text" label={tr("board.pageTop")} testID={"edit-top-" + props.page} onPress={() => edit.set(true)} />
    </View> : null}
    <FreyaWidgetBoard boardKey={"pageTop." + props.page} defaults={[]} title={tr("board.pageTop")}
      editing={edit} toggleEditing={() => edit.update(v => !v)}
      render={scope => <Text>{tr("board.unavailable")} · {scope.id}</Text>} />
  </View>;
}

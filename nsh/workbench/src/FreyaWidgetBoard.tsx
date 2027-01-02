import { BoardSettings, SettingWidget, WidgetPicker } from "./SettingWidgets";
import { signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import {
  VenireWidgetBoard, VenireWidgetBoardHeader, VenireWidgetCardShell,
  type VenireWidgetPlacement, type VenireWidgetScope, type WidgetAccentRole,
} from "../../packages/venire-ui/src/components/widget_board";
import { VENIRE_WIDGET_CONTAINER_POOL, useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useWidgetBoard, type BoardTransport } from "./widgetBoardBridge";

export interface FreyaWidgetShellMeta {
  readonly title?: string;
  readonly subtitle?: string;
  readonly icon?: string;
  readonly badgeText?: string;
  readonly accentRole?: WidgetAccentRole;
  readonly padding?: number;
  readonly expandBody?: boolean;
}

export function FreyaWidgetBoard(props: {
  boardKey: string;
  defaults: readonly VenireWidgetPlacement[];
  title?: string;
  editBannerText?: string;
  editing?: () => boolean;
  toggleEditing?: () => void;
  titleFor?: (id: string) => string;
  cellHeight?: number;
  fixedCells?: boolean;
  flexibleHeight?: boolean;
  hideHeader?: boolean;
  alwaysShowHeader?: boolean;
  shellMeta?: (scope: VenireWidgetScope) => FreyaWidgetShellMeta | undefined;
  fittedHeight?: (item: VenireWidgetPlacement) => number | undefined;
  transport?: BoardTransport;
  port?: ReturnType<typeof useWidgetBoard>;
  selfShelled?: (id: string) => boolean;
  render: (scope: VenireWidgetScope) => JSX.Element;
}) {
  const store = BoardSettings();
  const pageTop = props.boardKey.startsWith("pageTop.");
  const pinnable = pageTop || props.boardKey === "me";
  const theme = useVenireExpressiveTheme();
  const port = props.port ?? useWidgetBoard(props.boardKey, props.defaults, props.transport);
  const localEdit = signal(false);
  const editing = () => props.editing?.() ?? localEdit();
  const toggle = () => !port.view() ? undefined : props.toggleEditing ? props.toggleEditing() : localEdit.update(v => !v);
  const title = (id: string) => props.titleFor?.(id) ?? tr("board." + id);
  const items = () => port.view()?.items ?? props.defaults;
  return (
    <>
      {props.editing && !editing() && !port.error() && items().length === 0 ? null : (
        <View style={{ width: "100%", rowGap: 8 }}>
          {port.error() ? (
            <View class="flex-row items-center gap-[8px]">
              <Text style={{ flex: 1, color: theme().colors.error }}>{tr("board.error")} · {port.error()}</Text>
              <Button testID="layout-retry" size="small" variant="tonal" label={tr("board.retry")} onPress={port.retry} />
            </View>
          ) : null}
          {!props.hideHeader && port.view() && (props.alwaysShowHeader || editing() || !props.editing) ? (
            <VenireWidgetBoardHeader title={props.title ?? tr("board." + props.boardKey)}
              editBannerText={props.editBannerText}
              isEditing={editing()} onToggleEditing={toggle}
              onShuffleShapes={editing() || props.alwaysShowHeader ? () => port.dispatch({ op: "shuffle", seed: Date.now() >>> 0, tokens: VENIRE_WIDGET_CONTAINER_POOL }) : undefined}
              onResetBoard={() => port.dispatch({ op: "reset" })} />
          ) : null}
          {pinnable && store && editing() && port.view() ? <WidgetPicker port={port} /> : null}
          <VenireWidgetBoard slotKeyPrefix={props.boardKey + "_slot_"}
            port={port} placements={items()}
            isEditing={Boolean(port.view()) && editing()} onToggleEditing={toggle}
            minCellHeight={props.cellHeight} baseCellHeight={props.cellHeight}
            maxCellHeight={props.fixedCells || props.fittedHeight ? props.cellHeight : undefined}
            flexibleHeight={props.flexibleHeight}
            spacing={props.fixedCells || props.fittedHeight ? 8 : undefined} fittedHeight={props.fittedHeight}
            canRemoveCard={id => id !== "__venire_preview_stage__"}
            titleResolver={title}
            renderItem={(scope, controls) => {
              const isSetting = Boolean(pinnable && store && (scope.id.startsWith("setting:") || scope.id.startsWith("settings:")));
              const selfShelled = !isSetting && Boolean(props.selfShelled?.(scope.id));
              const frameless = selfShelled || (pinnable && scope.presentation === "native");
              const effectiveChrome = frameless ? "ambient" : scope.chromeMode;
              const meta = props.shellMeta?.(scope);
              const expand = meta?.expandBody ?? (props.flexibleHeight ? scope.customHeightDp !== undefined : true);
              const resolvedPadding = meta?.padding !== undefined ? meta.padding : (isSetting && !frameless ? undefined : 0);
              return (
                <VenireWidgetCardShell
                  title={meta?.title ?? title(scope.id)}
                  subtitle={meta?.subtitle}
                  icon={meta?.icon}
                  badgeText={meta?.badgeText}
                  accentRole={meta?.accentRole}
                  seedKey={scope.id}
                  testID={"widget-content-" + scope.id}
                  widthDp={scope.widthDp}
                  heightDp={scope.heightDp}
                  padding={resolvedPadding}
                  expandBody={expand}
                  isEditing={scope.isEditing}
                  editControls={controls}
                  surfaceStyle={frameless ? "transparent" : scope.surfaceStyle}
                  chromeMode={effectiveChrome}
                  shapeToken={scope.shapeToken}
                >
                  <View style={expand ? { flex: 1, minHeight: 0, overflow: "hidden" } : { width: "100%" }}>
                    {isSetting
                      ? <SettingWidget id={scope.id} store={store!} native={scope.presentation === "native"} hasHeader={effectiveChrome !== "ambient"} />
                      : props.render(scope)}
                  </View>
                </VenireWidgetCardShell>
              );
            }} />
        </View>
      )}
    </>
  );
}

export function PageTopBoard(props: {
  page: "discover" | "search" | "following" | "library";
  hideTriggerWhenEmpty?: boolean;
}) {
  if (!BoardSettings()) return null;
  const edit = signal(false);
  const boardKey = "pageTop." + props.page;
  const port = useWidgetBoard(boardKey, []);
  const hasItems = () => (port.view()?.items.length ?? 0) > 0;
  return (
    <>
      {props.hideTriggerWhenEmpty && !edit() && !hasItems() && !port.error() ? null : (
        <View style={{ paddingHorizontal: 12 }}>
          {!edit() ? (
            <View style={{ alignSelf: "flex-end" }}>
              <Button size="extraSmall" variant="text" label={tr("board.pageTop")} testID={"edit-top-" + props.page} onPress={() => edit.set(true)} />
            </View>
          ) : null}
          <FreyaWidgetBoard boardKey={boardKey} defaults={[]} title={tr("board.pageTop")}
            editing={edit} toggleEditing={() => edit.update(v => !v)}
            port={port}
            render={scope => <Text>{tr("board.unavailable")} · {scope.id}</Text>} />
        </View>
      )}
    </>
  );
}

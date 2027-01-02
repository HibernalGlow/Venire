/**
 * Unified Venire Widget Board (header + edit controls + responsive 2/4-col canvas
 * + undo history + hidden restore bar + integrated Layer 3 Inspector).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_grid/lib/src/venire_widget_board.dart`
 */

import type { BoardPort } from "./board_port";
import { tr } from "../../i18n/nsh_i18n";
import { computed, signal, Text, View, type JSX } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Button, Chip, Icon, IconButton } from "nsh-m3";
import {
  APPS,
  ARROW_BACK as ARROW_DOWNWARD,
  CHEVRON_RIGHT as ARROW_UPWARD,
  CHECK,
  CLOSE,
  EDIT,
  AUTO_AWESOME as PALETTE,
  REFRESH as RESTART_ALT,
  REFRESH as SHUFFLE,
  REFRESH as UNDO,
} from "nsh-m3/icons/rounded";
import {
  configureVenireLayoutSpring,
  useVenireExpressiveTheme,
  useVenireMotion,
} from "../expressive";
import {
  BoardEditHistory,
  buildBoardSlots,
  cycleWidgetSpan,
  DEFAULT_WIDGET_CYCLE_SPANS,
  isDynamicWidgetId,
  moveWidgetPlacement,
  removeWidgetPlacement,
  restoreWidgetPlacement,
  stackWidgets,
  unstackWidget,
  updateSinglePlacement,
  type BoardSlot,
} from "./board_state";
import { packWidgetSlots } from "./grid_layout";
import {
  VenireWidgetInspectContext,
  VenireWidgetShapeSeedContext,
} from "./VenireWidgetCardShell";
import { VenireWidgetInspector, type VenireStackCandidate } from "./VenireWidgetInspector";
import { VenireWidgetStack } from "./VenireWidgetStack";
import {
  availableSpansForColumns,
  createWidgetScope,
  placementsEqual,
  resolveResponsiveBoardMetrics,
  type VenireWidgetPlacement,
  type VenireWidgetScope,
  type WidgetSpan,
} from "./widget_contract";

const STACK_NAV_RESERVE_HEIGHT = 36;

export interface HiddenWidgetEntry {
  readonly id: string;
  readonly title: string;
}

export interface VenireWidgetEditControlsProps {
  readonly widgetId?: string;
  readonly compact?: boolean;
  readonly colSpan: number;
  readonly rowSpan: number;
  readonly customHeightDp?: number;
  readonly onMoveUp: () => void;
  readonly onMoveDown: () => void;
  readonly onCycleSpan: () => void;
  readonly onInspect?: () => void;
  readonly onRemove?: () => void;
  readonly moveUpTooltip?: string;
  readonly moveDownTooltip?: string;
  readonly removeTooltip?: string;
}

export function VenireWidgetEditControls(props: VenireWidgetEditControlsProps) {
  const theme = useVenireExpressiveTheme();
  const sizeLabel = () =>
    props.customHeightDp !== undefined
      ? `${props.colSpan}列·${Math.round(props.customHeightDp)}`
      : `${props.colSpan}×${props.rowSpan}`;
  const idSuffix = () => (props.widgetId ? `-${props.widgetId}` : "");

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: props.compact ? "nowrap" : "wrap",
        alignItems: "center",
        gap: 3,
      }}
    >
      {props.onInspect && props.compact ? (
        <IconButton testID={`widget-inspect${idSuffix()}`} accessibilityLabel={tr("board.inspect")}
          variant="tonal" size="extraSmall" onPress={props.onInspect}>
          <Icon source={PALETTE} size={14} />
        </IconButton>
      ) : props.onInspect ? (
        <BaseButton
          testID={`widget-inspect${idSuffix()}`}
          accessibilityLabel={tr("board.inspect")}
          onPress={props.onInspect}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 3,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: theme().colors.primaryContainer,
          }}
        >
          <Icon source={PALETTE} size={12} color={theme().colors.onPrimaryContainer} />
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: theme().colors.onPrimaryContainer,
            }}
          >
            外观
          </Text>
        </BaseButton>
      ) : null}

      <IconButton
        testID={`widget-move-up${idSuffix()}`}
        accessibilityLabel={props.moveUpTooltip ?? tr("board.earlier")}
        variant="text"
        size="extraSmall"
        onPress={props.onMoveUp}
      >
        <Icon source={ARROW_UPWARD} size={14} />
      </IconButton>

      <IconButton
        testID={`widget-move-down${idSuffix()}`}
        accessibilityLabel={props.moveDownTooltip ?? tr("board.later")}
        variant="text"
        size="extraSmall"
        onPress={props.onMoveDown}
      >
        <Icon source={ARROW_DOWNWARD} size={14} />
      </IconButton>

      {props.compact ? (
        <IconButton testID={`widget-cycle-span${idSuffix()}`} accessibilityLabel={tr("board.cycle") + " " + sizeLabel()}
          variant="tonal" size="extraSmall" onPress={props.onCycleSpan}>
          <Text style={{ fontSize: 10, color: theme().colors.onSecondaryContainer }}>{props.colSpan}×{props.rowSpan}</Text>
        </IconButton>
      ) : <Chip
        testID={`widget-cycle-span${idSuffix()}`}
        variant="assist"
        label={sizeLabel()}
        onPress={props.onCycleSpan}
      />}

      {props.onRemove ? (
        <IconButton
          testID={`widget-remove${idSuffix()}`}
          accessibilityLabel={props.removeTooltip ?? "移除小组件"}
          variant="text"
          size="extraSmall"
          onPress={props.onRemove}
        >
          <Icon source={CLOSE} size={14} color={theme().colors.error} />
        </IconButton>
      ) : null}
    </View>
  );
}

export interface VenireWidgetBoardHeaderProps {
  readonly title: string;
  readonly isEditing: boolean;
  readonly editBannerText?: string;
  readonly onToggleEditing: () => void;
  readonly onResetBoard: () => void;
  readonly onShuffleShapes?: () => void;
  readonly shuffleShapesLabel?: string;
  readonly editLabel?: string;
  readonly doneLabel?: string;
  readonly resetLabel?: string;
}

export function VenireWidgetBoardHeader(props: VenireWidgetBoardHeaderProps) {
  const theme = useVenireExpressiveTheme();
  if (props.isEditing && props.editBannerText) {
    return (
      <View
        testID="widget-board-edit-banner"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 18,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, minWidth: 200 }}>
          <Icon source={APPS} size={16} color={theme().colors.primary} />
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flexShrink: 1,
            }}
          >
            {props.editBannerText}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {props.onShuffleShapes ? (
            <Button
              testID="widget-board-shuffle"
              variant="tonal"
              size="extraSmall"
              label={props.shuffleShapesLabel ?? tr("board.shuffle")}
              leadingIcon={<Icon source={SHUFFLE} size={15} />}
              onPress={props.onShuffleShapes}
            />
          ) : null}
          <Button
            testID="widget-board-reset"
            variant="text"
            size="extraSmall"
            label={props.resetLabel ?? tr("board.reset")}
            onPress={props.onResetBoard}
          />
          <Button
            testID="widget-board-toggle-edit"
            variant="filled"
            size="extraSmall"
            label={props.doneLabel ?? tr("board.done")}
            onPress={props.onToggleEditing}
          />
        </View>
      </View>
    );
  }
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, minWidth: 0 }}>
        <View
          style={{
            width: 4,
            height: 16,
            borderRadius: 999,
            backgroundColor: theme().colors.primary,
          }}
        />
        <Text
          style={{
            fontSize: 16,
            fontWeight: "800",
            color: theme().colors.onSurface,
          }}
        >
          {props.title}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {props.onShuffleShapes ? (
          <Button
            testID="widget-board-shuffle"
            variant="tonal"
            size="extraSmall"
            label={props.shuffleShapesLabel ?? tr("board.shuffle")}
            leadingIcon={<Icon source={SHUFFLE} size={15} />}
            onPress={props.onShuffleShapes}
          />
        ) : null}
        {
          props.isEditing ? (
            <Button
              testID="widget-board-reset"
              variant="outlined"
              size="extraSmall"
              label={props.resetLabel ?? tr("board.reset")}
              leadingIcon={<Icon source={RESTART_ALT} size={15} />}
              onPress={props.onResetBoard}
            />
          ) : null
        }
        <Button
          testID="widget-board-toggle-edit"
          variant={props.isEditing ? "filled" : "tonal"}
          size="extraSmall"
          label={props.isEditing ? (props.doneLabel ?? tr("board.done")) : (props.editLabel ?? tr("board.edit"))}
          leadingIcon={<Icon source={props.isEditing ? CHECK : EDIT} size={15} />}
          onPress={props.onToggleEditing}
        />
      </View>
    </View>
  );
}

interface PositionedBoardSlot {
  readonly slot: BoardSlot;
  readonly col: number;
  readonly row: number;
  readonly colSpan: number;
  readonly rowSpan: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly contentHeight: number;
}

export interface VenireWidgetBoardProps {
  readonly port?: BoardPort;
  readonly slotKeyPrefix: string;
  readonly placements: readonly VenireWidgetPlacement[];
  readonly isEditing: boolean;
  readonly availableWidth?: number;
  readonly preferredColumns?: number;
  readonly baseCellHeight?: number;
  readonly fittedHeight?: (item: VenireWidgetPlacement) => number | undefined;
  readonly spacing?: number;
  readonly cycleSpans?: readonly WidgetSpan[];
  readonly maxHeightSpan?: number;
  readonly minCellHeight?: number;
  readonly maxCellHeight?: number;
  readonly flexibleHeight?: boolean;
  readonly hiddenCards?: readonly HiddenWidgetEntry[];
  readonly removeDeletesPlacement?: boolean;
  readonly shapeShuffleSeed?: number;
  readonly canRemoveCard?: (id: string) => boolean;
  readonly titleResolver?: (id: string) => string;
  readonly onUpdatePlacements?: (next: readonly VenireWidgetPlacement[]) => void;
  readonly onToggleEditing?: () => void;
  readonly onRestoreCard?: (id: string) => void;
  readonly onRemoveCard?: (id: string) => void;
  readonly renderItem: (scope: VenireWidgetScope, editControls: JSX.Element) => JSX.Element;
}

export function VenireWidgetBoard(props: VenireWidgetBoardProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();

  const measuredWidth = signal(0);
  const inspectingId = signal<string | null>(null);
  const stackActiveIndices = signal<Readonly<Record<string, number>>>({});
  const history = new BoardEditHistory<readonly VenireWidgetPlacement[]>(40);
  const historyRev = signal(0);
  let lastPrefix = props.slotKeyPrefix;
  let lastEditing = props.isEditing;

  const ensureHistoryScope = () => {
    if (props.slotKeyPrefix !== lastPrefix || (props.isEditing && !lastEditing)) {
      history.clear();
      lastPrefix = props.slotKeyPrefix;
      historyRev.update((n) => n + 1);
    }
    lastEditing = props.isEditing;
  };

  const cycleSpans = () => props.cycleSpans ?? DEFAULT_WIDGET_CYCLE_SPANS;
  const maxHeightSpan = () => props.maxHeightSpan ?? 6;
  const resolveTitle = (id: string) => props.titleResolver?.(id) ?? id;
  const shapeSeed = computed(() => props.shapeShuffleSeed ?? 0);

  const effectiveWidth = computed(() => {
    const m = measuredWidth();
    if (m > 0) return m;
    return props.availableWidth && props.availableWidth > 0 ? props.availableWidth : 360;
  });

  const metrics = computed(() =>
    resolveResponsiveBoardMetrics({
      availableWidth: effectiveWidth(),
      preferredColumns: props.preferredColumns,
      baseCellHeight: props.baseCellHeight,
      spacing: props.spacing,
      minCellHeight: props.minCellHeight,
      maxCellHeight: props.maxCellHeight,
    }),
  );

  const canUndo = computed(() => {
    if (props.port) return props.isEditing && (props.port.view()?.undo ?? 0) > 0;
    void historyRev();
    if (!props.isEditing || props.slotKeyPrefix !== lastPrefix) return false;
    return history.canUndo;
  });

  const commitLayout = (next: readonly VenireWidgetPlacement[]) => {
    ensureHistoryScope();
    if (placementsEqual(props.placements, next)) return;
    configureVenireLayoutSpring("surfaceCard", motion().tier, motion().systemReducedMotion);
    if (props.isEditing) {
      history.push([...props.placements]);
      historyRev.update((n) => n + 1);
    }
    props.onUpdatePlacements?.(next);
  };

  const handleUndo = () => {
    ensureHistoryScope();
    const prev = history.undo(props.placements);
    if (!prev) return;
    configureVenireLayoutSpring("surfaceCard", motion().tier, motion().systemReducedMotion);
    historyRev.update((n) => n + 1);
    props.onUpdatePlacements?.(prev);
  };

  const canRemove = (id: string) => props.canRemoveCard?.(id) ?? true;
  const deletesOnRemove = (id: string) =>
    Boolean(props.removeDeletesPlacement) || isDynamicWidgetId(id);

  const handleRemove = (id: string) => {
    if (!canRemove(id)) return;
    if (props.port) {
      inspectingId.set(null);
      props.port.dispatch({ op: "remove", id });
      return;
    }
    if (props.onRemoveCard) {
      props.onRemoveCard(id);
      return;
    }
    if (inspectingId() === id) inspectingId.set(null);
    commitLayout(removeWidgetPlacement(props.placements, id, props.removeDeletesPlacement));
  };

  const handleRestore = (id: string) => {
    if (props.port) return props.port.dispatch({ op: "restore", id });
    if (props.onRestoreCard) {
      props.onRestoreCard(id);
      return;
    }
    commitLayout(restoreWidgetPlacement(props.placements, id));
  };

  const visiblePlacements = computed(() => props.placements.filter((p) => p.visible));

  const hiddenEntries = computed<readonly HiddenWidgetEntry[]>(() => {
    if (props.hiddenCards !== undefined) return props.hiddenCards;
    return props.placements
      .filter((p) => !p.visible)
      .map((p) => ({ id: p.id, title: resolveTitle(p.id) }));
  });

  const slots = computed(() => buildBoardSlots(visiblePlacements()));

  const layout = computed(() => {
    const m = metrics();
    const projected = props.port?.view();
    const packed = projected && (m.columns === 2 ? projected.narrow : projected.wide);
    const curSlots = packed && projected ? packed.map(({ members }) => {
      const group = members.map((index) => projected.items[index]);
      return { slotId: group[0].id, leader: group[0], groupId: group[0].groupId, members: group, isStacked: group.length > 1 };
    }) : slots();
    const pack = packed ? { rects: packed.map((rect, i) => ({ ...rect, id: curSlots[i].slotId })) } : packWidgetSlots(
      curSlots.map((s) => ({ id: s.slotId, span: s.leader.span })),
      m.columns,
      maxHeightSpan(),
    );
    const slotById = new Map(curSlots.map((s) => [s.slotId, s]));
    const colBottoms = new Array<number>(m.columns).fill(0);
    const positioned: PositionedBoardSlot[] = [];

    const orderedRects = [...pack.rects].sort((a, b) =>
      a.row !== b.row ? a.row - b.row : a.col - b.col,
    );

    for (const rect of orderedRects) {
      const slot = slotById.get(rect.id);
      if (!slot) continue;
      const baseline = rect.rowSpan * m.cellHeight + (rect.rowSpan - 1) * m.spacing;
      const fittedHeights = slot.members
        .map((member) => props.fittedHeight?.(member))
        .filter((h): h is number => h !== undefined && h > 0);
      const contentHeight = slot.leader.customHeightDp ?? (
        fittedHeights.length > 0 ? Math.max(...fittedHeights) : baseline
      );
      const totalSlotHeight = slot.isStacked
        ? contentHeight + STACK_NAV_RESERVE_HEIGHT
        : contentHeight;
      const width = rect.colSpan * m.cellWidth + (rect.colSpan - 1) * m.spacing;
      const left = rect.col * (m.cellWidth + m.spacing);

      let maxColBottom = 0;
      for (let c = rect.col; c < Math.min(m.columns, rect.col + rect.colSpan); c++) {
        if (colBottoms[c] > maxColBottom) maxColBottom = colBottoms[c];
      }
      const top = maxColBottom > 0 ? maxColBottom + m.spacing : 0;
      const bottom = top + totalSlotHeight;
      for (let c = rect.col; c < Math.min(m.columns, rect.col + rect.colSpan); c++) {
        colBottoms[c] = bottom;
      }

      positioned.push({
        slot,
        col: rect.col,
        row: rect.row,
        colSpan: rect.colSpan,
        rowSpan: rect.rowSpan,
        left,
        top,
        width,
        height: totalSlotHeight,
        contentHeight,
      });
    }

    let totalHeight = 0;
    for (const b of colBottoms) {
      if (b > totalHeight) totalHeight = b;
    }
    return { positioned, totalHeight };
  });

  const stackCandidates = computed<VenireStackCandidate[]>(() =>
    visiblePlacements().filter(p => p.id !== "__venire_preview_stage__").map((p) => ({
      id: p.id,
      title: resolveTitle(p.id),
      groupId: p.groupId,
    })),
  );

  const inspectingPlacement = computed<VenireWidgetPlacement | null>(() => {

    const id = inspectingId();
    if (!id) return null;
    return props.placements.find((p) => p.id === id) ?? null;
  });

  const inspectingResolvedHeight = computed<number | undefined>(() => {
    const id = inspectingId();
    if (!id) return undefined;
    const hit = layout().positioned.find((entry) =>
      entry.slot.members.some((m) => m.id === id),
    );
    return hit?.contentHeight;
  });

  const drag = signal<{ id: string; x: number; y: number; dx: number; dy: number; resize: boolean } | null>(null);
  const finishDrag = (pos: PositionedBoardSlot) => {
    const d = drag();
    drag.set(null);
    if (!d || d.id !== pos.slot.slotId) return;
    const m = metrics();
    props.port?.dispatch({ op: "gesture", gesture: {
      id: d.id, dx: d.dx, dy: d.dy, resize: d.resize, columns: m.columns, pitch: m.cellWidth + m.spacing,
      frames: layout().positioned.map(({ slot, left, top, width, height, contentHeight }) =>
        ({ id: slot.slotId, left, top, width, height, contentHeight })),
    } });
  };
  const handle = (pos: PositionedBoardSlot, resize: boolean) => (
    <View testID={`widget-${resize ? "resize" : "drag"}-${pos.slot.slotId}`}
      accessibilityLabel={tr(resize ? "board.resize" : "board.drag")}
      style={{ position: "absolute", bottom: 2, left: resize ? undefined : 2, right: resize ? 2 : undefined,
        width: 36, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 16,
        backgroundColor: theme().colors.primaryContainer }}
      onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => { drag.set({ id: pos.slot.slotId, resize, x: e.pageX, y: e.pageY, dx: 0, dy: 0 }); return true; }}
      onResponderMove={(e) => { const d = drag(); if (d) drag.set({ ...d, dx: e.pageX - d.x, dy: e.pageY - d.y }); }}
      onResponderRelease={() => finishDrag(pos)} onResponderTerminate={() => drag.set(null)}>
      <Text style={{ color: theme().colors.onPrimaryContainer }}>{resize ? "↘" : "✥"}</Text>
    </View>
  );
  const offset = (id: string) => drag()?.id === id ? drag() : null;

  const renderMember = (
    pos: PositionedBoardSlot,
    placement: VenireWidgetPlacement,
    stackIndex: number,
    stackCount: number,
  ) => {
    const scope = createWidgetScope({
      id: placement.id,
      effectiveSpan: { cols: pos.colSpan, rows: pos.rowSpan },
      declaredSpan: placement.span,
      widthDp: pos.width,
      heightDp: pos.contentHeight,
      isEditing: props.isEditing,
      surfaceStyle: placement.surfaceStyle,
      chromeMode: placement.chromeMode,
      presentation: placement.presentation,
      shapeToken: placement.shapeToken,
      groupId: placement.groupId,
      customHeightDp: placement.customHeightDp,
      isStacked: stackCount > 1,
      stackIndex,
      stackCount,
    });

    const removable = canRemove(placement.id);
    function move(delta: number) {
      if (props.port) props.port.dispatch({ op: "move", id: placement.id, delta });
      else commitLayout(moveWidgetPlacement(props.placements, placement.id, delta));
    }
    const editControls = (
      <VenireWidgetEditControls
        widgetId={placement.id}
        compact={pos.width < 330 && (placement.chromeMode === "ambient" || placement.presentation === "native")}
        colSpan={pos.colSpan}
        rowSpan={pos.rowSpan}
        customHeightDp={placement.customHeightDp}
        removeTooltip={deletesOnRemove(placement.id) ? "删除小组件" : "隐藏小组件"}
        onInspect={() => inspectingId.set(placement.id)}
        onMoveUp={() => move(-1)}
        onMoveDown={() => move(1)}
        onCycleSpan={() => {
          const columns = metrics().columns;
          if (props.port) {
            props.port.dispatch({ op: "cycle", id: placement.id, columns,
              spans: props.cycleSpans?.map(({ cols, rows }): [number, number] => [cols, rows]) });
            return;
          }
          const next = cycleWidgetSpan([placement], placement.id, availableSpansForColumns(cycleSpans(), columns))[0];
          commitLayout(updateSinglePlacement(props.placements, next));
        }}
        onRemove={removable ? () => handleRemove(placement.id) : undefined}
      />
    );

    return (
      <VenireWidgetInspectContext.Provider value={() => inspectingId.set(placement.id)}>
        {props.renderItem(scope, editControls)}
      </VenireWidgetInspectContext.Provider>
    );
  };

  return (
    <VenireWidgetShapeSeedContext.Provider value={shapeSeed}>
      <View
        testID={`widget-board-${props.slotKeyPrefix}`}
        style={{ width: "100%", flexDirection: "column", gap: 10 }}
        onLayout={(e) => {
          const w = e.bounds.size.width;
          if (Number.isFinite(w) && w > 0 && Math.abs(w - measuredWidth()) > 1) {
            measuredWidth.set(w);
          }
        }}
      >
        {/* Edit undo bar */}
        {
          canUndo() || (props.isEditing && (props.port?.view()?.redo ?? 0) > 0) ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
                {tr("board.history", { count: props.port?.view()?.undo ?? history.size })}
              </Text>
              <Button
                testID="widget-board-undo"
                variant="tonal"
                size="extraSmall"
                label={tr("board.undo")}
                leadingIcon={<Icon source={UNDO} size={14} />}
                disabled={!canUndo()}
                onPress={() => props.port ? props.port.dispatch({ op: "undo" }) : handleUndo()}
              />
              {props.port ? <Button testID="widget-board-redo" size="extraSmall" variant="tonal"
                label={tr("board.redo")} disabled={!props.port.view()?.redo}
                onPress={() => props.port?.dispatch({ op: "redo" })} /> : null}
            </View>
          ) : null
        }

        {/* Flexible content-hugging bands (Flutter PtiloSearchSuperBoard parity) vs fixed grid canvas */}
        {props.flexibleHeight ? (
          <View style={{ width: "100%", flexDirection: "column", gap: metrics().spacing }}>
            {(() => {
              const _editing = props.isEditing;
              const _prefix = props.slotKeyPrefix;
              const _indices = stackActiveIndices();
              const m = metrics();
              const bands: PositionedBoardSlot[][] = [];
              const rowMap = new Map<number, PositionedBoardSlot[]>();
              for (const pos of layout().positioned) {
                let band = rowMap.get(pos.row);
                if (!band) {
                  band = [];
                  rowMap.set(pos.row, band);
                  bands.push(band);
                }
                band.push(pos);
              }
              return bands.map((band) => {
                const totalCols = band.reduce((sum, p) => sum + p.colSpan, 0);
                const fillsRow = totalCols >= m.columns;
                return (
                  <View
                    style={{
                      width: "100%",
                      flexDirection: "row",
                      alignItems: "flex-start",
                      gap: m.spacing,
                    }}
                  >
                    {band.map((pos) => {
                      const stackKey = pos.slot.groupId ?? pos.slot.slotId;
                      const fixedH = pos.slot.leader.customHeightDp !== undefined
                        ? (pos.slot.isStacked
                            ? pos.slot.leader.customHeightDp + STACK_NAV_RESERVE_HEIGHT
                            : pos.slot.leader.customHeightDp)
                        : undefined;
                      return (
                        <View
                          testID={`${_prefix}${pos.slot.slotId}`}
                          style={{
                            position: "relative",
                            flexGrow: fillsRow ? pos.colSpan : 0,
                            flexShrink: fillsRow ? 1 : 0,
                            flexBasis: fillsRow ? 0 : undefined,
                            width: fillsRow ? undefined : Math.max(80, pos.width),
                            minWidth: 0,
                            height: fixedH,
                          }}
                        >
                          {pos.slot.isStacked ? (
                            <VenireWidgetStack
                              stackId={stackKey}
                              activeIndex={_indices[stackKey] ?? 0}
                              onActiveIndexChanged={(idx) =>
                                stackActiveIndices.update((prev) => ({ ...prev, [stackKey]: idx }))
                              }
                              isEditing={_editing}
                              expandContent={fixedH !== undefined}
                              entries={pos.slot.members.map((member, idx) => ({
                                id: member.id,
                                title: resolveTitle(member.id),
                                child: () => renderMember(pos, member, idx, pos.slot.members.length),
                              }))}
                            />
                          ) : (
                            renderMember(pos, pos.slot.leader, 0, 1)
                          )}
                          {_editing && props.port ? handle(pos, false) : null}
                          {_editing && props.port ? handle(pos, true) : null}
                        </View>
                      );
                    })}
                  </View>
                );
              });
            })()}
          </View>
        ) : (
          <View
            style={{
              position: "relative",
              width: "100%",
              height: Math.max(0, layout().totalHeight),
            }}
          >
            {(() => {
              const _editing = props.isEditing;
              const _prefix = props.slotKeyPrefix;
              const _indices = stackActiveIndices();
              void _editing;
              return layout().positioned.map((pos) => {
                const stackKey = pos.slot.groupId ?? pos.slot.slotId;
                return (
                  <View
                    testID={`${_prefix}${pos.slot.slotId}`}
                    style={{
                      position: "absolute",
                      left: pos.left + (!offset(pos.slot.slotId)?.resize ? offset(pos.slot.slotId)?.dx ?? 0 : 0),
                      top: pos.top + (!offset(pos.slot.slotId)?.resize ? offset(pos.slot.slotId)?.dy ?? 0 : 0),
                      width: Math.max(80, pos.width + (offset(pos.slot.slotId)?.resize ? offset(pos.slot.slotId)?.dx ?? 0 : 0)),
                      height: Math.max(96, pos.height + (offset(pos.slot.slotId)?.resize ? offset(pos.slot.slotId)?.dy ?? 0 : 0)),
                      zIndex: offset(pos.slot.slotId) ? 2 : 0,
                    }}
                  >
                    {pos.slot.isStacked ? (
                      <VenireWidgetStack
                        stackId={stackKey}
                        activeIndex={_indices[stackKey] ?? 0}
                        onActiveIndexChanged={(idx) =>
                          stackActiveIndices.update((prev) => ({ ...prev, [stackKey]: idx }))
                        }
                        isEditing={_editing}
                        expandContent={true}
                        entries={pos.slot.members.map((member, idx) => ({
                          id: member.id,
                          title: resolveTitle(member.id),
                          child: () => renderMember(pos, member, idx, pos.slot.members.length),
                        }))}
                      />
                    ) : (
                      renderMember(pos, pos.slot.leader, 0, 1)
                    )}
                    {_editing && props.port ? handle(pos, false) : null}
                    {_editing && props.port ? handle(pos, true) : null}
                  </View>
                );
              });
            })()}
          </View>
        )}

        {/* Hidden widgets restore bar */}
        {
          hiddenEntries().length > 0 && (props.isEditing || props.hiddenCards !== undefined) ? (
            <View
              testID="widget-board-hidden-restore-bar"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 6,
                padding: 10,
                borderRadius: 16,
                backgroundColor: theme().colors.surfaceContainerLow,
                borderWidth: 1,
                borderColor: theme().colors.outlineVariant,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
                {tr("board.hidden")}
              </Text>
              {hiddenEntries().map((entry) => (
                <Chip
                  testID={`widget-restore-${entry.id}`}
                  variant="assist"
                  label={tr("board.restore", { name: entry.title })}
                  onPress={() => handleRestore(entry.id)}
                />
              ))}
            </View>
          ) : null
        }

        {/* Integrated Layer 3 Contextual Inspector (kept mounted across edits to avoid flicker) */}
        <VenireWidgetInspector
          open={inspectingPlacement() !== null}
          title={inspectingId() ? resolveTitle(inspectingId()!) : ""}
          placement={inspectingPlacement()}
          viewportWidth={effectiveWidth()}
          maxColumns={metrics().columns}
          maxRows={maxHeightSpan()}
          currentResolvedHeightDp={inspectingResolvedHeight()}
          availableSpans={availableSpansForColumns(cycleSpans(), metrics().columns)}
          stackCandidates={inspectingId() === "__venire_preview_stage__" ? [] : stackCandidates()}
          removeLabel={
            inspectingId() && deletesOnRemove(inspectingId()!) ? "删除小组件" : "隐藏小组件"
          }
          onChanged={(updated) =>
            props.port ? props.port.dispatch({ op: "update", item: updated }) : commitLayout(updateSinglePlacement(props.placements, updated))
          }
          onStackWith={(targetId) => {
            const cur = inspectingPlacement();
            if (cur && props.port) props.port.dispatch({ op: "stack", id: cur.id, target: targetId });
            else if (cur) commitLayout(stackWidgets(props.placements, cur.id, targetId));
          }}
          onUnstack={() => {
            const cur = inspectingPlacement();
            if (cur && props.port) props.port.dispatch({ op: "unstack", id: cur.id });
            else if (cur) commitLayout(unstackWidget(props.placements, cur.id));
          }}
          onRemove={
            inspectingId() && canRemove(inspectingId()!)
              ? () => handleRemove(inspectingId()!)
              : undefined
          }
          onClose={() => inspectingId.set(null)}
        />
      </View>
    </VenireWidgetShapeSeedContext.Provider>
  );
}

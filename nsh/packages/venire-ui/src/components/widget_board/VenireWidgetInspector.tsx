/**
 * Layer 3 Contextual Widget Inspector hosted in `nsh-m3` `<Dialog>` (`>=600px`)
 * or `<BottomSheet>` (`<600px`).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_grid/lib/src/venire_widget_inspector.dart`
 */

import { computed, Scroll, Text, View, type JSX } from "nsh";
import { Button as BaseButton } from "nsh/base";
import {
  BottomSheet,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  Dialog,
  Icon,
  Shape,
  Slider,
  type SliderValue,
} from "nsh-m3";
import {
  AUTO_AWESOME as ADD_TO_PHOTOS,
  LAYERS as BORDER_CLEAR,
  APPS as CROP_SQUARE,
  APPS as DASHBOARD,
  CLOSE as DELETE,
  STAR as INTERESTS,
  LAYERS,
  LAYERS as LAYERS_CLEAR,
  LAYERS as LIST,
  TUNE as OPACITY,
  AUTO_AWESOME as PALETTE,
  REFRESH as SHUFFLE,
  TUNE,
  LAYERS as VIEW_AGENDA,
  CLOSE as VISIBILITY_OFF,
} from "nsh-m3/icons/rounded";
import {
  isRandomShapeToken,
  labelForShapeToken,
  useVenireExpressiveTheme,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_RANDOM_SHAPE_TOKEN,
} from "../expressive";
import {
  formatWidgetSpan,
  updatePlacement,
  type VenireWidgetPlacement,
  type WidgetChromeMode,
  type WidgetPresentation,
  type WidgetSpan,
  type WidgetSurfaceStyle,
} from "./widget_contract";

export interface VenireStackCandidate {
  readonly id: string;
  readonly title: string;
  readonly groupId?: string;
}

export interface VenireWidgetInspectorProps {
  readonly open: boolean;
  readonly title: string;
  readonly placement: VenireWidgetPlacement | null;
  readonly availableSpans: readonly WidgetSpan[];
  readonly maxColumns?: number;
  readonly maxRows?: number;
  readonly viewportWidth?: number;
  readonly currentResolvedHeightDp?: number;
  readonly stackCandidates?: readonly VenireStackCandidate[];
  readonly removeLabel?: string;
  readonly onChanged: (next: VenireWidgetPlacement) => void;
  readonly onStackWith?: (targetId: string) => void;
  readonly onUnstack?: () => void;
  readonly onRemove?: () => void;
  readonly onClose: () => void;
}

const SURFACE_OPTIONS: readonly {
  readonly style: WidgetSurfaceStyle;
  readonly label: string;
  readonly icon: string;
}[] = [
  { style: "card", label: "卡片", icon: CROP_SQUARE },
  { style: "tinted", label: "柔和色调", icon: PALETTE },
  { style: "borderless", label: "无边框", icon: BORDER_CLEAR },
  { style: "transparent", label: "透明", icon: OPACITY },
  { style: "expressiveShape", label: "异形", icon: INTERESTS },
];

function SectionLabel(props: { text: string; color: string }) {
  return (
    <Text
      style={{
        fontSize: 12,
        fontWeight: "700",
        color: props.color,
      }}
    >
      {props.text}
    </Text>
  );
}

function ShapeChipButton(props: {
  selected: boolean;
  label: string;
  leading: JSX.Element;
  testID: string;
  onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <BaseButton
      testID={props.testID}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
        backgroundColor: props.selected
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainerHigh,
        borderWidth: props.selected ? 1.5 : 0,
        borderColor: props.selected ? theme().colors.primary : "transparent",
      }}
    >
      {props.leading}
      <Text
        class="line-clamp-1"
        style={{
          fontSize: 12,
          fontWeight: props.selected ? "700" : "500",
          color: props.selected ? theme().colors.onPrimaryContainer : theme().colors.onSurface,
        }}
      >
        {props.label}
      </Text>
    </BaseButton>
  );
}

function InspectorBody(props: {
  readonly placement: VenireWidgetPlacement;
  readonly title: string;
  readonly availableSpans: readonly WidgetSpan[];
  readonly maxColumns: number;
  readonly maxRows: number;
  readonly currentResolvedHeightDp?: number;
  readonly stackCandidates: readonly VenireStackCandidate[];
  readonly removeLabel: string;
  readonly onChanged: (next: VenireWidgetPlacement) => void;
  readonly onStackWith?: (targetId: string) => void;
  readonly onUnstack?: () => void;
  readonly onRemove?: () => void;
  readonly onClose: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const current = () => props.placement;
  const maxCols = () => Math.min(4, Math.max(1, props.maxColumns));
  const maxRows = () => Math.min(6, Math.max(1, props.maxRows));
  const hasCustomHeight = () => current().customHeightDp !== undefined;
  const sliderHeight = computed(() =>
    Math.min(564, Math.max(108, current().customHeightDp ?? props.currentResolvedHeightDp ?? 180)),
  );
  const currentGroup = () => current().groupId;
  const isStacked = () => Boolean(currentGroup() && currentGroup()!.length > 0);
  const peersInStack = computed(() => {
    const cur = current();
    if (!cur.groupId) return [];
    return props.stackCandidates.filter((cand) => cand.id !== cur.id && cand.groupId === cur.groupId);
  });
  const stackTargets = computed(() => {
    const cur = current();
    return props.stackCandidates.filter(
      (cand) => cand.id !== cur.id && (!cur.groupId || cand.groupId !== cur.groupId),
    );
  });

  const emit = (patch: Parameters<typeof updatePlacement>[1]) => {
    props.onChanged(updatePlacement(current(), patch));
  };

  const handleSliderChange = (e: { value: SliderValue }) => {
    const raw = typeof e.value === "number" ? e.value : e.value[1];
    const snapped = Math.round(raw / 12) * 12;
    emit({ customHeightDp: Math.min(564, Math.max(108, snapped)) });
  };

  return (
    <Scroll style={{ maxHeight: 540 }}>
      <View style={{ flexDirection: "column", gap: 14, paddingBottom: 8 }}>
        {/* Compact metadata summary (title already shown by Dialog / BottomSheet chrome) */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Shape shape="clover4Leaf" size={32} containerColor="primaryContainer" contentColor="onPrimaryContainer">
            <Icon source={TUNE} size={17} color={c().onPrimaryContainer} />
          </Shape>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text class="line-clamp-1" style={{ fontSize: 12, fontWeight: "600", color: c().onSurfaceVariant }}>
              {() =>
                hasCustomHeight()
                  ? `${current().id} · ${current().span.cols}列 × ${Math.round(current().customHeightDp!)}dp`
                  : `${current().id} · ${formatWidgetSpan(current().span)}`
              }
            </Text>
          </View>
        </View>

        {/* Surface style */}
        <View style={{ gap: 8 }}>
          <SectionLabel text="容器外观" color={c().onSurfaceVariant} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {SURFACE_OPTIONS.map((opt) => (
              <Chip
                testID={`inspector-style-${opt.style}`}
                variant="filter"
                label={opt.label}
                selected={current().surfaceStyle === opt.style}
                leadingIcon={<Icon source={opt.icon} size={15} />}
                onPress={() => {
                  const cur = current();
                  emit({
                    surfaceStyle: opt.style,
                    shapeToken:
                      opt.style === "expressiveShape" && !cur.shapeToken
                        ? VENIRE_RANDOM_SHAPE_TOKEN
                        : cur.shapeToken,
                  });
                }}
              />
            ))}
          </View>
        </View>

        {/* Global expressive shape picker */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <SectionLabel text="全局 Expressive 形状" color={c().onSurfaceVariant} />
            <Text style={{ fontSize: 11, fontWeight: "700", color: c().primary }}>
              {() => labelForShapeToken(current().shapeToken)}
            </Text>
          </View>
          <Scroll style={{ maxHeight: 152 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <ShapeChipButton
                testID="inspector-shape-random"
                selected={isRandomShapeToken(current().shapeToken)}
                label="随机形状"
                leading={
                  <Icon
                    source={SHUFFLE}
                    size={16}
                    color={
                      isRandomShapeToken(current().shapeToken)
                        ? c().onPrimaryContainer
                        : c().primary
                    }
                  />
                }
                onPress={() => emit({ shapeToken: VENIRE_RANDOM_SHAPE_TOKEN })}
              />
              {VENIRE_EXPRESSIVE_SHAPES.map((entry) => {
                const selected = () => current().shapeToken === entry.shape;
                return (
                  <ShapeChipButton
                    testID={`inspector-shape-${entry.shape}`}
                    selected={selected()}
                    label={entry.label}
                    leading={
                      <Shape
                        shape={entry.shape}
                        size={20}
                        containerColor={selected() ? "primary" : "secondaryContainer"}
                        contentColor={selected() ? "onPrimary" : "onSecondaryContainer"}
                      />
                    }
                    onPress={() => emit({ shapeToken: entry.shape })}
                  />
                );
              })}
            </View>
          </Scroll>
        </View>

        {/* Chrome mode */}
        <View style={{ gap: 8 }}>
          <SectionLabel text="顶栏形态" color={c().onSurfaceVariant} />
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              testID="inspector-chrome-ambient"
              label="无标题"
              leadingIcon={<Icon source={VISIBILITY_OFF} size={14} />}
              selected={current().chromeMode === "ambient"}
              onPress={() => emit({ chromeMode: "ambient" as WidgetChromeMode })}
            />
            <ButtonGroupItem
              testID="inspector-chrome-minimal"
              label="轻眉标"
              leadingIcon={<Icon source={VIEW_AGENDA} size={14} />}
              selected={current().chromeMode === "minimal"}
              onPress={() => emit({ chromeMode: "minimal" as WidgetChromeMode })}
            />
            <ButtonGroupItem
              testID="inspector-chrome-header"
              label="完整标题"
              leadingIcon={<Icon source={LIST} size={14} />}
              selected={current().chromeMode === "header"}
              onPress={() => emit({ chromeMode: "header" as WidgetChromeMode })}
            />
          </ButtonGroup>
        </View>

        {/* Presentation mode for pinned settings widgets */}
        {() =>
          current().id.startsWith("setting:") ? (
            <View style={{ gap: 8 }}>
              <SectionLabel text="展示形态" color={c().onSurfaceVariant} />
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem
                  testID="inspector-presentation-widget"
                  label="小组件"
                  leadingIcon={<Icon source={DASHBOARD} size={14} />}
                  selected={current().presentation === "widget"}
                  onPress={() => emit({ presentation: "widget" as WidgetPresentation })}
                />
                <ButtonGroupItem
                  testID="inspector-presentation-native"
                  label="原样"
                  leadingIcon={<Icon source={TUNE} size={14} />}
                  selected={current().presentation === "native"}
                  onPress={() => emit({ presentation: "native" as WidgetPresentation })}
                />
              </ButtonGroup>
            </View>
          ) : null
        }

        {/* Free sizing */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <SectionLabel text="自由宽高" color={c().onSurfaceVariant} />
            {() =>
              hasCustomHeight() ? (
                <Button
                  testID="inspector-reset-height"
                  variant="text"
                  size="extraSmall"
                  label="恢复自动高度"
                  onPress={() => emit({ clearCustomHeight: true })}
                />
              ) : null
            }
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ width: 38, fontSize: 12, color: c().onSurfaceVariant }}>列宽</Text>
            <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {Array.from({ length: maxCols() }, (_, idx) => idx + 1).map((col) => (
                <Chip
                  testID={`inspector-col-${col}`}
                  variant="filter"
                  label={`${col} 列`}
                  selected={Math.min(maxCols(), Math.max(1, current().span.cols)) === col}
                  onPress={() => emit({ span: { cols: col, rows: current().span.rows } })}
                />
              ))}
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ width: 38, fontSize: 12, color: c().onSurfaceVariant }}>行高</Text>
            <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {Array.from({ length: maxRows() }, (_, idx) => idx + 1).map((row) => (
                <Chip
                  testID={`inspector-row-${row}`}
                  variant="filter"
                  label={`${row} 行`}
                  selected={!hasCustomHeight() && current().span.rows === row}
                  onPress={() =>
                    emit({
                      span: { cols: current().span.cols, rows: row },
                      clearCustomHeight: true,
                    })
                  }
                />
              ))}
            </View>
          </View>

          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 14,
              backgroundColor: c().surfaceContainerLow,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurfaceVariant }}>
                精确高度
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: hasCustomHeight() ? c().primary : c().onSurfaceVariant,
                }}
              >
                {() =>
                  hasCustomHeight()
                    ? `${Math.round(sliderHeight())} dp`
                    : `自动 (${Math.round(sliderHeight())} dp)`
                }
              </Text>
            </View>
            <Slider
              testID="inspector-height-slider"
              value={sliderHeight()}
              min={108}
              max={564}
              step={12}
              size="small"
              accessibilityLabel="精确高度"
              onChange={handleSliderChange}
            />
          </View>

          {() =>
            props.availableSpans.length > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {props.availableSpans.map((span) => (
                  <Chip
                    testID={`inspector-span-${span.cols}x${span.rows}`}
                    variant="assist"
                    label={`快捷 ${span.cols}×${span.rows}`}
                    onPress={() => emit({ span, clearCustomHeight: true })}
                  />
                ))}
              </View>
            ) : null
          }
        </View>

        {/* Stacking section */}
        {() =>
          props.onStackWith && (isStacked() || stackTargets().length > 0) ? (
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <SectionLabel text="小组件堆叠" color={c().onSurfaceVariant} />
                {isStacked() ? (
                  <Button
                    testID="inspector-unstack"
                    variant="text"
                    size="extraSmall"
                    label="移出堆叠"
                    leadingIcon={<Icon source={LAYERS_CLEAR} size={15} />}
                    onPress={() => {
                      if (props.onUnstack) props.onUnstack();
                      else emit({ clearGroupId: true });
                      props.onClose();
                    }}
                  />
                ) : null}
              </View>
              {isStacked() && peersInStack().length > 0 ? (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                    padding: 10,
                    borderRadius: 14,
                    backgroundColor: c().surfaceContainerHigh,
                  }}
                >
                  <Icon source={LAYERS} size={15} color={c().primary} />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant }}>
                    当前同组：
                  </Text>
                  <Chip variant="suggestion" label={props.title} />
                  {peersInStack().map((peer) => (
                    <Chip variant="suggestion" label={peer.title} />
                  ))}
                </View>
              ) : null}
              {stackTargets().length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {stackTargets().map((target) => (
                    <Chip
                      testID={`inspector-stack-with-${target.id}`}
                      variant="assist"
                      label={target.title}
                      leadingIcon={
                        <Icon
                          source={target.groupId ? LAYERS : ADD_TO_PHOTOS}
                          size={15}
                        />
                      }
                      onPress={() => {
                        props.onStackWith?.(target.id);
                        props.onClose();
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null
        }

        {/* Footer actions */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 6,
          }}
        >
          {() =>
            props.onRemove ? (
              <Button
                testID="inspector-remove"
                variant="text"
                size="small"
                label={props.removeLabel}
                leadingIcon={<Icon source={DELETE} size={16} color={c().error} />}
                onPress={() => {
                  props.onRemove?.();
                  props.onClose();
                }}
              />
            ) : (
              <View />
            )
          }
          <Button
            testID="inspector-done"
            variant="filled"
            size="small"
            label="完成"
            onPress={props.onClose}
          />
        </View>
      </View>
    </Scroll>
  );
}

export function VenireWidgetInspector(props: VenireWidgetInspectorProps) {
  const isWide = computed(() => (props.viewportWidth ?? 1024) >= 600);

  const isOpen = computed(() => props.open && props.placement !== null);
  const currentTitle = computed(() => props.title);

  const renderContent = () => {
    const active = props.placement;
    if (!active) return null;
    return (
      <InspectorBody
        placement={active}
        title={currentTitle()}
        availableSpans={props.availableSpans}
        maxColumns={props.maxColumns ?? 4}
        maxRows={props.maxRows ?? 6}
        currentResolvedHeightDp={props.currentResolvedHeightDp}
        stackCandidates={props.stackCandidates ?? []}
        removeLabel={props.removeLabel ?? "移除小组件"}
        onChanged={props.onChanged}
        onStackWith={props.onStackWith}
        onUnstack={props.onUnstack}
        onRemove={props.onRemove}
        onClose={props.onClose}
      />
    );
  };

  return (
    <View>
      {() =>
        !isOpen() ? null : isWide() ? (
          <Dialog
            testID="venire-widget-inspector-dialog"
            open={true}
            title={currentTitle()}
            accessibilityLabel={`${currentTitle()} 外观检查器`}
            closeOnBackdrop={true}
            onDismiss={props.onClose}
          >
            <View style={{ width: 420, maxWidth: "100%" }}>{renderContent()}</View>
          </Dialog>
        ) : (
          <BottomSheet
            testID="venire-widget-inspector-sheet"
            open={true}
            modal={true}
            showHandle={true}
            title={currentTitle()}
            accessibilityLabel={`${currentTitle()} 外观检查器`}
            onDismiss={props.onClose}
          >
            <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{renderContent()}</View>
          </BottomSheet>
        )
      }
    </View>
  );
}

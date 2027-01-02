import { SystemMaterial } from "./system_material";
/**
 * 1:1 Flutter -> NSH parity port (part 4: navigation customization dialog):
 * - `venire_navigation_customization_dialog.dart` (`VenireNavigationCustomizationLabels`,
 *   `showVenireNavigationCustomizationDialog`, `VenireNavigationCustomizationDialog`)
 * - `venire_navigation_layer_picker.dart` (`_entryMark`, `_NavigationLayerPicker`)
 */

import { Canvas, Scroll, signal, Text, View, type JSX } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  Divider,
  Icon,
  IconButton,
  Switch,
  type MaterialShape,
} from "nsh-m3";
import {
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  CHECK,
  CLOSE,
  SHUFFLE,
} from "nsh-m3/icons/rounded";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  VENIRE_EXPRESSIVE_SHAPES,
  labelForExpressiveShape,
} from "../expressive/expressive_shapes";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireNavigationLayers,
  VenireNavigationMark,
  traceMaterialShapeUnitPath,
} from "./navigation_dock_parity_part2";
import {
  VenireNavigationEntrySpec,
  VenireNavigationLayoutDraft,
  canRemoveVenireMainEntry,
  moveVenireActionBetweenSections,
  reorderVenireEntries,
  toggleVenireActionEntry,
  toggleVenireMainEntry,
} from "./navigation_dock_parity_part3";

// ---------------------------------------------------------------------------
// 3. VenireNavigationCustomizationDialog (1:1 from `venire_navigation_customization_dialog.dart`)
// ---------------------------------------------------------------------------

export class VenireNavigationCustomizationLabels {
  readonly title: string;
  readonly hint: string;
  readonly desktopTab: string;
  readonly mobileTab: string;
  readonly mainSection: string;
  readonly actionsSection: string;
  readonly actionsHint: string;
  readonly available: string;
  readonly actionTag: string;
  readonly moveToActions: string;
  readonly moveToMain: string;
  readonly hide: string;
  readonly reset: string;
  readonly cancel: string;
  readonly save: string;
  readonly saveFailed: string;
  readonly done: string;
  readonly shuffle: string;
  readonly layeredIcons: string;
  readonly editLayers: string;
  readonly back: string;
  readonly front: string;
  readonly single: string;
  readonly doubleShape: string;
  readonly randomOnSelect: string;

  constructor(options: {
    readonly title: string;
    readonly hint: string;
    readonly desktopTab: string;
    readonly mobileTab: string;
    readonly mainSection: string;
    readonly actionsSection: string;
    readonly actionsHint: string;
    readonly available: string;
    readonly actionTag: string;
    readonly moveToActions: string;
    readonly moveToMain: string;
    readonly hide: string;
    readonly reset: string;
    readonly cancel: string;
    readonly save: string;
    readonly saveFailed: string;
    readonly done: string;
    readonly shuffle?: string;
    readonly layeredIcons?: string;
    readonly editLayers?: string;
    readonly back?: string;
    readonly front?: string;
    readonly single?: string;
    readonly doubleShape?: string;
    readonly randomOnSelect?: string;
  }) {
    this.title = options.title;
    this.hint = options.hint;
    this.desktopTab = options.desktopTab;
    this.mobileTab = options.mobileTab;
    this.mainSection = options.mainSection;
    this.actionsSection = options.actionsSection;
    this.actionsHint = options.actionsHint;
    this.available = options.available;
    this.actionTag = options.actionTag;
    this.moveToActions = options.moveToActions;
    this.moveToMain = options.moveToMain;
    this.hide = options.hide;
    this.reset = options.reset;
    this.cancel = options.cancel;
    this.save = options.save;
    this.saveFailed = options.saveFailed;
    this.done = options.done;
    this.shuffle = options.shuffle ?? "Shuffle";
    this.layeredIcons = options.layeredIcons ?? "Layered icons";
    this.editLayers = options.editLayers ?? "Background shapes";
    this.back = options.back ?? "Back";
    this.front = options.front ?? "Front";
    this.single = options.single ?? "Single";
    this.doubleShape = options.doubleShape ?? "Overlap";
    this.randomOnSelect = options.randomOnSelect ?? "Randomize on selection";
  }

  static defaults(): VenireNavigationCustomizationLabels {
    return new VenireNavigationCustomizationLabels({
      title: "Customize Navigation",
      hint: "Drag to reorder, or hide and move quick actions.",
      desktopTab: "Desktop Sidebar",
      mobileTab: "Mobile Dock",
      mainSection: "Main Navigation",
      actionsSection: "Quick Actions",
      actionsHint: "Quick actions only; all items can be hidden.",
      available: "Available to Add",
      actionTag: "Action",
      moveToActions: "Move to quick actions",
      moveToMain: "Move to main navigation",
      hide: "Hide",
      reset: "Reset Defaults",
      cancel: "Cancel",
      save: "Save",
      saveFailed: "Could not save navigation settings. Please try again.",
      done: "Done",
    });
  }
}

export interface VenireNavigationCustomizationDialogProps {
  readonly availableEntries: readonly VenireNavigationEntrySpec[];
  readonly desktop: VenireNavigationLayoutDraft;
  readonly mobile?: VenireNavigationLayoutDraft | null;
  readonly defaultDesktop: VenireNavigationLayoutDraft;
  readonly defaultMobile?: VenireNavigationLayoutDraft | null;
  readonly minMainPages?: number;
  readonly showActionsSection?: boolean;
  readonly onChanged?: (
    desktop: VenireNavigationLayoutDraft,
    mobile: VenireNavigationLayoutDraft | null,
  ) => void;
  readonly onSave?: (
    desktop: VenireNavigationLayoutDraft,
    mobile: VenireNavigationLayoutDraft | null,
  ) => Promise<boolean> | boolean;
  readonly onDismiss?: () => void;
  readonly labels?: VenireNavigationCustomizationLabels;
  readonly initialTab?: "desktop" | "mobile";
  readonly orderOnly?: boolean;
  readonly footer?: JSX.Element;
  readonly desktopGroups?: {
    render: (main: () => readonly string[], saving: () => boolean) => JSX.Element;
    reset: () => void;
    confirm: () => boolean;
  };
}

function ShapeSwatchCanvas(props: {
  readonly shape: MaterialShape;
  readonly size: number;
  readonly color: string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(ctx: any, sz: { width: number; height: number }) => {
        ctx.save();
        ctx.scale(sz.width, sz.height);
        traceMaterialShapeUnitPath(ctx, props.shape);
        ctx.fillStyle = props.color;
        ctx.fill();
        ctx.restore();
      }}
    />
  );
}

export function VenireNavigationCustomizationDialog(
  props: VenireNavigationCustomizationDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const labels = props.labels ?? VenireNavigationCustomizationLabels.defaults();
  const material = SystemMaterial();
  const minMainPages = props.minMainPages ?? 1;
  const hasActionEntries =
    props.showActionsSection !== false && props.availableEntries.some((entry) => entry.isAction);
  const hasLayers = props.availableEntries.some((entry) => entry.defaultLayers !== undefined);
  const entriesById: Record<string, VenireNavigationEntrySpec> = {};
  for (const spec of props.availableEntries) entriesById[spec.id] = spec;

  const desktop = signal<VenireNavigationLayoutDraft>(props.desktop);
  const setDesktop = desktop.set;
  const mobile = signal<VenireNavigationLayoutDraft | null>(props.mobile ?? null);
  const setMobile = mobile.set;
  const activeTab = signal<"desktop" | "mobile">(
    props.initialTab && props.mobile ? props.initialTab : "desktop",
  );
  const setActiveTab = activeTab.set;
  const saving = signal(false);
  const setSaving = saving.set;
  const saveFailed = signal(false);
  const setSaveFailed = saveFailed.set;
  const editingEntryId = signal<string | null>(null);
  const setEditingEntryId = editingEntryId.set;
  const editingFront = signal(false);
  const setEditingFront = editingFront.set;
  const pickerLayers = signal<VenireNavigationLayers | null>(null);
  const setPickerLayers = pickerLayers.set;

  const currentDraft = () => (activeTab() === "desktop" ? desktop() : (mobile() ?? desktop()));

  const applyDraft = (isDesktop: boolean, next: VenireNavigationLayoutDraft) => {
    if (isDesktop) setDesktop(next);
    else setMobile(next);
    props.onChanged?.(desktop(), mobile());
  };

  const handleSave = async () => {
    if (!props.onSave) {
      props.onDismiss?.();
      return;
    }
    if (props.desktopGroups && !props.desktopGroups.confirm()) {
      setActiveTab("desktop");
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    try {
      const ok = await props.onSave(desktop(), mobile());
      if (ok) props.onDismiss?.();
      else setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const renderEntryIcon = (spec: VenireNavigationEntrySpec | undefined, size: number, color?: string) => {
    if (!spec) return null;
    if (spec.glyph) return <Icon source={spec.glyph} size={size} color={color ?? theme().colors.onSurfaceVariant} />;
    return spec.icon;
  };

  const renderSection = (section: "main" | "actions", ids: readonly string[]) => {
    const isDesktop = activeTab() === "desktop";
    const inMain = section === "main";
    return (
      <View style={{ rowGap: 4 }}>
        {ids.map((id, index) => {
          const spec = entriesById[id];
          const canRemove = inMain
            ? canRemoveVenireMainEntry({
                current: currentDraft().main,
                id,
                entriesById,
                minPages: minMainPages,
              })
            : true;
          const entryLayers = spec?.defaultLayers
            ? (currentDraft().layers[id] ?? spec.defaultLayers)
            : null;
          return (
            <View
              testID={`nav-row-${section}-${id}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: theme().colors.surfaceContainerHighest,
              }}
            >
              {/* Leading icon / layered shape mark */}
              {spec?.defaultLayers && entryLayers ? (
                <View
                  role="button"
                  testID={`nav-layers-${id}`}
                  accessibilityLabel={`${spec.label} · ${labels.editLayers}`}
                  onPress={() => {
                    setEditingEntryId(spec.id);
                    setEditingFront(false);
                    setPickerLayers(entryLayers);
                  }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {desktop().layeredIcons ? (
                    <VenireNavigationMark
                      layers={entryLayers}
                      family={spec.energyFamily ?? "blue"}
                      selected
                      size={23}
                      iconBuilder={(side, color) =>
                        spec.glyph ? <Icon source={spec.glyph} size={side} color={color} /> : spec.icon
                      }
                    />
                  ) : (
                    renderEntryIcon(spec, 20)
                  )}
                </View>
              ) : (
                <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {renderEntryIcon(spec, 20)}
                </View>
              )}

              {/* Entry title */}
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "500",
                  color: theme().colors.onSurface,
                }}
              >
                {spec?.label ?? id}
              </Text>

              {/* Trailing controls matching Flutter _LayoutTab._row */}
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 2, flexShrink: 0 }}>
                {spec?.isAction ? (
                  <View
                    style={{
                      marginRight: 4,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: theme().colors.secondaryContainer,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "600",
                        color: theme().colors.onSecondaryContainer,
                      }}
                    >
                      {labels.actionTag}
                    </Text>
                  </View>
                ) : null}

                {spec?.isAction && hasActionEntries ? (
                  <IconButton
                    size="extraSmall"
                    variant="text"
                    testID={`nav-move-${id}`}
                    accessibilityLabel={inMain ? labels.moveToActions : labels.moveToMain}
                    tooltip={inMain ? labels.moveToActions : labels.moveToMain}
                    onPress={() =>
                      applyDraft(
                        isDesktop,
                        moveVenireActionBetweenSections({
                          draft: currentDraft(),
                          id,
                          fromMain: inMain,
                        }),
                      )
                    }
                  >
                    <Icon
                      source={inMain ? ARROW_DOWNWARD : ARROW_UPWARD}
                      size={16}
                      color={theme().colors.onSurfaceVariant}
                    />
                  </IconButton>
                ) : null}

                <IconButton
                  size="extraSmall"
                  variant="text"
                  testID={"nav-up-" + id}
                  accessibilityLabel={`上移 ${spec?.label ?? id}`}
                  disabled={index === 0}
                  onPress={() => {
                    const next = reorderVenireEntries(ids, index, index - 1);
                    applyDraft(
                      isDesktop,
                      inMain ? currentDraft().copyWith({ main: next }) : currentDraft().copyWith({ actions: next }),
                    );
                  }}
                >
                  <Icon source={ARROW_UPWARD} size={16} color={theme().colors.onSurfaceVariant} />
                </IconButton>

                <IconButton
                  size="extraSmall"
                  variant="text"
                  testID={"nav-down-" + id}
                  accessibilityLabel={`下移 ${spec?.label ?? id}`}
                  disabled={index >= ids.length - 1}
                  onPress={() => {
                    const next = reorderVenireEntries(ids, index, index + 1);
                    applyDraft(
                      isDesktop,
                      inMain ? currentDraft().copyWith({ main: next }) : currentDraft().copyWith({ actions: next }),
                    );
                  }}
                >
                  <Icon source={ARROW_DOWNWARD} size={16} color={theme().colors.onSurfaceVariant} />
                </IconButton>

                {props.orderOnly ? null : (
                  <IconButton
                    size="extraSmall"
                    variant="text"
                    testID={"nav-hide-" + id}
                    accessibilityLabel={labels.hide}
                    tooltip={labels.hide}
                    disabled={!canRemove}
                    onPress={() => {
                      const draft = currentDraft();
                      if (inMain) {
                        const next = toggleVenireMainEntry({
                          current: draft.main,
                          id,
                          entriesById,
                          minPages: minMainPages,
                        });
                        if (next) applyDraft(isDesktop, draft.copyWith({ main: next }));
                      } else {
                        applyDraft(isDesktop, draft.copyWith({ actions: toggleVenireActionEntry(draft.actions, id) }));
                      }
                    }}
                  >
                    <Icon source={CLOSE} size={16} color={theme().colors.onSurfaceVariant} />
                  </IconButton>
                )}

                <View style={{ paddingHorizontal: 2, opacity: 0.6 }}>
                  <VenireGlyph name="dragHandle" size={16} color={() => theme().colors.onSurfaceVariant} />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const placedIds = () => new Set([...currentDraft().main, ...currentDraft().actions]);
  const pool = () => props.availableEntries.filter((spec) => !placedIds().has(spec.id));
  const editingSpec = () => (editingEntryId() ? entriesById[editingEntryId()!] : undefined);

  // Layer picker sub-dialog replicating `_NavigationLayerPicker` (`venire_navigation_layer_picker.dart`)
  const renderLayerPicker = () => {
    const spec = editingSpec()!;
    const currentLayers = pickerLayers()!;
    const activeShape = (): MaterialShape => (editingFront() ? currentLayers.front : currentLayers.back);
    return (
      <View
        testID="nav-layer-picker-dialog"
        style={{
          width: 400,
          maxWidth: "100%",
          maxHeight: "100%",
          padding: 20,
          rowGap: 12,
          borderRadius: 28,
          backgroundColor: material.paint("overlay", theme().colors.surfaceContainerHigh),
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: theme().colors.onSurface }}>
            {spec.label}
          </Text>
          <Button
            testID="layers-shuffle"
            variant="tonal"
            size="small"
            label={labels.shuffle}
            onPress={() => setPickerLayers(currentLayers.shuffled(spec.id))}
          />
        </View>

        {/* Live floating pill preview */}
        <View
          style={{
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 12,
            borderRadius: 18,
            backgroundColor: theme().colors.surfaceContainer,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 10,
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <VenireNavigationMark
              layers={currentLayers}
              family={spec.energyFamily ?? "blue"}
              selected
              size={24}
              iconBuilder={(side, color) =>
                spec.glyph ? <Icon source={spec.glyph} size={side} color={color} /> : spec.icon
              }
            />
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSecondaryContainer }}>
              {spec.label}
            </Text>
          </View>
        </View>

        {/* Single / Overlap connected toggle */}
        <ButtonGroup variant="connected" size="small" spacing={2}>
          <ButtonGroupItem
            testID="layers-single"
            label={labels.single}
            selected={!currentLayers.overlap}
            onPress={() => {
              setEditingFront(false);
              setPickerLayers(currentLayers.copyWith({ overlap: false }));
            }}
          />
          <ButtonGroupItem
            testID="layers-double"
            label={labels.doubleShape}
            selected={currentLayers.overlap}
            onPress={() => setPickerLayers(currentLayers.copyWith({ overlap: true }))}
          />
        </ButtonGroup>

        {/* Randomize on selection switch */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>{labels.randomOnSelect}</Text>
          <Switch
            testID="layers-random-on-select"
            checked={currentLayers.randomOnSelect}
            onChange={({ checked: value }) => {
              const next = currentLayers.copyWith({ randomOnSelect: value });
              setPickerLayers(value ? next.shuffled(spec.id) : next);
            }}
          />
        </View>

        {/* Back / Front selector when overlap is active */}
        {currentLayers.overlap ? (
          <ButtonGroup variant="connected" size="small" spacing={2}>
            <ButtonGroupItem
              testID="layers-back"
              label={labels.back}
              selected={!editingFront()}
              onPress={() => setEditingFront(false)}
            />
            <ButtonGroupItem
              testID="layers-front"
              label={labels.front}
              selected={editingFront()}
              onPress={() => setEditingFront(true)}
            />
          </ButtonGroup>
        ) : null}

        {/* Visual shape swatch grid */}
        <Scroll style={{ maxHeight: 220 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            {VENIRE_EXPRESSIVE_SHAPES.map((entry) => {
              const selected = () => entry.shape === activeShape();
              return (
                <View
                  role="button"
                  testID={`layers-shape-${entry.shape}`}
                  accessibilityLabel={labelForExpressiveShape(entry.shape)}
                  onPress={() =>
                    setPickerLayers(
                      editingFront()
                        ? currentLayers.copyWith({ front: entry.shape, randomOnSelect: false })
                        : currentLayers.copyWith({ back: entry.shape, randomOnSelect: false }),
                    )
                  }
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: selected() ? theme().colors.secondaryContainer : "transparent",
                    position: "relative",
                  }}
                >
                  <ShapeSwatchCanvas
                    shape={entry.shape}
                    size={26}
                    color={selected() ? theme().colors.primary : theme().colors.onSurfaceVariant}
                  />
                  {selected() ? (
                    <View style={{ position: "absolute", alignItems: "center", justifyContent: "center" }}>
                      <Icon source={CHECK} size={14} color={theme().colors.onPrimary} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Scroll>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          <Button
            testID="layers-reset"
            variant="text"
            size="small"
            label={labels.reset}
            onPress={() => {
              setEditingFront(false);
              if (spec.defaultLayers) setPickerLayers(spec.defaultLayers);
            }}
          />
          <Button
            testID="layers-cancel"
            variant="text"
            size="small"
            label={labels.cancel}
            onPress={() => setEditingEntryId(null)}
          />
          <Button
            testID="layers-done"
            variant="filled"
            size="small"
            label={labels.done}
            onPress={() => {
              const nextMap = { ...desktop().layers };
              if (currentLayers.equals(spec.defaultLayers)) delete nextMap[spec.id];
              else nextMap[spec.id] = currentLayers;
              setDesktop(desktop().copyWith({ layers: nextMap }));
              if (mobile()) setMobile(mobile()!.copyWith({ layers: nextMap }));
              props.onChanged?.(desktop(), mobile());
              setEditingEntryId(null);
            }}
          />
        </View>
      </View>
    );
  };

  const renderMainDialog = () => (
    <View
      testID="venire-navigation-customization-dialog"
      style={{
        width: 440,
        maxHeight: "100%",
        maxWidth: "100%",
        padding: 22,
        rowGap: 10,
        borderRadius: 28,
        backgroundColor: material.paint("overlay", theme().colors.surfaceContainerHigh),
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      {/* Title */}
      <Text style={{ fontSize: 20, fontWeight: "600", color: theme().colors.onSurface }}>
        {labels.title}
      </Text>

      {/* Layered icons switch (matches Flutter VenireSwitchListTile above TabBar) */}
      {hasLayers ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 2,
          }}
        >
          <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>{labels.layeredIcons}</Text>
          <Switch
            testID="nav-layered-icons-switch"
            checked={desktop().layeredIcons}
            disabled={saving()}
            onChange={({ checked: value }) => {
              setDesktop(desktop().copyWith({ layeredIcons: value }));
              if (mobile()) setMobile(mobile()!.copyWith({ layeredIcons: value }));
              props.onChanged?.(desktop(), mobile());
            }}
          />
        </View>
      ) : null}

      {/* Hint text */}
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>{labels.hint}</Text>

      {/* Material 3 TabBar for Desktop Sidebar / Mobile Dock */}
      {mobile() ? (
        <View
          style={{
            flexDirection: "row",
            borderBottomWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          {(["desktop", "mobile"] as const).map((tabKey) => {
            const isSelected = () => activeTab() === tabKey;
            const tabLabel = tabKey === "desktop" ? labels.desktopTab : labels.mobileTab;
            return (
              <View
                role="tab"
                testID={`nav-tab-${tabKey}`}
                accessibilityState={{ selected: isSelected() }}
                onPress={() => setActiveTab(tabKey)}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingTop: 8,
                  paddingBottom: 10,
                  position: "relative",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: isSelected() ? "700" : "500",
                    color: isSelected() ? theme().colors.primary : theme().colors.onSurfaceVariant,
                  }}
                >
                  {tabLabel}
                </Text>
                {isSelected() ? (
                  <View
                    style={{
                      position: "absolute",
                      bottom: 0,
                      width: 64,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: theme().colors.primary,
                    }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Scrollable Main + Actions + Available Pool */}
      <Scroll style={{ flexShrink: 1, minHeight: 0, maxHeight: 380 }}>
        <View style={{ rowGap: 8, paddingBottom: 6 }}>
          {activeTab() === "desktop" ? props.desktopGroups?.render(() => desktop().main, saving) : null}
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: theme().colors.primary,
              marginTop: 4,
            }}
          >
            {labels.mainSection}
          </Text>
          {renderSection("main", currentDraft().main)}

          {hasActionEntries ? (
            <View style={{ rowGap: 4, marginTop: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.primary }}>
                {labels.actionsSection}
              </Text>
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {labels.actionsHint}
              </Text>
              {renderSection("actions", currentDraft().actions)}
            </View>
          ) : null}

          {pool().length > 0 ? (
            <View style={{ rowGap: 8, marginTop: 8 }}>
              <Divider />
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
                {labels.available}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
                {pool().map((spec) => (
                  <Chip
                    variant="assist"
                    testID={`nav-available-${spec.id}`}
                    label={spec.label}
                    onPress={() => {
                      const isDesktop = activeTab() === "desktop";
                      const draft = currentDraft();
                      const toActions = spec.isAction && hasActionEntries;
                      applyDraft(
                        isDesktop,
                        toActions
                          ? draft.copyWith({ actions: [...draft.actions, spec.id] })
                          : draft.copyWith({ main: [...draft.main, spec.id] }),
                      );
                    }}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </Scroll>

      {/* Optional Footer (e.g. macOS/Windows sidebar material + opacity slider) */}
      {props.footer ?? null}

      {saveFailed() ? (
        <Text style={{ fontSize: 12, color: theme().colors.error }}>{labels.saveFailed}</Text>
      ) : null}

      {/* AlertDialog Actions */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          columnGap: 8,
          paddingTop: 4,
        }}
      >
        <Button
          variant="text"
          size="small"
          testID="nav-order-reset"
          label={labels.reset}
          disabled={saving()}
          onPress={() => {
            props.desktopGroups?.reset();
            setDesktop(props.defaultDesktop);
            setMobile(props.mobile ? (props.defaultMobile ?? props.defaultDesktop) : null);
            props.onChanged?.(desktop(), mobile());
          }}
        />
        {props.onSave ? (
          <>
            <Button
              variant="text"
              size="small"
              testID="nav-order-cancel"
              label={labels.cancel}
              disabled={saving()}
              onPress={() => props.onDismiss?.()}
            />
            <Button
              testID="nav-order-save"
              variant="filled"
              size="small"
              label={labels.save}
              disabled={saving()}
              onPress={handleSave}
            />
          </>
        ) : (
          <Button variant="filled" size="small" label={labels.done} onPress={() => props.onDismiss?.()} />
        )}
      </View>
    </View>
  );

  return <>{editingSpec() && pickerLayers() ? renderLayerPicker() : renderMainDialog()}</>;
}

export interface VenireNavigationCustomizationDialogHandle {
  readonly open: () => boolean;
  readonly close: () => void;
  readonly render: () => JSX.Element | null;
}

/** Creates a stateful controller for rendering `VenireNavigationCustomizationDialog`. */
export function showVenireNavigationCustomizationDialog(
  options: VenireNavigationCustomizationDialogProps,
): VenireNavigationCustomizationDialogHandle {
  const isOpen = signal(true);
  const setIsOpen = isOpen.set;
  const close = () => {
    if (!isOpen()) return;
    setIsOpen(false);
    options.onDismiss?.();
  };
  return {
    open: () => isOpen(),
    close,
    render: () =>
      isOpen() ? <VenireNavigationCustomizationDialog {...options} onDismiss={close} /> : null,
  };
}

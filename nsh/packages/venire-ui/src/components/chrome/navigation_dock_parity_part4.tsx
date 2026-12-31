/**
 * 1:1 Flutter -> NSH parity port (part 4: navigation customization dialog):
 * - `venire_navigation_customization_dialog.dart` (`VenireNavigationCustomizationLabels`,
 *   `showVenireNavigationCustomizationDialog`, `VenireNavigationCustomizationDialog`)
 */

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Button, Chip, Divider, Icon, Switch, type MaterialShape } from "nsh-m3";
import {
  VENIRE_EXPRESSIVE_SHAPES,
  labelForExpressiveShape,
} from "../expressive/expressive_shapes";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireNavigationLayers, VenireNavigationMark } from "./navigation_dock_parity_part2";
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
      hint: "Reorder entries, or hide and move quick actions.",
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
  readonly orderOnly?: boolean;
  readonly footer?: JSX.Element;
}

export function VenireNavigationCustomizationDialog(
  props: VenireNavigationCustomizationDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const labels = props.labels ?? VenireNavigationCustomizationLabels.defaults();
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
  const activeTab = signal<"desktop" | "mobile">("desktop");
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
          return (
            <View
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
              {spec?.defaultLayers ? (
                <View
                  role="button"
                  accessibilityLabel={`编辑${spec.label}背景形状`}
                  onPress={() => {
                    setEditingEntryId(spec.id);
                    setEditingFront(false);
                    setPickerLayers(currentDraft().layers[id] ?? spec.defaultLayers!);
                  }}
                >
                  <VenireNavigationMark
                    layers={currentDraft().layers[id] ?? spec.defaultLayers}
                    family={spec.energyFamily ?? "blue"}
                    selected
                    size={23}
                    iconBuilder={(side, color) =>
                      spec.glyph ? <Icon source={spec.glyph} size={side} color={color} /> : spec.icon
                    }
                  />
                </View>
              ) : spec?.glyph ? (
                <Icon source={spec.glyph} size={18} color={theme().colors.onSurfaceVariant} />
              ) : spec?.icon ?? null}
              <Text style={{ flex: 1, fontSize: 14, color: theme().colors.onSurface }}>
                {spec?.label ?? id}
              </Text>
              {spec?.isAction && hasActionEntries ? (
                <Button
                  variant="text"
                  label={inMain ? "下移区" : "上移区"}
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
                />
              ) : null}
              <Button
                variant="text"
                testID={"nav-up-" + id}
                label="上"
                disabled={index === 0}
                onPress={() => {
                  const next = reorderVenireEntries(ids, index, index - 1);
                  applyDraft(
                    isDesktop,
                    inMain ? currentDraft().copyWith({ main: next }) : currentDraft().copyWith({ actions: next }),
                  );
                }}
              />
              <Button
                variant="text"
                testID={"nav-down-" + id}
                label="下"
                disabled={index >= ids.length - 1}
                onPress={() => {
                  const next = reorderVenireEntries(ids, index, index + 1);
                  applyDraft(
                    isDesktop,
                    inMain ? currentDraft().copyWith({ main: next }) : currentDraft().copyWith({ actions: next }),
                  );
                }}
              />
              {props.orderOnly ? null : <Button
                variant="text"
                label={labels.hide}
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
              />}
            </View>
          );
        })}
      </View>
    );
  };

  const placedIds = () => new Set([...currentDraft().main, ...currentDraft().actions]);
  const pool = () => props.availableEntries.filter((spec) => !placedIds().has(spec.id));
  const editingSpec = () => (editingEntryId() ? entriesById[editingEntryId()!] : undefined);

  return (
    <View
      style={{
        width: 440,
        maxHeight: "100%",
        maxWidth: "100%",
        padding: 20,
        rowGap: 12,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 18, fontWeight: "700", color: theme().colors.onSurface }}>
        {labels.title}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>{labels.hint}</Text>
      {hasLayers ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>{labels.layeredIcons}</Text>
          <Switch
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
      {mobile() ? (
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Chip
            label={labels.desktopTab}
            selected={activeTab() === "desktop"}
            onPress={() => setActiveTab("desktop")}
          />
          <Chip
            label={labels.mobileTab}
            selected={activeTab() === "mobile"}
            onPress={() => setActiveTab("mobile")}
          />
        </View>
      ) : null}
      <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.primary }}>
        {labels.mainSection}
      </Text>
      {props.orderOnly ? <Scroll style={{ flexShrink: 1, minHeight: 0 }}>
        {renderSection("main", currentDraft().main)}
      </Scroll> : renderSection("main", currentDraft().main)}
      {hasActionEntries ? (
        <>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.primary }}>
            {labels.actionsSection}
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>{labels.actionsHint}</Text>
          {renderSection("actions", currentDraft().actions)}
        </>
      ) : null}
      {pool().length > 0 ? (
        <>
          <Divider />
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>{labels.available}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            {pool().map((spec) => (
              <Chip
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
        </>
      ) : null}
      {editingSpec() && pickerLayers() ? (
        <View
          style={{
            padding: 12,
            rowGap: 8,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainer,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
              {`${editingSpec()!.label} · ${labels.editLayers}`}
            </Text>
            <Button
              variant="tonal"
              label={labels.shuffle}
              onPress={() => setPickerLayers(pickerLayers()!.shuffled(editingSpec()!.id))}
            />
          </View>
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            <Chip
              label={labels.single}
              selected={!pickerLayers()!.overlap}
              onPress={() => {
                setEditingFront(false);
                setPickerLayers(pickerLayers()!.copyWith({ overlap: false }));
              }}
            />
            <Chip
              label={labels.doubleShape}
              selected={pickerLayers()!.overlap}
              onPress={() => setPickerLayers(pickerLayers()!.copyWith({ overlap: true }))}
            />
            {pickerLayers()!.overlap ? (
              <>
                <Chip
                  label={labels.back}
                  selected={!editingFront()}
                  onPress={() => setEditingFront(false)}
                />
                <Chip
                  label={labels.front}
                  selected={editingFront()}
                  onPress={() => setEditingFront(true)}
                />
              </>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 4 }}>
            {VENIRE_EXPRESSIVE_SHAPES.map((entry) => {
              const activeShape: MaterialShape = editingFront() ? pickerLayers()!.front : pickerLayers()!.back;
              return (
                <Chip
                  label={labelForExpressiveShape(entry.shape)}
                  selected={entry.shape === activeShape}
                  onPress={() =>
                    setPickerLayers(
                      editingFront()
                        ? pickerLayers()!.copyWith({ front: entry.shape, randomOnSelect: false })
                        : pickerLayers()!.copyWith({ back: entry.shape, randomOnSelect: false }),
                    )
                  }
                />
              );
            })}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
            <Button variant="text" label={labels.cancel} onPress={() => setEditingEntryId(null)} />
            <Button
              variant="filled"
              label={labels.done}
              onPress={() => {
                const spec = editingSpec()!;
                const nextMap = { ...desktop().layers };
                if (pickerLayers()!.equals(spec.defaultLayers)) delete nextMap[spec.id];
                else nextMap[spec.id] = pickerLayers()!;
                setDesktop(desktop().copyWith({ layers: nextMap }));
                if (mobile()) setMobile(mobile()!.copyWith({ layers: nextMap }));
                props.onChanged?.(desktop(), mobile());
                setEditingEntryId(null);
              }}
            />
          </View>
        </View>
      ) : null}
      {props.footer ?? null}
      {saveFailed() ? (
        <Text style={{ fontSize: 12, color: theme().colors.error }}>{labels.saveFailed}</Text>
      ) : null}
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        <Button
          variant="text"
          testID="nav-order-reset"
          label={labels.reset}
          disabled={saving()}
          onPress={() => {
            setDesktop(props.defaultDesktop);
            setMobile(props.mobile ? (props.defaultMobile ?? props.defaultDesktop) : null);
            props.onChanged?.(desktop(), mobile());
          }}
        />
        {props.onSave ? (
          <>
            <Button
              variant="text"
              label={labels.cancel}
              disabled={saving()}
              onPress={() => props.onDismiss?.()}
            />
            <Button testID="nav-order-save" variant="filled" label={labels.save} disabled={saving()} onPress={handleSave} />
          </>
        ) : (
          <Button variant="filled" label={labels.done} onPress={() => props.onDismiss?.()} />
        )}
      </View>
    </View>
  );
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

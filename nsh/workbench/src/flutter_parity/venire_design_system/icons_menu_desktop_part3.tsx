/**
 * Flutter -> NSH 1:1 parity for:
 * - `context_menu/venire_context_menu.dart`
 * - `context_menu/venire_context_menu_editor.dart`
 */
import { Text, View, context, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Chip, Divider, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  VenireContextMenuBucket, VenireContextMenuCapabilities, VenireContextMenuDefinition,
  VenireContextMenuEntry, VenireContextMenuLayout, VenireContextMenuPin,
  VenireContextMenuPlan, VenireContextMenuPlannedEntry, VenireContextMenuVisibility,
  reorderVenireContextMenuBucket, resolveVenireContextMenu, setVenireContextMenuIconOnly,
  setVenireContextMenuPin, setVenireContextMenuVisibility,
} from "./icons_menu_desktop_part2";

export interface VenireContextMenuEntryView {
  readonly key?: string; readonly label: string; readonly icon?: string;
  readonly subtitle?: string; readonly detail?: string; readonly checked?: boolean; readonly onPressed?: () => void;
}
export type VenireContextMenuViewOf = (entry: VenireContextMenuEntry) => VenireContextMenuEntryView;

export interface VenireMoreMenuItem {
  readonly key?: string; readonly label: string; readonly icon?: string;
  readonly subtitle?: string; readonly detail?: string; readonly checked?: boolean;
  readonly danger?: boolean; readonly sectionTitle?: string | null; readonly dividerBefore?: boolean;
  readonly onPressed?: (() => void) | null;
}

export const kVenireContextMenuCustomizeEntryId = "venire_ctx.customize";
const CUSTOMIZE_ENTRY = new VenireContextMenuEntry({
  id: kVenireContextMenuCustomizeEntryId,
  group: 4,
  defaultPin: VenireContextMenuPin.bottom,
  capabilities: new VenireContextMenuCapabilities({ canHide: false, canCollapse: false }),
});

export function withVenireContextMenuCustomizeEntry(definition: VenireContextMenuDefinition): VenireContextMenuDefinition {
  if (definition.entryById(kVenireContextMenuCustomizeEntryId) !== null) return definition;
  return new VenireContextMenuDefinition({
    scope: definition.scope, supportsIconStrip: definition.supportsIconStrip,
    entries: [...definition.entries, CUSTOMIZE_ENTRY],
  });
}

export function withVenireContextMenuCustomizeView(
  viewOf: VenireContextMenuViewOf, options: { label: string; onPressed: () => void },
): VenireContextMenuViewOf {
  return (entry) => entry.id === kVenireContextMenuCustomizeEntryId
    ? { key: "venire_ctx_customize", icon: "customize", label: options.label, onPressed: options.onPressed }
    : viewOf(entry);
}

export interface VenireContextMenuPreferencesData {
  readonly layoutOf: (scope: string) => VenireContextMenuLayout | null;
  readonly onCustomize?: (definition: VenireContextMenuDefinition) => void;
  readonly customizeLabel?: string;
}

const ContextMenuPrefsContext = context<VenireContextMenuPreferencesData | null>(null);
export interface VenireContextMenuPreferencesProps extends VenireContextMenuPreferencesData { readonly children?: JSX.Element; }
export function VenireContextMenuPreferences(props: VenireContextMenuPreferencesProps): JSX.Element {
  return (
    <ContextMenuPrefsContext.Provider value={{ layoutOf: props.layoutOf, onCustomize: props.onCustomize, customizeLabel: props.customizeLabel }}>
      {props.children}
    </ContextMenuPrefsContext.Provider>
  );
}
VenireContextMenuPreferences.maybeOf = (): VenireContextMenuPreferencesData | null => ContextMenuPrefsContext();

export function buildVenireContextMenuItems(
  plan: VenireContextMenuPlan, viewOf: VenireContextMenuViewOf,
  options?: { moreLabel?: string; onMore?: () => void; topSectionTitle?: string; listSectionTitle?: string; bottomSectionTitle?: string },
): VenireMoreMenuItem[] {
  const items: VenireMoreMenuItem[] = [];
  const hasPinnedRows = plan.topRows.length > 0 || plan.bottomRows.length > 0;
  const pushSection = (entries: readonly VenireContextMenuPlannedEntry[], title?: string) => {
    let sectionStart = true, lastGroup: number | null = null;
    for (let i = 0; i < entries.length; i++) {
      const p = entries[i], v = viewOf(p.entry);
      items.push({
        key: v.key ?? `venire_ctx_${p.entry.id}`, label: v.label, icon: v.icon,
        subtitle: v.subtitle, detail: v.detail, checked: v.checked, danger: p.entry.danger,
        sectionTitle: i === 0 ? title : null,
        dividerBefore: items.length > 0 && (sectionStart || (lastGroup !== null && lastGroup !== p.entry.group)),
        onPressed: p.entry.enabled ? v.onPressed ?? null : null,
      });
      lastGroup = p.entry.group; sectionStart = false;
    }
  };
  pushSection(plan.topRows, options?.topSectionTitle);
  pushSection(plan.list, hasPinnedRows ? options?.listSectionTitle : undefined);
  if (plan.collapsed.length > 0 && options?.onMore) {
    items.push({ key: "venire_ctx_more", label: options.moreLabel ?? "More", icon: "moreCircle", dividerBefore: items.length > 0, onPressed: options.onMore });
  }
  pushSection(plan.bottomRows, options?.bottomSectionTitle);
  return items;
}

export interface VenireContextMenuRequest {
  readonly definition: VenireContextMenuDefinition; readonly viewOf: VenireContextMenuViewOf;
  readonly layout?: VenireContextMenuLayout | null; readonly x: number; readonly y: number;
  readonly moreLabel?: string; readonly onCustomize?: () => void; readonly customizeLabel?: string;
}
export const activeContextMenuSignal = signal<VenireContextMenuRequest | null>(null);
export function showVenireContextMenu(request: VenireContextMenuRequest): void { activeContextMenuSignal.set(request); }
export function showVenireAnchoredContextMenu(request: VenireContextMenuRequest): void { activeContextMenuSignal.set(request); }

export interface VenireContextMenuButtonProps {
  readonly definitionBuilder: () => VenireContextMenuDefinition; readonly viewOfBuilder: () => VenireContextMenuViewOf;
  readonly layoutBuilder?: () => VenireContextMenuLayout | null; readonly onCustomize?: () => void;
  readonly customizeLabel?: string; readonly tooltip?: string; readonly size?: number;
  readonly moreLabel?: string; readonly enabled?: boolean; readonly child?: JSX.Element;
}

export function VenireContextMenuButton(props: VenireContextMenuButtonProps): JSX.Element {
  const theme = useVenireExpressiveTheme()();
  const enabled = props.enabled ?? true, size = props.size ?? 38;
  const openMenu = () => {
    if (!enabled) return;
    showVenireAnchoredContextMenu({
      definition: props.definitionBuilder(), viewOf: props.viewOfBuilder(),
      layout: props.layoutBuilder?.() ?? null, x: 0, y: size,
      moreLabel: props.moreLabel ?? "更多", onCustomize: props.onCustomize, customizeLabel: props.customizeLabel,
    });
  };
  const btnStyle: ViewStyle = {
    width: size, height: size, borderRadius: 14, backgroundColor: theme.colors.surfaceContainer,
    alignItems: "center", justifyContent: "center", opacity: enabled ? 1 : 0.38,
  };
  return (
    <View testID="venire_context_menu_button" role="button" accessibilityLabel={props.tooltip ?? "打开更多菜单"} accessibilityState={{ disabled: !enabled }} onPress={enabled ? openMenu : undefined} style={btnStyle}>
      {props.child ?? <VenireGlyph name="more" size={20} color={() => theme.colors.onSurfaceVariant} />}
    </View>
  );
}

export interface VenireContextMenuRegionProps {
  readonly definition: () => VenireContextMenuDefinition; readonly viewOf: VenireContextMenuViewOf;
  readonly enabled?: boolean; readonly semanticsLabel?: string; readonly moreLabel?: string; readonly children?: JSX.Element;
}
export function VenireContextMenuRegion(props: VenireContextMenuRegionProps): JSX.Element {
  if (!(props.enabled ?? true)) return <View>{props.children}</View>;
  return (
    <View role="button" accessibilityLabel={props.semanticsLabel ?? "打开上下文菜单"} onPress={() => showVenireContextMenu({ definition: props.definition(), viewOf: props.viewOf, x: 0, y: 0, moreLabel: props.moreLabel })}>
      {props.children}
    </View>
  );
}

export interface VenireGestureContextMenuRegionProps {
  readonly onOpen: (x: number, y: number) => void; readonly enabled?: boolean;
  readonly semanticsLabel?: string; readonly children?: JSX.Element;
}
export function VenireGestureContextMenuRegion(props: VenireGestureContextMenuRegionProps): JSX.Element {
  if (!(props.enabled ?? true)) return <View>{props.children}</View>;
  let lastOpenedAt = 0;
  return (
    <View role="button" accessibilityLabel={props.semanticsLabel ?? "打开菜单"} onPress={() => { const now = Date.now(); if (now - lastOpenedAt < 120) return; lastOpenedAt = now; props.onOpen(0, 0); }}>
      {props.children}
    </View>
  );
}

export interface VenireContextMenuEditorProps {
  readonly definition: VenireContextMenuDefinition; readonly initialLayout: VenireContextMenuLayout | null;
  readonly viewOf: VenireContextMenuViewOf; readonly onChanged: (layout: VenireContextMenuLayout) => void;
  readonly onClose?: () => void; readonly title?: string; readonly subtitle?: string; readonly customizeLabel?: string;
}

export function showVenireContextMenuCustomizeSheet(props: VenireContextMenuEditorProps): JSX.Element {
  const effectiveDef = withVenireContextMenuCustomizeEntry(props.definition);
  const effectiveViewOf = withVenireContextMenuCustomizeView(props.viewOf, { label: props.customizeLabel ?? "Customize this menu…", onPressed: () => undefined });
  const layoutSig = signal<VenireContextMenuLayout>(props.initialLayout ?? new VenireContextMenuLayout());
  const apply = (next: VenireContextMenuLayout) => { layoutSig.set(next); props.onChanged(next); };
  const c = useVenireExpressiveTheme()().colors;
  const plan = resolveVenireContextMenu(effectiveDef, layoutSig(), { maxStripItems: 1 << 20 });
  const sections: readonly [string, VenireContextMenuBucket, readonly VenireContextMenuPlannedEntry[]][] = [
    ["顶部固定", VenireContextMenuBucket.top, [...plan.topStrip, ...plan.topRows]],
    ["常规列表", VenireContextMenuBucket.list, plan.list],
    ["折叠到子菜单", VenireContextMenuBucket.collapsed, plan.collapsed],
    ["底部固定", VenireContextMenuBucket.bottom, [...plan.bottomRows, ...plan.bottomStrip]],
  ];

  return (
    <View testID="venire_context_menu_customize_sheet" style={{ padding: 16, borderRadius: 20, backgroundColor: c.surfaceContainerLow, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: c.onSurface }}>{props.title ?? "自定义菜单"}</Text>
          <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{props.subtitle ?? "支持顶部固定、常规列表、底部固定三段布局与独立排序"}</Text>
        </View>
        <Button variant="text" size="small" label="恢复默认" accessibilityLabel="恢复默认菜单布局" onPress={() => apply(new VenireContextMenuLayout())} />
        {props.onClose ? (
          <IconButton
            variant="tonal"
            size="small"
            accessibilityLabel="完成自定义"
            icon={<VenireGlyph name="check" size={16} color={c.onSecondaryContainer} />}
            onPress={props.onClose}
          />
        ) : null}
      </View>
      {sections.map(([sectionTitle, bucket, entries]) =>
        entries.length === 0 ? null : (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: c.primary }}>{sectionTitle}</Text>
            <View style={{ borderRadius: 16, backgroundColor: c.surface, overflow: "hidden" }}>
              {entries.map((planned, i) => {
                const entry = planned.entry, view = effectiveViewOf(entry);
                const isPinned = planned.pin !== VenireContextMenuPin.none;
                return (
                  <View>
                    {i > 0 ? <Divider /> : null}
                    <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 6 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <View role="button" accessibilityLabel="上移条目" onPress={i > 0 ? () => apply(reorderVenireContextMenuBucket(effectiveDef, layoutSig(), bucket, i, i - 1)) : undefined}>
                          <Text style={{ fontSize: 12, color: i > 0 ? c.onSurfaceVariant : c.surfaceContainerHighest }}>▲</Text>
                        </View>
                        <View role="button" accessibilityLabel="下移条目" onPress={i < entries.length - 1 ? () => apply(reorderVenireContextMenuBucket(effectiveDef, layoutSig(), bucket, i, i + 1)) : undefined}>
                          <Text style={{ fontSize: 12, color: i < entries.length - 1 ? c.onSurfaceVariant : c.surfaceContainerHighest }}>▼</Text>
                        </View>
                        <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: c.onSurface }}>{view.label}</Text>
                        {entry.capabilities.canHide ? (
                          <Button variant="text" size="small" label="隐藏" accessibilityLabel={`隐藏${view.label}`} onPress={() => apply(setVenireContextMenuVisibility(effectiveDef, layoutSig(), entry.id, VenireContextMenuVisibility.hidden))} />
                        ) : null}
                      </View>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                        {entry.capabilities.canPin ? (
                          <>
                            <Chip label="置顶" selected={planned.pin === VenireContextMenuPin.top} onPress={() => apply(setVenireContextMenuPin(effectiveDef, layoutSig(), entry.id, VenireContextMenuPin.top))} />
                            <Chip label="常规" selected={planned.pin === VenireContextMenuPin.none} onPress={() => apply(setVenireContextMenuPin(effectiveDef, layoutSig(), entry.id, VenireContextMenuPin.none))} />
                            <Chip label="置底" selected={planned.pin === VenireContextMenuPin.bottom} onPress={() => apply(setVenireContextMenuPin(effectiveDef, layoutSig(), entry.id, VenireContextMenuPin.bottom))} />
                          </>
                        ) : null}
                        {isPinned && effectiveDef.supportsIconStrip && entry.capabilities.canIconOnly ? (
                          <Chip label="图标条" selected={planned.iconOnly} onPress={() => apply(setVenireContextMenuIconOnly(effectiveDef, layoutSig(), entry.id, !planned.iconOnly))} />
                        ) : null}
                        {!isPinned && entry.capabilities.canCollapse ? (
                          <Chip label="折叠" selected={bucket === VenireContextMenuBucket.collapsed} onPress={() => apply(setVenireContextMenuVisibility(effectiveDef, layoutSig(), entry.id, bucket === VenireContextMenuBucket.collapsed ? VenireContextMenuVisibility.normal : VenireContextMenuVisibility.collapsed))} />
                        ) : null}
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ),
      )}
      {plan.hidden.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: c.onSurfaceVariant }}>已隐藏</Text>
          <View style={{ borderRadius: 16, backgroundColor: c.surface, overflow: "hidden" }}>
            {plan.hidden.map((id, i) => {
              const entry = effectiveDef.entryById(id); if (!entry) return null;
              const view = effectiveViewOf(entry);
              return (
                <View>
                  {i > 0 ? <Divider /> : null}
                  <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
                    <Text style={{ flex: 1, fontSize: 13, color: c.onSurfaceVariant }}>{view.label}</Text>
                    <Button variant="text" size="small" label="恢复显示" accessibilityLabel={`恢复显示${view.label}`} onPress={() => apply(setVenireContextMenuVisibility(effectiveDef, layoutSig(), id, VenireContextMenuVisibility.normal))} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

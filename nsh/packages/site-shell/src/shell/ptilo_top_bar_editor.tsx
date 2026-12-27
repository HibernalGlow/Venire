/**
 * Non-generated NSH 1:1 port of Flutter's:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_virtual_top_bar_settings_page.dart`
 *
 * Writes directly into the shared `freyaSharedStore` (`navigation.topBarCustomization`
 * and `navigation.mobileBubblePlacement`) — never maintains a second config store.
 */

import { signal, Text, View } from "nsh";
import {
  resolveChromePalette,
  type ChromeGlyphName,
  type VenireThemeMode,
} from "../../../venire-ui/src/components/chrome/chrome_tokens";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../../../venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../../../venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  hasTopBarPageOverride,
  labelOfPtiloTopBarPage,
  normalizeTopBarRules,
  PTILO_HEADER_ITEM_PLACEMENT_LABELS,
  PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS,
  PTILO_TOP_BAR_PAGE_IDS,
  PTILO_TOP_BAR_TAB_MODE_LABELS,
  resolveTopBarZoneForPage,
  withTopBarDefault,
  withTopBarPageOverride,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
  type PtiloMobileBubblePlacement,
  type PtiloTopBarCustomization,
  type PtiloTopBarTabMode,
  type PtiloTopBarZoneConfig,
} from "./ptilo_top_bar_config";

export interface PtiloTopBarEditorActionMeta {
  readonly id: string;
  readonly label: string;
  readonly glyph: ChromeGlyphName;
  readonly defaultPlacement: PtiloHeaderItemPlacement;
  readonly isSlotPlaceholder?: boolean;
}

export interface PtiloTopBarCustomizerPanelProps {
  readonly pageId: string;
  readonly customization: () => PtiloTopBarCustomization;
  readonly bubblePlacement: () => PtiloMobileBubblePlacement;
  readonly topBarActionMetas: readonly PtiloTopBarEditorActionMeta[];
  readonly pageActionMetas?: readonly PtiloTopBarEditorActionMeta[];
  readonly sampleTabs: readonly VenireSegmentOption<string>[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onSave: (
    next: PtiloTopBarCustomization,
    nextBubblePlacement: PtiloMobileBubblePlacement,
  ) => void | Promise<void>;
  readonly onCancel?: () => void;
  /** Optional callback fired on every draft change so host preview stays synced. */
  readonly onDraftChange?: (
    draft: PtiloTopBarCustomization,
    bubblePlacement: PtiloMobileBubblePlacement,
  ) => void;
  readonly initialScope?: "currentPage" | "globalDefault";
  readonly initialSection?: "layout" | "topBar" | "pageActions";
  readonly previewLayout?: () => "desktop" | "mobile";
}

type EditorSectionId = "layout" | "topBar" | "pageActions";

function toAvailable(
  metas: readonly PtiloTopBarEditorActionMeta[],
): PtiloAvailableActionDescriptor[] {
  return metas.map((m) => ({
    id: m.id,
    defaultPlacement: m.defaultPlacement,
    isSlotPlaceholder: m.isSlotPlaceholder,
  }));
}

function CompactToggleTag(props: {
  readonly testID?: string;
  readonly label: string;
  readonly selected: () => boolean;
  readonly onPress: () => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class="flex-row items-center px-[10px] py-[6px]"
      style={{
        borderRadius: 12,
        backgroundColor: props.selected()
          ? palette().secondaryContainer
          : palette().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: props.selected()
          ? palette().primary
          : palette().outlineVariant,
        gap: 4,
      }}
    >
      <Text
        class="text-[12px] font-semibold"
        style={{
          color: props.selected()
            ? palette().onSecondaryContainer
            : palette().onSurfaceVariant,
        }}
      >
        {props.selected() ? `${props.label} ✓` : props.label}
      </Text>
    </View>
  );
}

export function PtiloTopBarShapeToggleStrip(props: {
  readonly metas: readonly PtiloTopBarEditorActionMeta[];
  readonly rules: () => readonly PtiloHeaderItemRule[];
  readonly onToggleShape: (id: string, shaped: boolean) => void;
  readonly onSetAll: (shaped: boolean) => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  const nonSlotItems = () => {
    const byId = new Map(props.metas.map((m) => [m.id, m]));
    return props
      .rules()
      .map((r) => ({ rule: r, meta: byId.get(r.id) }))
      .filter(
        (x): x is { rule: PtiloHeaderItemRule; meta: PtiloTopBarEditorActionMeta } =>
          Boolean(x.meta && !x.meta.isSlotPlaceholder),
      );
  };
  const shapedCount = () => nonSlotItems().filter((x) => x.rule.shaped).length;
  const allShaped = () =>
    nonSlotItems().length > 0 && shapedCount() === nonSlotItems().length;

  return (
    <View
      class="w-full px-[12px] py-[9px]"
      style={{
        borderRadius: 16,
        backgroundColor: palette().surfaceContainer,
        gap: 8,
      }}
    >
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center" style={{ gap: 6 }}>
          <Text
            class="text-[12px] font-bold"
            style={{ color: palette().onSurface }}
          >
            连接形状
          </Text>
          <View
            class="px-[6px] py-[1px]"
            style={{
              borderRadius: 999,
              backgroundColor: palette().secondaryContainer,
            }}
          >
            <Text
              class="text-[10px] font-bold"
              style={{ color: palette().onSecondaryContainer }}
            >
              {`${shapedCount()}/${nonSlotItems().length}`}
            </Text>
          </View>
        </View>
        <View
          testID="topcustom-shape-toggle-all"
          role="button"
          accessibilityLabel={allShaped() ? "全独立" : "全连接"}
          onPress={() => props.onSetAll(!allShaped())}
          class="px-[8px] py-[2px]"
          style={{ borderRadius: 8 }}
        >
          <Text
            class="text-[11px] font-bold"
            style={{ color: palette().primary }}
          >
            {allShaped() ? "全独立" : "全连接"}
          </Text>
        </View>
      </View>

      <View class="w-full flex-row flex-wrap items-center" style={{ gap: 6 }}>
        {nonSlotItems().map(({ rule, meta }) => (
          <View
            testID={`topcustom-shape-${meta.id}`}
            role="button"
            accessibilityLabel={`${meta.label} 连接形状`}
            onPress={() => props.onToggleShape(meta.id, !rule.shaped)}
            class="px-[10px] py-[5px]"
            style={{
              borderRadius: rule.shaped ? 10 : 999,
              backgroundColor: rule.shaped
                ? palette().secondaryContainer
                : palette().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: rule.shaped
                ? palette().primary
                : palette().outlineVariant,
            }}
          >
            <Text
              class="text-[11px] font-semibold"
              style={{
                color: rule.shaped
                  ? palette().onSecondaryContainer
                  : palette().onSurfaceVariant,
              }}
            >
              {meta.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ActionRuleListEditor(props: {
  readonly metas: readonly PtiloTopBarEditorActionMeta[];
  readonly rules: () => readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}) {
  const palette = () => resolveChromePalette(props.isDark(), props.themeMode());
  const byId = () => new Map(props.metas.map((m) => [m.id, m]));

  const updateRule = (idx: number, patch: Partial<PtiloHeaderItemRule>) => {
    const next = props.rules().map((r, i) => (i === idx ? { ...r, ...patch } : { ...r }));
    props.onChangeRules(next);
  };

  const moveRule = (idx: number, delta: number) => {
    const list = props.rules().map((r) => ({ ...r }));
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx];
    list[idx] = list[target];
    list[target] = tmp;
    props.onChangeRules(list);
  };

  return (
    <View class="w-full" style={{ gap: 6 }}>
      {props.rules().map((rule, idx) => {
        const meta = byId().get(rule.id);
        const label = meta?.label ?? rule.id;
        const isSlot = Boolean(meta?.isSlotPlaceholder);
        const placements: PtiloHeaderItemPlacement[] = isSlot
          ? ["visible", "hidden"]
          : ["visible", "overflow", "hidden"];

        return (
          <View
            class="w-full flex-row items-center justify-between px-[12px] py-[8px]"
            style={{
              borderRadius: 14,
              backgroundColor: palette().surfaceContainer,
              borderWidth: 1,
              borderColor: palette().outlineVariant,
              gap: 8,
            }}
          >
            <View class="flex-row items-center" style={{ gap: 6 }}>
              <View class="flex-row items-center" style={{ gap: 2 }}>
                <View
                  role="button"
                  accessibilityLabel={`上移 ${label}`}
                  onPress={() => moveRule(idx, -1)}
                  class="px-[6px] py-[2px]"
                  style={{
                    borderRadius: 6,
                    backgroundColor: palette().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[11px] font-bold"
                    style={{ color: palette().onSurfaceVariant }}
                  >
                    {"↑"}
                  </Text>
                </View>
                <View
                  role="button"
                  accessibilityLabel={`下移 ${label}`}
                  onPress={() => moveRule(idx, 1)}
                  class="px-[6px] py-[2px]"
                  style={{
                    borderRadius: 6,
                    backgroundColor: palette().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[11px] font-bold"
                    style={{ color: palette().onSurfaceVariant }}
                  >
                    {"↓"}
                  </Text>
                </View>
              </View>
              <Text
                class="text-[12px] font-semibold"
                style={{ color: palette().onSurface }}
              >
                {label}
              </Text>
            </View>

            <View class="flex-row items-center" style={{ gap: 4 }}>
              {placements.map((p) => {
                const active = rule.placement === p;
                return (
                  <View
                    testID={`topcustom-rule-${rule.id}-${p}`}
                    role="button"
                    accessibilityLabel={`${label} ${PTILO_HEADER_ITEM_PLACEMENT_LABELS[p]}`}
                    onPress={() => updateRule(idx, { placement: p })}
                    class="px-[8px] py-[4px]"
                    style={{
                      borderRadius: 999,
                      backgroundColor: active
                        ? palette().secondaryContainer
                        : palette().surfaceContainerHigh,
                    }}
                  >
                    <Text
                      class="text-[11px] font-semibold"
                      style={{
                        color: active
                          ? palette().onSecondaryContainer
                          : palette().onSurfaceVariant,
                      }}
                    >
                      {PTILO_HEADER_ITEM_PLACEMENT_LABELS[p]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function PtiloTopBarCustomizerPanel(props: PtiloTopBarCustomizerPanelProps) {
  const draft = signal<PtiloTopBarCustomization>(props.customization());
  const draftBubble = signal<PtiloMobileBubblePlacement>(props.bubblePlacement());
  const scope = signal<"currentPage" | "globalDefault">(
    props.initialScope ?? "currentPage",
  );
  const section = signal<EditorSectionId>(props.initialSection ?? "layout");
  const previewTab = signal<string>(props.sampleTabs[0]?.value ?? "recommend");
  const previewOverflowOpen = signal<boolean>(false);

  const mode = (): VenireThemeMode => props.themeMode?.() ?? "calm_m3e";
  const palette = () => resolveChromePalette(props.isDark(), mode());
  const pageTitle = () => labelOfPtiloTopBarPage(props.pageId);
  const isOverridden = () => hasTopBarPageOverride(draft(), props.pageId);

  const activeConfig = (): PtiloTopBarZoneConfig =>
    scope() === "globalDefault"
      ? draft().defaultConfig
      : resolveTopBarZoneForPage(draft(), props.pageId);

  const notifyDraft = (
    nextDraft: PtiloTopBarCustomization,
    nextBubble: PtiloMobileBubblePlacement,
  ) => {
    draft.set(nextDraft);
    draftBubble.set(nextBubble);
    props.onDraftChange?.(nextDraft, nextBubble);
  };

  const updateActiveConfig = (
    transform: (cur: PtiloTopBarZoneConfig) => PtiloTopBarZoneConfig,
  ) => {
    const cur = draft();
    const next =
      scope() === "globalDefault"
        ? withTopBarDefault(cur, transform(cur.defaultConfig))
        : withTopBarPageOverride(
            cur,
            props.pageId,
            transform(resolveTopBarZoneForPage(cur, props.pageId)),
          );
    notifyDraft(next, draftBubble());
  };

  const normalizedTopRules = () =>
    normalizeTopBarRules(
      activeConfig().topBarActions,
      toAvailable(props.topBarActionMetas),
    );

  const normalizedPageRules = () =>
    normalizeTopBarRules(
      activeConfig().pageActions,
      toAvailable(props.pageActionMetas ?? []),
    );

  const previewActions = (): PtiloTopBarActionItem[] =>
    props.topBarActionMetas.map((m) => ({
      id: m.id,
      glyph: m.glyph,
      defaultPlacement: m.defaultPlacement,
      isSlotPlaceholder: m.isSlotPlaceholder,
      onPress: () => {},
    }));

  const handleReset = () => {
    const cur = draft();
    const next =
      scope() === "globalDefault"
        ? withTopBarDefault(cur, DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG)
        : clearTopBarPageOverride(cur, props.pageId);
    notifyDraft(next, draftBubble());
  };

  const handleSave = () => {
    props.onSave(draft(), draftBubble());
  };

  const tabModes: readonly PtiloTopBarTabMode[] = [
    "expanded",
    "compact",
    "selectedOnly",
  ];
  const bubbleModes: readonly PtiloMobileBubblePlacement[] = [
    "inTopBar",
    "inBottomDock",
    "floatingAboveDock",
  ];

  const hasPageActions = (props.pageActionMetas?.length ?? 0) > 0;
  const availableSections: readonly { readonly id: EditorSectionId; readonly label: string }[] = [
    { id: "layout", label: "布局" },
    { id: "topBar", label: "顶栏按钮" },
    ...(hasPageActions ? [{ id: "pageActions" as const, label: "页面按钮" }] : []),
  ];

  return (
    <View
      class="w-full px-[16px] py-[14px]"
      style={{
        borderRadius: 22,
        backgroundColor: palette().surfaceLow,
        borderWidth: 1,
        borderColor: palette().outlineVariant,
        gap: 10,
      }}
    >
      {/* Header + Scope Switcher */}
      <View class="w-full flex-row items-center justify-between">
        <Text
          class="text-[16px] font-bold"
          style={{ color: palette().onSurface }}
        >
          顶部功能区
        </Text>
        <View class="flex-row items-center" style={{ gap: 2 }}>
          <View
            testID="topcustom-scope-page"
            role="button"
            accessibilityLabel={`当前页 ${pageTitle()}`}
            onPress={() => scope.set("currentPage")}
            class="px-[10px] py-[5px]"
            style={{
              borderTopLeftRadius: 15,
              borderBottomLeftRadius: 15,
              borderTopRightRadius: 6,
              borderBottomRightRadius: 6,
              backgroundColor:
                scope() === "currentPage"
                  ? palette().secondaryContainer
                  : palette().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[12px] font-semibold"
              style={{
                color:
                  scope() === "currentPage"
                    ? palette().onSecondaryContainer
                    : palette().onSurfaceVariant,
              }}
            >
              {pageTitle()}
            </Text>
          </View>
          <View
            testID="topcustom-scope-global"
            role="button"
            accessibilityLabel="全局默认"
            onPress={() => scope.set("globalDefault")}
            class="px-[10px] py-[5px]"
            style={{
              borderTopLeftRadius: 6,
              borderBottomLeftRadius: 6,
              borderTopRightRadius: 15,
              borderBottomRightRadius: 15,
              backgroundColor:
                scope() === "globalDefault"
                  ? palette().secondaryContainer
                  : palette().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[12px] font-semibold"
              style={{
                color:
                  scope() === "globalDefault"
                    ? palette().onSecondaryContainer
                    : palette().onSurfaceVariant,
              }}
            >
              全局
            </Text>
          </View>
        </View>
      </View>

      {/* Override Status Strip */}
      {scope() === "currentPage" ? (
        <View
          class="w-full px-[10px] py-[5px]"
          style={{
            borderRadius: 10,
            backgroundColor: isOverridden()
              ? palette().secondaryContainer
              : palette().surfaceContainerHigh,
          }}
        >
          <Text
            class="text-[11px] font-semibold"
            style={{
              color: isOverridden()
                ? palette().onSecondaryContainer
                : palette().onSurfaceVariant,
            }}
          >
            {isOverridden()
              ? `「${pageTitle()}」已独立覆盖`
              : "继承全局默认，修改即自动独立覆盖"}
          </Text>
        </View>
      ) : null}

      {/* Live Preview Card */}
      <View
        class="w-full px-[10px] py-[8px]"
        style={{
          borderRadius: 16,
          backgroundColor: palette().surface,
          borderWidth: 1,
          borderColor: palette().outlineVariant,
          gap: 6,
        }}
      >
        <Text
          class="text-[11px] font-semibold"
          style={{ color: palette().primary }}
        >
          实时预览（可点击切换）
        </Text>
        <PtiloTopBar
          title={() => pageTitle()}
          badgeIcon={() => "sparkle"}
          badgeFamily={() => "blue"}
          isDark={props.isDark}
          themeMode={mode}
          tabs={props.sampleTabs}
          selectedTab={previewTab}
          onSelectTab={(v) => previewTab.set(v)}
          actions={previewActions()}
          zoneConfig={activeConfig}
          bubblePlacement={draftBubble}
          bubbleBadgeText={() => "+1"}
          layout={props.previewLayout}
          overflowOpen={previewOverflowOpen}
          onToggleOverflow={() => previewOverflowOpen.set(!previewOverflowOpen())}
        />
      </View>

      {/* Section Switcher */}
      <View class="flex-row items-center" style={{ gap: 4 }}>
        {availableSections.map((s) => {
          const active = section() === s.id;
          return (
            <View
              testID={`topcustom-section-${s.id}`}
              role="button"
              accessibilityLabel={s.label}
              onPress={() => section.set(s.id)}
              class="px-[12px] py-[6px]"
              style={{
                borderRadius: 999,
                backgroundColor: active
                  ? palette().secondaryContainer
                  : palette().surfaceContainerHigh,
              }}
            >
              <Text
                class="text-[12px] font-semibold"
                style={{
                  color: active
                    ? palette().onSecondaryContainer
                    : palette().onSurfaceVariant,
                }}
              >
                {s.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Section Content */}
      {section() === "layout" ? (
        <View
          class="w-full px-[12px] py-[10px]"
          style={{
            borderRadius: 16,
            backgroundColor: palette().surfaceContainer,
            gap: 10,
          }}
        >
          <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
            <CompactToggleTag
              testID="topcustom-toggle-search"
              label="顶栏嵌入搜索框"
              selected={() => activeConfig().showSearchBox}
              onPress={() =>
                updateActiveConfig((c) => ({
                  ...c,
                  showSearchBox: !c.showSearchBox,
                }))
              }
              isDark={props.isDark}
              themeMode={mode}
            />
            <CompactToggleTag
              testID="topcustom-toggle-merge"
              label="合并为单行"
              selected={() => activeConfig().mergeHeaderRows}
              onPress={() =>
                updateActiveConfig((c) => ({
                  ...c,
                  mergeHeaderRows: !c.mergeHeaderRows,
                }))
              }
              isDark={props.isDark}
              themeMode={mode}
            />
          </View>

          <View class="flex-row items-center justify-between">
            <Text
              class="text-[12px] font-bold"
              style={{ color: palette().onSurface }}
            >
              气泡摆位
            </Text>
            <View class="flex-row items-center" style={{ gap: 4 }}>
              {bubbleModes.map((bm) => (
                <View
                  testID={`topcustom-bubble-${bm}`}
                  role="button"
                  accessibilityLabel={`气泡 ${PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS[bm]}`}
                  onPress={() => notifyDraft(draft(), bm)}
                  class="px-[9px] py-[4px]"
                  style={{
                    borderRadius: 999,
                    backgroundColor:
                      draftBubble() === bm
                        ? palette().secondaryContainer
                        : palette().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[11px] font-semibold"
                    style={{
                      color:
                        draftBubble() === bm
                          ? palette().onSecondaryContainer
                          : palette().onSurfaceVariant,
                    }}
                  >
                    {PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS[bm]}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View class="flex-row items-center justify-between">
            <Text
              class="text-[12px] font-bold"
              style={{ color: palette().onSurface }}
            >
              Tab 样式
            </Text>
            <View class="flex-row items-center" style={{ gap: 4 }}>
              {tabModes.map((tm) => (
                <View
                  testID={`topcustom-tabmode-${tm}`}
                  role="button"
                  accessibilityLabel={`Tab ${PTILO_TOP_BAR_TAB_MODE_LABELS[tm]}`}
                  onPress={() =>
                    updateActiveConfig((c) => ({ ...c, tabDisplayMode: tm }))
                  }
                  class="px-[9px] py-[4px]"
                  style={{
                    borderRadius: 999,
                    backgroundColor:
                      activeConfig().tabDisplayMode === tm
                        ? palette().secondaryContainer
                        : palette().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class="text-[11px] font-semibold"
                    style={{
                      color:
                        activeConfig().tabDisplayMode === tm
                          ? palette().onSecondaryContainer
                          : palette().onSurfaceVariant,
                    }}
                  >
                    {PTILO_TOP_BAR_TAB_MODE_LABELS[tm]}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {section() === "topBar" ? (
        <View class="w-full" style={{ gap: 8 }}>
          <PtiloTopBarShapeToggleStrip
            metas={props.topBarActionMetas}
            rules={normalizedTopRules}
            onToggleShape={(id, shaped) =>
              updateActiveConfig((c) => ({
                ...c,
                topBarActions: normalizedTopRules().map((r) =>
                  r.id === id ? { ...r, shaped } : r,
                ),
              }))
            }
            onSetAll={(shaped) =>
              updateActiveConfig((c) => ({
                ...c,
                topBarActions: normalizedTopRules().map((r) => ({ ...r, shaped })),
              }))
            }
            isDark={props.isDark}
            themeMode={mode}
          />
          <ActionRuleListEditor
            metas={props.topBarActionMetas}
            rules={normalizedTopRules}
            onChangeRules={(next) =>
              updateActiveConfig((c) => ({ ...c, topBarActions: next }))
            }
            isDark={props.isDark}
            themeMode={mode}
          />
        </View>
      ) : null}

      {section() === "pageActions" && hasPageActions ? (
        <View class="w-full" style={{ gap: 8 }}>
          <PtiloTopBarShapeToggleStrip
            metas={props.pageActionMetas!}
            rules={normalizedPageRules}
            onToggleShape={(id, shaped) =>
              updateActiveConfig((c) => ({
                ...c,
                pageActions: normalizedPageRules().map((r) =>
                  r.id === id ? { ...r, shaped } : r,
                ),
              }))
            }
            onSetAll={(shaped) =>
              updateActiveConfig((c) => ({
                ...c,
                pageActions: normalizedPageRules().map((r) => ({ ...r, shaped })),
              }))
            }
            isDark={props.isDark}
            themeMode={mode}
          />
          <ActionRuleListEditor
            metas={props.pageActionMetas!}
            rules={normalizedPageRules}
            onChangeRules={(next) =>
              updateActiveConfig((c) => ({ ...c, pageActions: next }))
            }
            isDark={props.isDark}
            themeMode={mode}
          />
        </View>
      ) : null}

      {/* Footer Actions */}
      <View class="w-full flex-row items-center justify-between pt-[4px]">
        <View
          testID="topcustom-reset"
          role="button"
          accessibilityLabel={scope() === "globalDefault" ? "重置全局" : "跟随默认"}
          onPress={handleReset}
          class="px-[10px] py-[6px]"
          style={{ borderRadius: 10 }}
        >
          <Text
            class="text-[12px] font-semibold"
            style={{ color: palette().primary }}
          >
            {scope() === "globalDefault" ? "重置全局" : "跟随默认"}
          </Text>
        </View>
        <View class="flex-row items-center" style={{ gap: 8 }}>
          {props.onCancel ? (
            <View
              testID="topcustom-cancel"
              role="button"
              accessibilityLabel="取消"
              onPress={props.onCancel}
              class="px-[12px] py-[7px]"
              style={{
                borderRadius: 999,
                backgroundColor: palette().surfaceContainerHigh,
              }}
            >
              <Text
                class="text-[12px] font-semibold"
                style={{ color: palette().onSurface }}
              >
                取消
              </Text>
            </View>
          ) : null}
          <View
            testID="topcustom-save"
            role="button"
            accessibilityLabel="保存应用"
            onPress={handleSave}
            class="px-[14px] py-[7px]"
            style={{
              borderRadius: 999,
              backgroundColor: palette().primary,
            }}
          >
            <Text
              class="text-[12px] font-bold"
              style={{ color: palette().onPrimary }}
            >
              保存应用
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export interface PtiloVirtualTopBarSettingsPanelProps {
  readonly customization: () => PtiloTopBarCustomization;
  readonly bubblePlacement: () => PtiloMobileBubblePlacement;
  readonly topBarActionMetas: readonly PtiloTopBarEditorActionMeta[];
  readonly sampleTabs: readonly VenireSegmentOption<string>[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onUpdateCustomization: (
    next: PtiloTopBarCustomization,
  ) => void | Promise<void>;
  readonly onUpdateBubblePlacement: (
    next: PtiloMobileBubblePlacement,
  ) => void | Promise<void>;
}

/**
 * Non-generated NSH port of `PtiloVirtualTopBarSettingsPage` — manages global
 * default top bar settings and lists per-page overrides with one-click reset.
 */
export function PtiloVirtualTopBarSettingsPanel(
  props: PtiloVirtualTopBarSettingsPanelProps,
) {
  const mode = (): VenireThemeMode => props.themeMode?.() ?? "calm_m3e";
  const palette = () => resolveChromePalette(props.isDark(), mode());

  return (
    <View class="w-full" style={{ gap: 12 }}>
      <PtiloTopBarCustomizerPanel
        pageId="recommend"
        initialScope="globalDefault"
        customization={props.customization}
        bubblePlacement={props.bubblePlacement}
        topBarActionMetas={props.topBarActionMetas}
        sampleTabs={props.sampleTabs}
        isDark={props.isDark}
        themeMode={mode}
        onSave={async (next, bubble) => {
          await props.onUpdateCustomization(next);
          await props.onUpdateBubblePlacement(bubble);
        }}
      />

      <View
        class="w-full px-[14px] py-[10px]"
        style={{
          borderRadius: 18,
          backgroundColor: palette().surfaceContainer,
          gap: 6,
        }}
      >
        <Text
          class="text-[13px] font-bold"
          style={{ color: palette().primary }}
        >
          各页面独立覆盖状态
        </Text>
        {PTILO_TOP_BAR_PAGE_IDS.slice(0, 8).map((pageId) => {
          const overridden = () => hasTopBarPageOverride(props.customization(), pageId);
          return (
            <View
              class="w-full flex-row items-center justify-between py-[4px]"
              style={{
                borderBottomWidth: 1,
                borderColor: palette().outlineVariant,
              }}
            >
              <View>
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: palette().onSurface }}
                >
                  {labelOfPtiloTopBarPage(pageId)}
                </Text>
                <Text
                  class="text-[10px]"
                  style={{
                    color: overridden()
                      ? palette().primary
                      : palette().onSurfaceVariant,
                  }}
                >
                  {overridden() ? "已启用独立覆盖" : "跟随全局默认"}
                </Text>
              </View>
              {overridden() ? (
                <View
                  role="button"
                  accessibilityLabel={`恢复跟随默认 ${labelOfPtiloTopBarPage(pageId)}`}
                  onPress={() =>
                    props.onUpdateCustomization(
                      clearTopBarPageOverride(props.customization(), pageId),
                    )
                  }
                  class="px-[8px] py-[4px]"
                  style={{
                    borderRadius: 8,
                    backgroundColor: palette().secondaryContainer,
                  }}
                >
                  <Text
                    class="text-[11px] font-semibold"
                    style={{ color: palette().onSecondaryContainer }}
                  >
                    恢复跟随默认
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

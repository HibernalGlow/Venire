/**
 * Non-generated NSH port of Flutter's:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_virtual_top_bar_settings_page.dart`
 *
 * Generic M3 controls (`Card`, `ButtonGroup`, `ButtonGroupItem`, `Chip`,
 * `Badge`, `Button`, `IconButton`, `Divider`) are migrated to `nsh-m3@0.3.3`.
 * Writes directly into the shared `freyaSharedStore` (`navigation.topBarCustomization`
 * and `navigation.mobileBubblePlacement`) — never maintains a second config store.
 */

import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../../venire-ui/src/i18n/nsh_i18n";
import { signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import { ARROW_DOWNWARD, ARROW_UPWARD } from "nsh-m3/icons/rounded";
import {

  type ChromeGlyphName,
  type VenireThemeMode,
} from "../../../venire-ui/src/components/chrome/chrome_tokens";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../../../venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../../../venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  ROSSI_PAGE_EDGES, ROSSI_PAGE_STYLES,
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  hasTopBarPageOverride,
  labelOfPtiloTopBarPage,
  moveTopBarRule,
  normalizeTopBarRules,
  PTILO_HEADER_ITEM_PLACEMENT_LABELS,
  PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS,
  PTILO_TOP_BAR_PAGE_IDS,
  PTILO_TOP_BAR_TAB_MODE_LABELS,
  resolveTopBarZoneForPage,
  setTopBarRulePlacement,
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
  readonly liveStage?: boolean;
  readonly stageTitle?: () => string | undefined;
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
}) {
  return (
    <Chip
      testID={props.testID}
      variant="filter"
      label={props.selected() ? `${props.label} ✓` : props.label}
      accessibilityLabel={props.label}
      selected={props.selected()}
      onPress={props.onPress}
    />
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
  const theme = useVenireExpressiveTheme();
  const palette = () => theme().colors;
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
    <Card
      variant="filled"
      radius={16}
      containerColor="surfaceContainer"
      class="w-full"
    >
      <View class="w-full px-[12px] py-[9px]" style={{ gap: 8 }}>
        <View class="flex-row items-center justify-between">
          <View class="flex-row items-center" style={{ gap: 6 }}>
            <Text
              class="text-[12px] font-bold"
              style={{ color: palette().onSurface }}
            >
              连接形状
            </Text>
            <Badge
              inline={true}
              label={`${shapedCount()}/${nonSlotItems().length}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          </View>
          <Button
            testID="topcustom-shape-toggle-all"
            variant="text"
            size="extraSmall"
            label={allShaped() ? "全独立" : "全连接"}
            onPress={() => props.onSetAll(!allShaped())}
          />
        </View>

        <View class="w-full flex-row flex-wrap items-center" style={{ gap: 6 }}>
          {nonSlotItems().map(({ rule, meta }) => (
            <Chip
              testID={`topcustom-shape-${meta.id}`}
              variant="filter"
              label={meta.label}
              selected={rule.shaped}
              onPress={() => props.onToggleShape(meta.id, !rule.shaped)}
            />
          ))}
        </View>
      </View>
    </Card>
  );
}

function ActionRuleListEditor(props: {
  readonly metas: readonly PtiloTopBarEditorActionMeta[];
  readonly rules: () => readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
  readonly isDark: () => boolean;
  readonly themeMode: () => VenireThemeMode;
}) {
  const theme = useVenireExpressiveTheme();
  const palette = () => theme().colors;
  const byId = () => new Map(props.metas.map((m) => [m.id, m]));
  const available = () => toAvailable(props.metas);

  const updateRulePlacement = (id: string, placement: PtiloHeaderItemPlacement) => {
    props.onChangeRules(
      setTopBarRulePlacement(props.rules(), id, placement, available()),
    );
  };

  const moveRule = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= props.rules().length) return;
    props.onChangeRules(moveTopBarRule(props.rules(), idx, target));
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
        const isFirst = idx === 0;
        const isLast = idx === props.rules().length - 1;

        return (
          <Card
            variant="outlined"
            radius={14}
            containerColor="surfaceContainer"
            class="w-full"
          >
            <View
              class="w-full flex-row flex-wrap items-center justify-between px-[12px] py-[8px]"
              style={{ gap: 8 }}
            >
              <View class="flex-row items-center" style={{ gap: 6 }}>
                <View class="flex-row items-center" style={{ gap: 2 }}>
                  <IconButton
                    accessibilityLabel={`上移 ${label}`}
                    variant="tonal"
                    size="extraSmall"
                    shape="square"
                    disabled={isFirst}
                    onPress={() => moveRule(idx, -1)}
                  >
                    <Icon source={ARROW_UPWARD} size={14} color={palette().onSurfaceVariant} />
                  </IconButton>
                  <IconButton
                    accessibilityLabel={`下移 ${label}`}
                    variant="tonal"
                    size="extraSmall"
                    shape="square"
                    disabled={isLast}
                    onPress={() => moveRule(idx, 1)}
                  >
                    <Icon source={ARROW_DOWNWARD} size={14} color={palette().onSurfaceVariant} />
                  </IconButton>
                </View>
                <Text
                  class="text-[12px] font-semibold"
                  style={{ color: palette().onSurface }}
                >
                  {label}
                </Text>
              </View>

              <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                {placements.map((p) => (
                  <ButtonGroupItem
                    testID={`topcustom-rule-${rule.id}-${p}`}
                    label={PTILO_HEADER_ITEM_PLACEMENT_LABELS[p]}
                    selected={rule.placement === p}
                    onPress={() => updateRulePlacement(rule.id, p)}
                  />
                ))}
              </ButtonGroup>
            </View>
          </Card>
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
  const theme = useVenireExpressiveTheme();
  const palette = () => theme().colors;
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
    <Card
      variant="outlined"
      radius={22}
      containerColor="surfaceContainerLow"
      class="w-full"
    >
      <View class="w-full px-[16px] py-[14px]" style={{ gap: 10 }}>
        {/* Header + Scope Switcher */}
        <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 6 }}>
          <Text
            class="text-[16px] font-bold truncate"
            style={{ color: palette().onSurface,flexShrink:1 }}
          >
            {props.stageTitle?.() || "顶部功能区"}
          </Text>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            <ButtonGroupItem
              testID="topcustom-scope-page"
              label={pageTitle()}
              selected={scope() === "currentPage"}
              onPress={() => scope.set("currentPage")}
            />
            <ButtonGroupItem
              testID="topcustom-scope-global"
              label="全局"
              selected={scope() === "globalDefault"}
              onPress={() => scope.set("globalDefault")}
            />
          </ButtonGroup>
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

        {/* The app edits its mounted page. Standalone settings have no page host. */}
        {props.liveStage ? null : <Card
          variant="outlined"
          radius={16}
          containerColor="surface"
          class="w-full"
        >
          <View class="w-full px-[10px] py-[8px]" style={{ gap: 6 }}>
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
              onToggleOverflow={() =>
                previewOverflowOpen.set(!previewOverflowOpen())
              }
            />
          </View>
        </Card>}

        {/* Section Switcher */}
        <ButtonGroup variant="connected" size="extraSmall" spacing={4}>
          {availableSections.map((s) => (
            <ButtonGroupItem
              testID={`topcustom-section-${s.id}`}
              label={s.label}
              selected={section() === s.id}
              onPress={() => section.set(s.id)}
            />
          ))}
        </ButtonGroup>

        {/* Section Content */}
        {section() === "layout" ? (
          <Card
            variant="filled"
            radius={16}
            containerColor="surfaceContainer"
            class="w-full"
          >
            <View class="w-full px-[12px] py-[10px]" style={{ gap: 10 }}>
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
                />
              </View>

              {props.pageId === "rossi:discover" ?
                <View class="flex-row flex-wrap items-center justify-between" style={{gap:6}}>
                  <Text class="text-[12px] font-bold" style={{color:palette().onSurface}}>{tr("rossi.tab_default")}</Text>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {ROSSI_PAGE_STYLES.map(style =>
                      <ButtonGroupItem testID={"topcustom-style-" + style} label={tr("rossi.tab_" + style)}
                        selected={(activeConfig().rossiPageStyle ?? "circle") === style}
                        onPress={()=>updateActiveConfig(c=>({...c,rossiPageStyle:style}))} />)}
                  </ButtonGroup>
                </View> : null}
              {props.pageId === "rossi:discover" ?
                <View class="flex-row flex-wrap items-center justify-between" style={{gap:6}}>
                  <Text class="text-[12px] font-bold" style={{color:palette().onSurface}}>{tr("rossi.tab_edge")}</Text>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {ROSSI_PAGE_EDGES.map(edge =>
                      <ButtonGroupItem testID={"topcustom-edge-" + edge} label={tr("rossi.edge_" + edge)}
                        selected={(activeConfig().rossiPageEdge ?? "auto") === edge}
                        onPress={()=>updateActiveConfig(c=>({...c,rossiPageEdge:edge}))} />)}
                  </ButtonGroup>
                </View> : null}
              <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 6 }}>
                <Text
                  class="text-[12px] font-bold"
                  style={{ color: palette().onSurface }}
                >
                  气泡摆位
                </Text>
                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {bubbleModes.map((bm) => (
                    <ButtonGroupItem
                      testID={`topcustom-bubble-${bm}`}
                      label={PTILO_MOBILE_BUBBLE_PLACEMENT_LABELS[bm]}
                      selected={draftBubble() === bm}
                      onPress={() => notifyDraft(draft(), bm)}
                    />
                  ))}
                </ButtonGroup>
              </View>

              {props.pageId !== "rossi:discover" || activeConfig().rossiPageStyle === "cover" ? (
                <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 6 }}>
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: palette().onSurface }}
                  >
                    {tr(props.pageId === "rossi:discover" ? "rossi.tab_density" : "rossi.tab_style")}
                  </Text>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {tabModes.map((tm) => (
                      <ButtonGroupItem
                        testID={`topcustom-tabmode-${tm}`}
                        label={PTILO_TOP_BAR_TAB_MODE_LABELS[tm]}
                        selected={activeConfig().tabDisplayMode === tm}
                        onPress={() =>
                          updateActiveConfig((c) => ({ ...c, tabDisplayMode: tm }))
                        }
                      />
                    ))}
                  </ButtonGroup>
                </View>
              ) : null}
            </View>
          </Card>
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
              onSetAll={(shaped) => {
                const slotIds = new Set(
                  props.topBarActionMetas
                    .filter((m) => m.isSlotPlaceholder)
                    .map((m) => m.id),
                );
                updateActiveConfig((c) => ({
                  ...c,
                  topBarActions: normalizedTopRules().map((r) =>
                    slotIds.has(r.id) ? r : { ...r, shaped },
                  ),
                }));
              }}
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
              onSetAll={(shaped) => {
                const slotIds = new Set(
                  (props.pageActionMetas ?? [])
                    .filter((m) => m.isSlotPlaceholder)
                    .map((m) => m.id),
                );
                updateActiveConfig((c) => ({
                  ...c,
                  pageActions: normalizedPageRules().map((r) =>
                    slotIds.has(r.id) ? r : { ...r, shaped },
                  ),
                }));
              }}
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
          <Button
            testID="topcustom-reset"
            variant="text"
            size="small"
            label={scope() === "globalDefault" ? "重置全局" : "跟随默认"}
            onPress={handleReset}
          />
          <View class="flex-row items-center" style={{ gap: 8 }}>
            {props.onCancel ? (
              <Button
                testID="topcustom-cancel"
                variant="tonal"
                size="small"
                label="取消"
                onPress={props.onCancel}
              />
            ) : null}
            <Button
              testID="topcustom-save"
              variant="filled"
              size="small"
              label="保存应用"
              onPress={handleSave}
            />
          </View>
        </View>
      </View>
    </Card>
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
  const theme = useVenireExpressiveTheme();
  const palette = () => theme().colors;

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

      <Card
        variant="filled"
        radius={18}
        containerColor="surfaceContainer"
        class="w-full"
      >
        <View class="w-full px-[14px] py-[10px]" style={{ gap: 6 }}>
          <Text
            class="text-[13px] font-bold"
            style={{ color: palette().primary }}
          >
            各页面独立覆盖状态
          </Text>
          {PTILO_TOP_BAR_PAGE_IDS.map((pageId, idx) => {
            const overridden = () =>
              hasTopBarPageOverride(props.customization(), pageId);
            return (
              <View class="w-full">
                <View class="w-full flex-row items-center justify-between py-[4px]">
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
                    <Button
                      variant="tonal"
                      size="extraSmall"
                      label="恢复跟随默认"
                      onPress={() =>
                        props.onUpdateCustomization(
                          clearTopBarPageOverride(props.customization(), pageId),
                        )
                      }
                    />
                  ) : null}
                </View>
                {idx < PTILO_TOP_BAR_PAGE_IDS.length - 1 ? (
                  <Divider orientation="horizontal" inset="fullWidth" />
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>
    </View>
  );
}

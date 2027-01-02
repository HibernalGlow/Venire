import { SystemMaterial } from "../../../venire-ui/src/components/chrome/system_material";
/**
 * Non-generated NSH 1:1 port of Flutter's:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_virtual_top_bar_settings_page.dart`
 *
 * Generic M3 controls (`Card`, `ButtonGroup`, `ButtonGroupItem`, `Badge`,
 * `Button`, `Divider`, `Icon`) are built on `nsh-m3@0.3.3`, and the action rule
 * editor delegates to the 5-view `VenireTopWorkspaceActionRuleEditor` kernel.
 * Writes directly into the shared `freyaSharedStore` (`navigation.topBarCustomization`,
 * `navigation.mobileBubblePlacement`, and `navigation.topBarEditorMode`).
 */

import { linkedSignal, Scroll, signal, Text, View } from "nsh";
import { TopBarBubblePlacement } from "./TopBarBubblePlacement";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Divider,
  Icon,
} from "nsh-m3";
import { CHECK, AUTO_AWESOME } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../../venire-ui/src/i18n/nsh_i18n";
import {
  type VenireThemeMode,
} from "../../../venire-ui/src/components/chrome/chrome_tokens";
import {
  PtiloTopBar,
  type PtiloTopBarActionItem,
} from "../../../venire-ui/src/components/chrome/PtiloTopBar";
import type { VenireSegmentOption } from "../../../venire-ui/src/components/chrome/VenireSegmentedBar";
import {
  ROSSI_PAGE_EDGES,
  ROSSI_PAGE_STYLES,
  clearTopBarPageOverride,
  DEFAULT_PTILO_TOP_BAR_ZONE_CONFIG,
  hasTopBarPageOverride,
  labelOfPtiloTopBarPage,
  normalizeTopBarRules,
  PTILO_TOP_BAR_ACTION_IDS,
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
import {
  VenireTopWorkspaceActionRuleEditor,
  type VenireRuleEditorActionMeta,
} from "./venire_top_workspace_rule_editor";
import type { VenireActionRuleEditorMode } from "./venire_top_workspace_rule_kernel";

export type PtiloTopBarEditorActionMeta = VenireRuleEditorActionMeta;

export interface PtiloTopBarCustomizerPanelProps {
  readonly pageHeaderPreview?: (props: {
    zone: () => PtiloTopBarZoneConfig;
    desktop: () => boolean;
    onEditActions: () => void;
  }) => import("nsh").JSX.Element;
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
    placementChanged: boolean,
  ) => void | Promise<void>;
  readonly onCancel?: () => void;
  /** Optional callback fired on every draft change so host preview stays synced. */
  readonly onDraftChange?: (
    draft: PtiloTopBarCustomization,
    bubblePlacement: PtiloMobileBubblePlacement,
  ) => void;
  readonly initialScope?: "currentPage" | "globalDefault";
  readonly initialSection?: "layout" | "topBar" | "pageActions";
  readonly initialEditorMode?: VenireActionRuleEditorMode;
  readonly onEditorModeChange?: (mode: VenireActionRuleEditorMode) => void;
  readonly previewLayout?: () => "desktop" | "mobile";
}

type EditorSectionId = "layout" | "topBar" | "pageActions";

const CUSTOMIZE_ACTION_META: PtiloTopBarEditorActionMeta = {
  id: PTILO_TOP_BAR_ACTION_IDS.customize,
  label: "自定义顶部功能区",
  glyph: "edit",
  defaultPlacement: "overflow",
};

function toAvailable(
  metas: readonly PtiloTopBarEditorActionMeta[],
): PtiloAvailableActionDescriptor[] {
  return metas.map((m) => ({
    id: m.id,
    defaultPlacement: m.defaultPlacement,
    isSlotPlaceholder: m.isSlotPlaceholder,
  }));
}

/**
 * 1:1 port of Flutter's `PtiloCompactToggleTag`:
 * rounded-12 capsule with leading icon, label, and single trailing check icon
 * (avoids double checkmarks from M3 filter Chip + manual `✓`).
 */
function CompactToggleTag(props: {
  readonly testID?: string;
  readonly icon: VenireGlyphName;
  readonly label: string;
  readonly selected: () => boolean;
  readonly onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.selected() }}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 12,
        gap: 6,
        backgroundColor: props.selected()
          ? c().primaryContainer
          : c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: props.selected() ? c().primary : c().outlineVariant,
      }}
    >
      <VenireGlyph
        name={props.icon}
        size={14}
        color={() =>
          props.selected() ? c().onPrimaryContainer : c().onSurfaceVariant
        }
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: props.selected() ? "700" : "600",
          color: props.selected()
            ? c().onPrimaryContainer
            : c().onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
      {props.selected() ? (
        <Icon source={CHECK} size={14} color={c().onPrimaryContainer} />
      ) : null}
    </View>
  );
}

/**
 * 1:1 port of Flutter's `PtiloTopBarShapeToggleStrip`:
 * horizontal strip of icon+label chips that morph between rounded-10 (connected
 * shape enabled) and full pill (standalone button).
 */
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
            <Icon source={AUTO_AWESOME} size={14} color={palette().primary} />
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

        <Scroll horizontal={true}>
          <View class="flex-row items-center" style={{ gap: 6 }}>
            {nonSlotItems().map(({ rule, meta }) => {
              const shaped = Boolean(rule.shaped);
              return (
                <View
                  testID={`topcustom-shape-${meta.id}`}
                  role="button"
                  accessibilityLabel={`${meta.label} ${shaped ? "使用连接形状" : "独立按钮形状"}`}
                  accessibilityState={{ selected: shaped }}
                  onPress={() => props.onToggleShape(meta.id, !shaped)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: shaped ? 10 : 999,
                    gap: 5,
                    backgroundColor: shaped
                      ? palette().primaryContainer
                      : palette().surfaceContainerHigh,
                    borderWidth: 1,
                    borderColor: shaped
                      ? palette().primary
                      : palette().outlineVariant,
                  }}
                >
                  <VenireGlyph
                    name={meta.glyph}
                    size={13}
                    color={() =>
                      shaped
                        ? palette().onPrimaryContainer
                        : palette().onSurfaceVariant
                    }
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: shaped ? "700" : "500",
                      color: shaped
                        ? palette().onPrimaryContainer
                        : palette().onSurfaceVariant,
                    }}
                  >
                    {meta.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Scroll>
      </View>
    </Card>
  );
}

export function PtiloTopBarCustomizerPanel(props: PtiloTopBarCustomizerPanelProps) {
  const PageHeaderPreview = props.pageHeaderPreview;
  const material = SystemMaterial();
  const draft = signal<PtiloTopBarCustomization>(props.customization());
  const initialBubble = props.bubblePlacement();
  const draftBubble = signal(initialBubble);
  const previewLayout = linkedSignal(() => props.previewLayout?.() ?? "mobile");
  const desktop = () => previewLayout() === "desktop";
  const scope = signal<"currentPage" | "globalDefault">(
    props.initialScope ?? "currentPage",
  );
  const section = signal<EditorSectionId>(props.initialSection ?? "layout");
  const editorMode = signal<VenireActionRuleEditorMode>(
    props.initialEditorMode ?? "chips",
  );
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

  const handleEditorModeChange = (next: VenireActionRuleEditorMode) => {
    editorMode.set(next);
    props.onEditorModeChange?.(next);
  };

  const effectiveTopBarMetas = (): readonly PtiloTopBarEditorActionMeta[] => {
    const metas = desktop()
      ? props.topBarActionMetas.filter(m => m.id !== PTILO_TOP_BAR_ACTION_IDS.bubble)
      : props.topBarActionMetas;
    const hasPage = (props.pageActionMetas?.length ?? 0) > 0;
    if (
      !hasPage &&
      !metas.some(
        (m) => m.id === PTILO_TOP_BAR_ACTION_IDS.customize,
      )
    ) {
      return [...metas, CUSTOMIZE_ACTION_META];
    }
    return metas;
  };

  const effectivePageMetas = (): readonly PtiloTopBarEditorActionMeta[] => {
    const base = props.pageActionMetas ?? [];
    if (
      base.length > 0 &&
      !base.some((m) => m.id === PTILO_TOP_BAR_ACTION_IDS.customize)
    ) {
      return [...base, CUSTOMIZE_ACTION_META];
    }
    return base;
  };

  const normalizedTopRules = () =>
    normalizeTopBarRules(
      activeConfig().topBarActions,
      toAvailable(effectiveTopBarMetas()),
    );

  const updateTopRules = (rules: readonly PtiloHeaderItemRule[]) =>
    updateActiveConfig(config => {
      // The mobile-only slot is absent from the desktop editor. Preserve its
      // order and visibility when replacing the other buttons or their shapes.
      const index = config.topBarActions.findIndex(r => r.id === PTILO_TOP_BAR_ACTION_IDS.bubble);
      if (!desktop() || index < 0) return { ...config, topBarActions: rules };
      const topBarActions = [...rules];
      topBarActions.splice(index, 0, config.topBarActions[index]);
      return { ...config, topBarActions };
    });

  // Rule views index their action metadata at mount. Rebuild just that
  // editor when switching layouts, keeping the drafts and editor mode above it.
  const renderTopRuleEditor = (metas: readonly PtiloTopBarEditorActionMeta[]) => (
    <VenireTopWorkspaceActionRuleEditor
      metas={metas}
      rules={normalizedTopRules}
      mode={editorMode}
      onModeChange={handleEditorModeChange}
      onChangeRules={updateTopRules}
    />
  );

  const normalizedPageRules = () =>
    normalizeTopBarRules(
      activeConfig().pageActions,
      toAvailable(effectivePageMetas()),
    );

  const previewActions = (): PtiloTopBarActionItem[] =>
    effectiveTopBarMetas().map((m) => ({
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
    props.onSave(draft(), draftBubble(), draftBubble() !== initialBubble);
  };

  const tabModes: readonly PtiloTopBarTabMode[] = [
    "expanded",
    "compact",
    "selectedOnly",
  ];
  const hasPageActions = (props.pageActionMetas?.length ?? 0) > 0;
  const availableSections: readonly {
    readonly id: EditorSectionId;
    readonly label: string;
    readonly glyph: VenireGlyphName;
  }[] = [
    { id: "layout", label: "布局", glyph: "sliders" },
    ...(props.topBarActionMetas.length ? [{ id: "topBar" as const, label: "顶栏按钮", glyph: "apps" as const }] : []),
    ...(hasPageActions
      ? [{ id: "pageActions" as const, label: "页面按钮", glyph: "layers" as const }]
      : []),
  ];

  return (
    <Card
      variant="outlined"
      radius={22}
      containerColor="surfaceContainerLow"
      style={{ backgroundColor: material.paint("overlay", palette().surfaceContainerLow) }}
      class="w-full"
    >
      <View class="w-full px-[16px] py-[14px]" style={{ gap: 10 }}>
        {/* Header + Scope Switcher */}
        <View
          class="w-full flex-row flex-wrap items-center justify-between"
          style={{ gap: 6 }}
        >
          <View
            class="flex-row items-center"
            style={{ gap: 6, flexShrink: 1, minWidth: 0 }}
          >
            <VenireGlyph
              name="sliders"
              size={16}
              color={() => palette().primary}
            />
            <Text
              class="text-[16px] font-bold truncate"
              style={{ color: palette().onSurface, flexShrink: 1 }}
            >
              {props.stageTitle?.() || "顶部功能区"}
            </Text>
          </View>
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
            class="w-full flex-row items-center px-[10px] py-[5px]"
            style={{
              gap: 6,
              borderRadius: 10,
              backgroundColor: isOverridden()
                ? palette().secondaryContainer
                : palette().surfaceContainerHigh,
            }}
          >
            <VenireGlyph
              name={isOverridden() ? "layers" : "star"}
              size={13}
              color={() =>
                isOverridden()
                  ? palette().onSecondaryContainer
                  : palette().onSurfaceVariant
              }
            />
            <Text
              class="text-[11px] font-semibold truncate"
              style={{
                flex: 1,
                minWidth: 0,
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

        <TopBarBubblePlacement
          layout={previewLayout}
          onLayoutChange={(layout) => {
            previewOverflowOpen.set(false);
            previewLayout.set(layout);
          }}
          placement={draftBubble}
          onChange={(value) => notifyDraft(draft(), value)}
        />

        {/* Interactive Live Preview Card */}
        {props.liveStage && !PageHeaderPreview && props.sampleTabs.length === 0 ? null : (
          <Card
            variant="outlined"
            radius={16}
            containerColor="surface"
            class="w-full"
          >
            <View class="w-full px-[10px] py-[8px]" style={{ gap: 6 }}>
              <View class="flex-row items-center" style={{ gap: 5 }}>
                <VenireGlyph
                  name="sparkle"
                  size={12}
                  color={() => palette().primary}
                />
                <Text
                  class="text-[11px] font-semibold"
                  style={{ color: palette().primary }}
                >
                  实时预览（可点击切换）
                </Text>
              </View>
              {PageHeaderPreview ? (
                <PageHeaderPreview zone={activeConfig} desktop={desktop} onEditActions={() => section.set("pageActions")} />
              ) : <PtiloTopBar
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
                layout={previewLayout}
                overflowOpen={previewOverflowOpen}
                onToggleOverflow={() =>
                  previewOverflowOpen.set(!previewOverflowOpen())
                }
              />}
            </View>
          </Card>
        )}

        {/* Section Switcher */}
        <ButtonGroup variant="connected" size="extraSmall" spacing={4}>
          {availableSections.map((s) => {
            const selected = section() === s.id;
            return (
              <ButtonGroupItem
                testID={`topcustom-section-${s.id}`}
                label={s.label}
                selected={selected}
                leadingIcon={
                  <VenireGlyph
                    name={s.glyph}
                    size={13}
                    color={() =>
                      selected
                        ? palette().onSecondaryContainer
                        : palette().onSurfaceVariant
                    }
                  />
                }
                onPress={() => section.set(s.id)}
              />
            );
          })}
        </ButtonGroup>

        {/* Section Content: Layout */}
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
                  icon="search"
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
                  icon="layers"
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

              {props.pageId === "rossi:discover" ? (
                <View
                  class="flex-row flex-wrap items-center justify-between"
                  style={{ gap: 6 }}
                >
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: palette().onSurface }}
                  >
                    {tr("rossi.tab_default")}
                  </Text>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {ROSSI_PAGE_STYLES.map((style) => (
                      <ButtonGroupItem
                        testID={"topcustom-style-" + style}
                        label={tr("rossi.tab_" + style)}
                        selected={(activeConfig().rossiPageStyle ?? "circle") === style}
                        onPress={() =>
                          updateActiveConfig((c) => ({ ...c, rossiPageStyle: style }))
                        }
                      />
                    ))}
                  </ButtonGroup>
                </View>
              ) : null}
              {props.pageId === "rossi:discover" ? (
                <View
                  class="flex-row flex-wrap items-center justify-between"
                  style={{ gap: 6 }}
                >
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: palette().onSurface }}
                  >
                    {tr("rossi.tab_edge")}
                  </Text>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {ROSSI_PAGE_EDGES.map((edge) => (
                      <ButtonGroupItem
                        testID={"topcustom-edge-" + edge}
                        label={tr("rossi.edge_" + edge)}
                        selected={(activeConfig().rossiPageEdge ?? "auto") === edge}
                        onPress={() =>
                          updateActiveConfig((c) => ({ ...c, rossiPageEdge: edge }))
                        }
                      />
                    ))}
                  </ButtonGroup>
                </View>
              ) : null}
              {props.pageId === "rossi:discover" ? (
                <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
                  <CompactToggleTag
                    testID="topcustom-toggle-rossi-close"
                    icon="close"
                    label={tr("rossi.tab_close_button")}
                    selected={() => Boolean(activeConfig().rossiTabCloseButton)}
                    onPress={() =>
                      updateActiveConfig((c) => ({
                        ...c,
                        rossiTabCloseButton: !c.rossiTabCloseButton,
                      }))
                    }
                  />
                </View>
              ) : null}
              {props.pageId !== "rossi:discover" ||
              activeConfig().rossiPageStyle === "cover" ? (
                <View
                  class="flex-row flex-wrap items-center justify-between"
                  style={{ gap: 6 }}
                >
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: palette().onSurface }}
                  >
                    {tr(
                      props.pageId === "rossi:discover"
                        ? "rossi.tab_density"
                        : "rossi.tab_style",
                    )}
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

        {/* Section Content: Top Bar Actions (Shape Strip + 5-View Rule Editor) */}
        {section() === "topBar" ? (
          <View class="w-full" style={{ gap: 8 }}>
            <PtiloTopBarShapeToggleStrip
              metas={effectiveTopBarMetas()}
              rules={normalizedTopRules}
              onToggleShape={(id, shaped) =>
                updateTopRules(normalizedTopRules().map(r => r.id === id ? { ...r, shaped } : r))
              }
              onSetAll={(shaped) => {
                const slotIds = new Set(
                  effectiveTopBarMetas().filter(m => m.isSlotPlaceholder).map(m => m.id),
                );
                updateTopRules(normalizedTopRules().map(r => slotIds.has(r.id) ? r : { ...r, shaped }));
              }}
              isDark={props.isDark}
              themeMode={mode}
            />
            {renderTopRuleEditor(effectiveTopBarMetas())}
          </View>
        ) : null}

        {/* Section Content: Page Actions (Shape Strip + 5-View Rule Editor) */}
        {section() === "pageActions" && hasPageActions ? (
          <View class="w-full" style={{ gap: 8 }}>
            <PtiloTopBarShapeToggleStrip
              metas={effectivePageMetas()}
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
                  effectivePageMetas()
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
            <VenireTopWorkspaceActionRuleEditor
              metas={effectivePageMetas()}
              rules={normalizedPageRules}
              mode={editorMode}
              onModeChange={handleEditorModeChange}
              onChangeRules={(next) =>
                updateActiveConfig((c) => ({ ...c, pageActions: next }))
              }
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

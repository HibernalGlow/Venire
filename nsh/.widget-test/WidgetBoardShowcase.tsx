/**
 * Standalone showcase harness for the Venire Unified Widget Board & Settings Bento system.
 *
 * Layered strictly over `nsh-m3@0.3.3` and read-only `expressive/` helpers.
 * Does NOT touch `nsh/workbench/App.tsx`, `nsh/theme.json`, or `venire-ui/src/index.ts`.
 */

import { computed, mount, Scroll, setColorScheme, signal, Text, View, windowSize, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Icon } from "nsh-m3";
import {
  DARK_MODE,
  DASHBOARD,
  EXPLORE,
  LIGHT_MODE,
  PALETTE,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  VenireMotionScope,
  VenireShapeScope,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive";
import {
  assignUniqueRandomShapes,
  DEFAULT_DISCOVER_WIDGET_PLACEMENTS,
  DEFAULT_WIDGET_CYCLE_SPANS,
  resolveResponsiveBoardMetrics,
  VenireWidgetBoard,
  VenireWidgetBoardHeader,
  VenireWidgetCardShell,
  type VenireWidgetPlacement,
  type VenireWidgetScope,
} from "../packages/venire-ui/src/components/widget_board";
import {
  cloneDefaults,
  DEFAULT_SETTINGS_BOARD_PLACEMENTS,
  DISCOVER_META,
  DiscoverWidgetBody,
  SETTINGS_CYCLE_SPANS,
  SETTINGS_META,
  SettingsWidgetBody,
  type ShowcaseBoardId,
  type WidgetMetaView,
} from "./src/WidgetBoardShowcaseParts";

function ShowcaseContent() {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const activeBoard = signal<ShowcaseBoardId>("discover");
  const isEditing = signal(false);
  const shapeSeed = signal(0);
  const measuredWidth = signal(0);
  const containerWidth = computed(() => {
    const m = measuredWidth();
    if (m > 0) return m;
    const winW = windowSize().width;
    return Math.max(280, (Number.isFinite(winW) && winW > 0 ? winW : 1000) - 32);
  });
  const titleToggle = signal(true);
  const badgeToggle = signal(true);
  const discoverPlacements = signal<VenireWidgetPlacement[]>(
    cloneDefaults(DEFAULT_DISCOVER_WIDGET_PLACEMENTS),
  );
  const settingsPlacements = signal<VenireWidgetPlacement[]>(
    cloneDefaults(DEFAULT_SETTINGS_BOARD_PLACEMENTS),
  );

  const currentPlacements = computed(() =>
    activeBoard() === "discover" ? discoverPlacements() : settingsPlacements(),
  );

  const resolveMeta = (id: string): WidgetMetaView => {
    const table = activeBoard() === "discover" ? DISCOVER_META : SETTINGS_META;
    return table[id] ?? { title: id, subtitle: "", icon: DASHBOARD, accentRole: "neutral" };
  };

  const boardMetrics = computed(() =>
    resolveResponsiveBoardMetrics({
      availableWidth: containerWidth(),
      baseCellHeight: activeBoard() === "settings" ? 132 : 148,
      minCellHeight: 116,
      maxCellHeight: 188,
    }),
  );

  const visibleCount = computed(() => currentPlacements().filter((p) => p.visible).length);
  const hiddenCount = computed(() => currentPlacements().filter((p) => !p.visible).length);

  const updateCurrent = (next: readonly VenireWidgetPlacement[]) => {
    const copy = next.map((p) => ({ ...p, span: { ...p.span } }));
    if (activeBoard() === "discover") discoverPlacements.set(copy);
    else settingsPlacements.set(copy);
  };

  const handleShuffle = () => {
    const nextSeed = shapeSeed() + 1;
    shapeSeed.set(nextSeed);
    updateCurrent(assignUniqueRandomShapes(currentPlacements(), nextSeed));
  };

  const handleReset = () => {
    if (activeBoard() === "discover") {
      discoverPlacements.set(cloneDefaults(DEFAULT_DISCOVER_WIDGET_PLACEMENTS));
    } else {
      settingsPlacements.set(cloneDefaults(DEFAULT_SETTINGS_BOARD_PLACEMENTS));
    }
  };

  const renderWidgetItem = (scope: VenireWidgetScope, editControls: JSX.Element) => {
    const meta = resolveMeta(scope.id);
    const body =
      activeBoard() === "discover" ? (
        <DiscoverWidgetBody scope={scope} meta={meta} />
      ) : (
        <SettingsWidgetBody
          scope={scope}
          meta={meta}
          titleToggle={titleToggle}
          badgeToggle={badgeToggle}
          onTitleToggleChange={(checked) => titleToggle.set(checked)}
        />
      );
    return (
      <VenireWidgetCardShell
        testID={`widget-card-${scope.id}`}
        title={meta.title}
        subtitle={meta.subtitle}
        badgeText={meta.badge}
        icon={meta.icon}
        accentRole={meta.accentRole}
        surfaceStyle={scope.surfaceStyle}
        chromeMode={scope.chromeMode}
        shapeToken={scope.shapeToken}
        seedKey={scope.id}
        widthDp={scope.widthDp}
        heightDp={scope.heightDp}
        isEditing={scope.isEditing}
        editControls={editControls}
      >
        {body}
      </VenireWidgetCardShell>
    );
  };

  return (
    <Scroll style={{ flex: 1, backgroundColor: c().surface }}>
      <View
        onLayout={(e) => {
          const w = e.bounds.size.width;
          if (Number.isFinite(w) && w > 0) measuredWidth.set(Math.max(280, w - 32));
        }}
        style={{
          padding: 16,
          gap: 12,
        }}
      >
        {/* Top control toolbar */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 180 }}>
            <Text style={{ fontSize: 20, fontWeight: "800", color: c().onSurface }}>
              Venire 小组件系统
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              统一看板 · 异形外壳 · 堆叠切换 · Layer 3 检查器
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 6,
              maxWidth: "100%",
              flexShrink: 1,
            }}
          >
            <ButtonGroup variant="connected" size="extraSmall">
              <ButtonGroupItem
                testID="showcase-board-discover"
                label="发现看板"
                leadingIcon={<Icon source={EXPLORE} size={14} />}
                selected={activeBoard() === "discover"}
                onPress={() => {
                  activeBoard.set("discover");
                  isEditing.set(false);
                }}
              />
              <ButtonGroupItem
                testID="showcase-board-settings"
                label="设置 Bento"
                leadingIcon={<Icon source={SETTINGS} size={14} />}
                selected={activeBoard() === "settings"}
                onPress={() => {
                  activeBoard.set("settings");
                  isEditing.set(false);
                }}
              />
            </ButtonGroup>

            <Button
              testID="showcase-toggle-preset"
              variant="outlined"
              size="extraSmall"
              label={presetSignal() === "ptiloSage" ? "苔青绿" : "EnergyUI"}
              leadingIcon={<Icon source={PALETTE} size={14} />}
              onPress={() =>
                presetSignal.set(presetSignal() === "ptiloSage" ? "energy" : "ptiloSage")
              }
            />

            <Button
              testID="showcase-toggle-theme"
              variant="tonal"
              size="extraSmall"
              label={theme().isDark ? "浅色" : "深色"}
              leadingIcon={<Icon source={theme().isDark ? LIGHT_MODE : DARK_MODE} size={14} />}
              onPress={() => {
                const next = theme().isDark ? "light" : "dark";
                themeModeSignal.set(next);
                setColorScheme(next);
              }}
            />
          </View>
        </View>

        {/* Status telemetry line */}
        <Text
          testID="showcase-status"
          style={{
            fontSize: 11,
            color: c().onSurfaceVariant,
          }}
        >
          {() =>
            `board=${activeBoard()} · cols=${boardMetrics().columns} · editing=${isEditing()} · visible=${visibleCount()} · hidden=${hiddenCount()} · seed=${shapeSeed()} · preset=${presetSignal()}`
          }
        </Text>

        {/* Board header */}
        <VenireWidgetBoardHeader
          title={activeBoard() === "discover" ? "发现 Bento 看板" : "设置 Bento 看板"}
          isEditing={isEditing()}
          onToggleEditing={() => isEditing.update((v) => !v)}
          onResetBoard={handleReset}
          onShuffleShapes={handleShuffle}
        />

        {/* Live widget board */}
        <VenireWidgetBoard
          slotKeyPrefix={activeBoard() === "discover" ? "discover_" : "settings_"}
          placements={currentPlacements()}
          isEditing={isEditing()}
          availableWidth={containerWidth()}
          baseCellHeight={activeBoard() === "settings" ? 132 : 148}
          minCellHeight={116}
          maxCellHeight={188}
          cycleSpans={
            activeBoard() === "discover" ? DEFAULT_WIDGET_CYCLE_SPANS : SETTINGS_CYCLE_SPANS
          }
          shapeShuffleSeed={shapeSeed()}
          titleResolver={(id) => resolveMeta(id).title}
          onUpdatePlacements={updateCurrent}
          onToggleEditing={() => isEditing.update((v) => !v)}
          renderItem={renderWidgetItem}
        />
      </View>
    </Scroll>
  );
}

const presetSignal = signal<VenirePalettePreset>("ptiloSage");
const themeModeSignal = signal<"light" | "dark">("dark");

export function WidgetBoardShowcase() {
  return (
    <VenireExpressiveThemeProvider
      preset={presetSignal()}
      appearanceOverride={themeModeSignal()}
    >
      <VenireMotionScope tier="standard">
        <VenireShapeScope>
          <ShowcaseContent />
        </VenireShapeScope>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(() => <WidgetBoardShowcase />);

// 1:1 Rossi MD3E separated floating island top bar (`ComicReadAppBar` + `reader_toolbar_rows_part.dart`
// + `reader_toolbar_shell.dart` + `reading_mode_capsule.dart` + `reader_upscale_status_chip.dart`
// + `reader_translate_toolbar_chip.dart`).
// Reuses `nsh-m3 0.3.3` + `useVenireExpressiveTheme()` with zero hardcoded hex colors.

import { Scroll, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  ARROW_BACK,
  AUTO_AWESOME,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  CLOSE,
  DASHBOARD,
  DOWNLOAD,
  DOWNLOAD_DONE,
  LAYERS,
  MORE_VERT,
  PLAY_ARROW,
  PUSH_PIN,
  RESTART_ALT,
  SETTINGS,
  SORT,
  TRANSLATE,
  TUNE,
  VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import {
  RossiTranslatePopover,
  type TranslatePreprocessStage,
} from "./RossiTranslatePopover";
import {
  RossiUpscalePopover,
  type UpscaleResolutionThreshold,
} from "./RossiUpscalePopover";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import {
  DEFAULT_READER_TRANSLATE_STATE,
  DEFAULT_READER_UPSCALE_STATE,
  type ReaderSettings,
  type ReaderSort,
  type ReaderTranslateState,
  type ReaderUpscaleState,
  type TranslateDisplayMode,
} from "./rossi_native_session";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireActionGlowLayer } from "../../../venire-ui/src/components/expressive/VenireActionGlowLayer";
import { VenireSwipeToggleCapsule } from "../../../venire-ui/src/components/expressive/VenireSwipeToggleCapsule";
import {
  VenireSuperellipseButton,
  superellipseConnectedCorners,
} from "../../../venire-ui/src/components/expressive/VenireSuperellipseButtons";
import {
  ROSSI_TOP_BAR_HORIZONTAL_MARGIN,
  resolveRossiTopBarLayout,
  type RossiExternalActionItem,
  type RossiReaderFitMode,
  type RossiReaderLayoutMode,
  type RossiReaderPanelId,
  type RossiReaderSortOrder,
} from "./rossi_reader_contract";

export interface RossiReaderTopBarProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly availableWidth: number;
  readonly layoutMode?: RossiReaderLayoutMode;
  readonly doublePage: boolean;
  readonly rtl: boolean;
  readonly rotationDeg?: number;
  readonly fitMode?: RossiReaderFitMode;
  readonly zoom?: number;
  readonly sortOrder?: RossiReaderSortOrder;
  readonly nativeSettings?: ReaderSettings;
  readonly upscale?: ReaderUpscaleState;
  readonly translate?: ReaderTranslateState;
  readonly topPinned?: boolean;
  readonly onSetSort?: (order: ReaderSort) => void;
  readonly slideshowIntervalMs?: number;
  readonly onSetSlideshow?: (ms: number) => void;
  readonly onPauseSlideshow?: (paused: boolean) => void;
  readonly activePanel: RossiReaderPanelId | null;
  readonly bypassEnhanced?: boolean;
  readonly externalActions?: readonly RossiExternalActionItem[];
  readonly onBack?: () => void;
  readonly onTogglePanel: (panel: RossiReaderPanelId | null) => void;
  readonly onLayoutModeChange: (mode: RossiReaderLayoutMode) => void;
  readonly onToggleDoublePage: () => void;
  readonly onToggleRtl: () => void;
  readonly onRotateStep: () => void;
  readonly onResetRotation: () => void;
  readonly onFitModeChange: (fit: RossiReaderFitMode) => void;
  readonly onOpenJump?: () => void;
  readonly onZoomTo?: (zoom: number) => void;
  readonly onSortOrderChange?: (order: RossiReaderSortOrder) => void;
  readonly onToggleBypassEnhanced?: () => void;
  readonly onToggleUpscale?: () => void;
  readonly onToggleForceUpscale?: () => void;
  readonly onToggleDenoise?: () => void;
  readonly onToggleOriginalPreview?: () => void;
  readonly onLongPressCompareStart?: () => void;
  readonly onLongPressCompareEnd?: () => void;
  readonly onEditTranslation?: () => void;
  readonly onOpenUpscaleDrawer?: () => void;
  readonly onSelectUpscaleModel?: (modelId: string) => void;
  readonly upscaleAutoEnabled?: boolean;
  readonly upscaleResolutionThreshold?: UpscaleResolutionThreshold;
  readonly upscaleConditionalEnabled?: boolean;
  readonly onSetUpscaleAuto?: (enabled: boolean) => void;
  readonly onSetUpscaleThreshold?: (threshold: UpscaleResolutionThreshold) => void;
  readonly onSetUpscaleConditional?: (enabled: boolean) => void;
  readonly onTogglePageTranslation?: () => void;
  readonly onSetTranslationDisplayMode?: (mode: TranslateDisplayMode) => void;
  readonly onToggleBilingualPanel?: () => void;
  readonly translatePreprocessStage?: TranslatePreprocessStage;
  readonly translateAutoPage?: boolean;
  readonly translateSkipInpaint?: boolean;
  readonly onSetTranslatePreprocessStage?: (stage: TranslatePreprocessStage) => void;
  readonly onSetTranslateAutoPage?: (enabled: boolean) => void;
  readonly onSetTranslateSkipInpaint?: (enabled: boolean) => void;
  readonly onStartChapterPreTranslate?: () => void;
  readonly onPauseChapterPreTranslate?: () => void;
  readonly onStopChapterPreTranslate?: () => void;
  readonly downloaded?: boolean;
  readonly onDownload?: () => void;
  readonly onTogglePinTop?: () => void;
  readonly onOpenMore?: () => void;
  readonly onOpenSettings?: () => void;
}

/**
 * 1:1 Rossi MD3E separated floating island top bar:
 * - Outer islands: `surfaceContainerLow` with `barRadius = 28` (`999` for circular Back island)
 * - Inner controls: `44px`/`48px` tonal `surfaceContainerHigh` connected segments,
 *   prominent `primaryContainer` shaped Settings button, pill toggle chips, and
 *   borderless `surfaceContainerHigh`/`secondaryContainer` Upscale & Translate capsules.
 */
export function RossiReaderTopBar(props: RossiReaderTopBarProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const hasExternal = () => (props.externalActions?.length ?? 0) > 0;
  const spec = () => resolveRossiTopBarLayout(props.availableWidth, hasExternal());
  const playing = () => (props.nativeSettings?.intervalMs ?? 0) > 0;
  const upscale = () => props.upscale ?? DEFAULT_READER_UPSCALE_STATE;
  const translate = () => props.translate ?? DEFAULT_READER_TRANSLATE_STATE;
  const btnSize = () => (spec().isMobile ? 42 : 46);
  const ctrlHeight = () => (spec().isMobile ? 40 : 44);
  const showChipText = () => props.availableWidth >= 560;
  const showChipBadge = () => props.availableWidth >= 680;
  const isVertical = () => props.layoutMode === "vertical";

  const togglePanel = (panel: RossiReaderPanelId) => {
    props.onTogglePanel(props.activePanel === panel ? null : panel);
  };

  const upscaleActive = () =>
    upscale().bookEnabled || upscale().forceUpscale || upscale().denoiseEnabled;

  const upscaleText = () => {
    const u = upscale();
    if (u.originalPreview) return readerLabel("upscaleCompare");
    if (u.phase === "processing" || u.phase === "queued") return readerLabel("upscaleBusy");
    if (u.phase === "failed") return readerLabel("upscaleFailed");
    if (u.phase === "applied" && u.enhancedWidth > u.sourceWidth) return readerLabel("upscaleApplied");
    if (u.phase === "applied" && u.denoiseEnabled) return readerLabel("denoiseApplied");
    if (u.phase === "skipped") return readerLabel("upscaleSkipped");
    return readerLabel("upscale");
  };

  const upscaleBadge = (): string | null => {
    const u = upscale();
    if (u.phase === "applied" && u.enhancedWidth > u.sourceWidth) return `${u.scale}×`;
    return null;
  };

  const translateActive = () =>
    translate().pageEnabled || translate().chapterPhase === "running";

  const translateText = () => {
    const tr = translate();
    if (tr.phase === "blocked_by_original_preview") return readerLabel("translateComparing");
    return readerLabel("translate");
  };

  const translateBadge = (): string | null => {
    const tr = translate();
    if (tr.chapterPhase === "running" && tr.chapterTotal > 0) {
      return `${tr.chapterDone}/${tr.chapterTotal}`;
    }
    if (tr.pageEnabled) {
      return tr.displayMode === "overlay"
        ? readerLabel("translateOverlay")
        : readerLabel("translateBaked");
    }
    return null;
  };

  const backIsland = () => (
    <Card
      testID="rossi-topbar-back-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerLow"
    >
      <View class="p-[4px]">
        <VenireSuperellipseButton
          testID="rossi-reader-back-btn"
          accessibilityLabel={readerLabel("back")}
          onPress={props.onBack}
          radius={22}
          fillColor={theme().colors.surfaceContainerHigh}
          style={{ width: btnSize(), height: btnSize() }}
        >
          <Icon source={ARROW_BACK} size={20} color="onSurface" />
        </VenireSuperellipseButton>
      </View>
    </Card>
  );

  // Original Rossi title capsule: `surfaceContainerLow`, `barRadius = 28`, `minHeight = 56`, title + subtitle only.
  const titleCapsule = () => (
    <Card
      testID="rossi-topbar-title-island"
      variant="filled"
      radius={28}
      containerColor="surfaceContainerLow"
      style={{ flex: 1, minWidth: 0 }}
    >
      <View
        class="flex-col justify-center px-[16px] py-[4px]"
        style={{ minHeight: btnSize() + 8 }}
      >
        <Text
          class="text-[15px] font-semibold truncate"
          style={{ color: theme().colors.onSurface }}
        >
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text
            class="text-[11px] truncate"
            style={{ color: theme().colors.onSurfaceVariant, marginTop: 1 }}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </Card>
  );

  // Prominent MD3E `VenireShapedButton` for Settings (`primaryContainer` + `onPrimaryContainer`)
  const prominentSettingsButton = () => (
    <VenireSuperellipseButton
      testID="rossi-mobile-settings-btn"
      accessibilityLabel={readerLabel("settings")}
      onPress={props.onOpenSettings ?? props.onOpenMore}
      radius={16}
      fillColor={theme().colors.primaryContainer}
      style={{ width: btnSize(), height: btnSize() }}
    >
      <Icon source={SETTINGS} size={20} color="onPrimaryContainer" />
    </VenireSuperellipseButton>
  );

  const moreOverflowButton = () => (
    <VenireSuperellipseButton
      testID="rossi-tool-more-btn"
      accessibilityLabel={readerLabel("more")}
      onPress={props.onOpenMore ?? props.onOpenSettings}
      radius={24}
      fillColor={theme().colors.surfaceContainerHigh}
      style={{ width: btnSize(), height: btnSize() }}
    >
      <Icon source={MORE_VERT} size={20} color="onSurfaceVariant" />
    </VenireSuperellipseButton>
  );

  // Right island shown in 2-row mode: [More (tonal)] + [Settings (primaryContainer shaped)]
  const rightActionIsland = () => (
    <Card
      testID="rossi-topbar-right-island"
      variant="filled"
      radius={28}
      containerColor="surfaceContainerLow"
    >
      <View class="flex-row items-center gap-[4px] p-[4px]">
        {moreOverflowButton()}
        {prominentSettingsButton()}
      </View>
    </Card>
  );

  const externalIsland = () =>
    hasExternal() ? (
      <Card
        testID="rossi-topbar-external-island"
        variant="filled"
        radius={28}
        containerColor="surfaceContainerLow"
      >
        <View class="flex-row items-center gap-[4px] px-[6px] py-[4px]">
          {(props.externalActions ?? []).map((item) => (
            <Chip
              variant={item.active ? "filter" : "assist"}
              selected={item.active}
              label={item.label}
              onPress={item.onPress}
            />
          ))}
        </View>
      </Card>
    ) : null;

  // Rossi connected tonal icon group for the 3 primary panels (`kReaderPrimaryToolbarPanels = [zoom, rotate, layout]`)
  const viewConnectedGroup = () => {
    const items = [
      { id: "zoom" as const, icon: TUNE, label: readerLabel("zoom"), testID: "rossi-tool-zoom-btn" },
      { id: "rotate" as const, icon: RESTART_ALT, label: readerLabel("rotate"), testID: "rossi-tool-rotate-btn" },
      { id: "layout" as const, icon: DASHBOARD, label: readerLabel("layout"), testID: "rossi-tool-layout-btn" },
    ];
    return (
      <View class="flex-row items-center" style={{ gap: 2 }}>
        {items.map((item, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === items.length - 1;
          const selected = props.activePanel === item.id;
          return (
            <VenireSuperellipseButton
              testID={item.testID}
              accessibilityLabel={item.label}
              onPress={() => togglePanel(item.id)}
              selected={selected}
              radius={superellipseConnectedCorners(idx, items.length, {
                outerRadius: 22,
                innerRadius: 6,
                selected,
                selectedRadius: 14,
              })}
              fillColor={selected ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
              style={{ width: ctrlHeight(), height: ctrlHeight() }}
            >
              <Icon
                source={item.icon}
                size={19}
                color={selected ? "onSecondaryContainer" : "onSurfaceVariant"}
              />
            </VenireSuperellipseButton>
          );
        })}
      </View>
    );
  };

  // Rossi `_buildLayoutGroup`: [ReadingModeCapsule (2-seg icon)] + [DoublePageToggle pill] + [ReadingDirectionToggle pill]
  const layoutGroup = () => (
    <View class="flex-row items-center gap-[4px]">
      {/* ReadingModeCapsule: 2-segment icon-only tonal connected group (Webtoon | Paged) */}
      <View class="flex-row items-center" style={{ gap: 2 }}>
        <VenireSuperellipseButton
          testID="rossi-mode-vertical-btn"
          accessibilityLabel={readerLabel("vertical")}
          onPress={() => props.onLayoutModeChange("vertical")}
          selected={isVertical()}
          radius={superellipseConnectedCorners(0, 2, {
            outerRadius: 22,
            innerRadius: 6,
            selected: isVertical(),
            selectedRadius: 14,
          })}
          fillColor={isVertical() ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
          style={{ width: ctrlHeight(), height: ctrlHeight() }}
        >
          <Icon
            source={VIEW_AGENDA}
            size={18}
            color={isVertical() ? "onSecondaryContainer" : "onSurfaceVariant"}
          />
        </VenireSuperellipseButton>
        <VenireSuperellipseButton
          testID="rossi-mode-paged-btn"
          accessibilityLabel={readerLabel("paged")}
          onPress={() => props.onLayoutModeChange("paged")}
          selected={!isVertical()}
          radius={superellipseConnectedCorners(1, 2, {
            outerRadius: 22,
            innerRadius: 6,
            selected: !isVertical(),
            selectedRadius: 14,
          })}
          fillColor={!isVertical() ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
          style={{ width: ctrlHeight(), height: ctrlHeight() }}
        >
          <Icon
            source={LAYERS}
            size={18}
            color={!isVertical() ? "onSecondaryContainer" : "onSurfaceVariant"}
          />
        </VenireSuperellipseButton>
      </View>

      {/* DoublePageToggle: Rossi `ReaderToolbarToggleChip` (outline when off, secondaryContainer fill when on) */}
      {!spec().isMobile ? (
        <VenireSuperellipseButton
          testID="rossi-double-page-chip"
          accessibilityLabel={readerLabel("double")}
          onPress={props.onToggleDoublePage}
          selected={Boolean(props.doublePage)}
          radius={superellipseConnectedCorners(0, 2, { outerRadius: 22, innerRadius: 6, selected: Boolean(props.doublePage), selectedRadius: 14 })}
          borderWidth={props.doublePage ? 0 : 1}
          borderColor={theme().colors.outline}
          fillColor={props.doublePage ? theme().colors.secondaryContainer : theme().colors.surfaceContainerLow}
          class="flex-row items-center justify-center gap-[5px]"
          style={{
            height: ctrlHeight(),
            paddingHorizontal: showChipText() ? 12 : 10,
          }}
        >
          <Icon
            source={DASHBOARD}
            size={17}
            color={props.doublePage ? "onSecondaryContainer" : "onSurfaceVariant"}
          />
          {showChipText() ? (
            <Text
              class="text-[12px] font-semibold"
              style={{ color: props.doublePage ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant }}
            >
              {props.doublePage ? readerLabel("double") : readerLabel("singlePage")}
            </Text>
          ) : null}
        </VenireSuperellipseButton>
      ) : null}

      {/* ReadingDirectionToggle: Rossi `ReaderToolbarToggleChip` (dimmed in vertical/webtoon mode) */}
      {!spec().isMobile ? (
        <VenireSuperellipseButton
          testID="rossi-direction-chip"
          accessibilityLabel={props.rtl ? readerLabel("rtlDir") : readerLabel("ltrDir")}
          disabled={isVertical()}
          onPress={props.onToggleRtl}
          radius={superellipseConnectedCorners(1, 2, { outerRadius: 22, innerRadius: 6 })}
          borderWidth={1}
          borderColor={isVertical() ? theme().colors.outlineVariant : theme().colors.outline}
          fillColor={theme().colors.surfaceContainerLow}
          class="flex-row items-center justify-center gap-[4px]"
          style={{
            height: ctrlHeight(),
            paddingHorizontal: showChipText() ? 12 : 10,
          }}
        >
          <Icon
            source={props.rtl ? CHEVRON_LEFT : CHEVRON_RIGHT}
            size={17}
            color="onSurfaceVariant"
          />
          {showChipText() ? (
            <Text
              class="text-[12px] font-semibold"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {props.rtl ? readerLabel("rtlDir") : readerLabel("ltrDir")}
            </Text>
          ) : null}
        </VenireSuperellipseButton>
      ) : null}
    </View>
  );

  const swipeAxis = () => (props.availableWidth >= 520 ? "horizontal" : "vertical");

  // Rossi `ReaderUpscaleStatusChip` (`VenireSwipeToggleCapsule`: borderless surfaceContainerHigh / secondaryContainer)
  const upscaleCapsule = () => {
    const active = upscaleActive() || props.activePanel === "upscale";
    const forceOn = upscale().forceUpscale;
    const badge = upscaleBadge();
    return (
      <VenireSwipeToggleCapsule
        testID="rossi-tool-upscale-chip"
        active={upscaleActive()}
        swipeAxis={swipeAxis()}
        height={ctrlHeight()}
        minWidth={ctrlHeight()}
        paddingHorizontal={showChipText() ? 12 : 10}
        fillColor={forceOn ? theme().colors.tertiaryContainer : theme().colors.secondaryContainer}
        activeForegroundColor={forceOn ? theme().colors.onTertiaryContainer : theme().colors.onSecondaryContainer}
        tooltip={upscaleText()}
        accessibilityLabel={upscaleText()}
        onTap={() => togglePanel("upscale")}
        onToggle={() => props.onToggleUpscale?.()}
        onLongPressStart={props.onLongPressCompareStart}
        onLongPressEnd={props.onLongPressCompareEnd}
      >
        <Icon
          source={AUTO_AWESOME}
          size={17}
          color={forceOn ? "onTertiaryContainer" : active ? "onSecondaryContainer" : "onSurfaceVariant"}
        />
        {showChipText() ? (
          <View class="flex-row items-center gap-[5px]">
            <Text
              class="text-[12px] font-semibold"
              style={{
                color: forceOn
                  ? theme().colors.onTertiaryContainer
                  : active
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurfaceVariant,
              }}
            >
              {upscaleText()}
            </Text>
            {forceOn ? (
              <View
                testID="rossi-tool-upscale-force-badge"
                class="px-[5px] py-[1px]"
                style={{
                  borderRadius: 999,
                  backgroundColor: theme().colors.tertiaryContainer,
                  borderWidth: 1,
                  borderColor: theme().colors.onTertiaryContainer,
                }}
              >
                <Text
                  class="text-[10px] font-bold"
                  style={{ color: theme().colors.onTertiaryContainer }}
                >
                  强制
                </Text>
              </View>
            ) : showChipBadge() && badge ? (
              <View
                class="px-[5px] py-[1px]"
                style={{
                  borderRadius: 999,
                  backgroundColor: active ? theme().colors.primaryContainer : theme().colors.surfaceContainerHighest,
                }}
              >
                <Text
                  class="text-[10px] font-bold"
                  style={{ color: active ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant }}
                >
                  {badge}
                </Text>
              </View>
            ) : null}
            <Text
              class="text-[10px]"
              style={{
                color: forceOn
                  ? theme().colors.onTertiaryContainer
                  : active
                    ? theme().colors.onSecondaryContainer
                    : theme().colors.onSurfaceVariant,
                opacity: 0.72,
              }}
            >
              ▾
            </Text>
          </View>
        ) : null}
      </VenireSwipeToggleCapsule>
    );
  };

  // Rossi `ExpressiveTranslateToolbarChip` (`VenireSwipeToggleCapsule`: identical pill geometry)
  const translateCapsule = () => {
    const active = translateActive() || props.activePanel === "translate";
    const badge = translateBadge();
    return (
      <VenireSwipeToggleCapsule
        testID="rossi-tool-translate-chip"
        active={translateActive()}
        swipeAxis={swipeAxis()}
        height={ctrlHeight()}
        minWidth={ctrlHeight()}
        paddingHorizontal={showChipText() ? 12 : 10}
        tooltip={readerLabel("translate")}
        accessibilityLabel={readerLabel("translate")}
        onTap={() => togglePanel("translate")}
        onToggle={() => props.onTogglePageTranslation?.()}
        onLongPressStart={props.onEditTranslation}
      >
        <Icon
          source={translate().pageEnabled && translate().displayMode === "overlay" ? LAYERS : TRANSLATE}
          size={17}
          color={active ? "onSecondaryContainer" : "onSurfaceVariant"}
        />
        {showChipText() ? (
          <View class="flex-row items-center gap-[5px]">
            <Text
              class="text-[12px] font-semibold"
              style={{ color: active ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant }}
            >
              {translateText()}
            </Text>
            {showChipBadge() && badge ? (
              <View
                class="px-[5px] py-[1px]"
                style={{
                  borderRadius: 999,
                  backgroundColor: active ? theme().colors.primaryContainer : theme().colors.surfaceContainerHighest,
                }}
              >
                <Text
                  class="text-[10px] font-bold"
                  style={{ color: active ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant }}
                >
                  {badge}
                </Text>
              </View>
            ) : null}
            <Text
              class="text-[10px]"
              style={{ color: active ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant, opacity: 0.72 }}
            >
              ▾
            </Text>
          </View>
        ) : null}
      </VenireSwipeToggleCapsule>
    );
  };

  // Rossi `_buildWindowConnectedGroup`: Download + Pin Top Bar tonal buttons
  const windowGroup = () =>
    props.onDownload || props.onTogglePinTop ? (
      <View class="flex-row items-center gap-[4px]">
        {props.onDownload ? (
          <VenireSuperellipseButton
            testID="rossi-tool-download-btn"
            accessibilityLabel={readerLabel(props.downloaded ? "downloaded" : "download")}
            onPress={props.onDownload}
            selected={Boolean(props.downloaded)}
            radius={props.downloaded ? 14 : 22}
            fillColor={props.downloaded ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
            style={{ width: ctrlHeight(), height: ctrlHeight() }}
          >
            <Icon
              source={props.downloaded ? DOWNLOAD_DONE : DOWNLOAD}
              size={18}
              color={props.downloaded ? "onSecondaryContainer" : "onSurfaceVariant"}
            />
          </VenireSuperellipseButton>
        ) : null}
        {props.onTogglePinTop ? (
          <VenireSuperellipseButton
            testID="rossi-tool-pin-top-btn"
            accessibilityLabel={readerLabel("pinTop")}
            onPress={props.onTogglePinTop}
            selected={Boolean(props.topPinned)}
            radius={props.topPinned ? 14 : 22}
            fillColor={props.topPinned ? theme().colors.secondaryContainer : theme().colors.surfaceContainerHigh}
            style={{ width: ctrlHeight(), height: ctrlHeight() }}
          >
            <Icon
              source={PUSH_PIN}
              size={18}
              color={props.topPinned ? "onSecondaryContainer" : "onSurfaceVariant"}
            />
          </VenireSuperellipseButton>
        ) : null}
      </View>
    ) : null;

  const groupDivider = () => (
    <View
      style={{
        width: 1,
        height: 22,
        marginHorizontal: 2,
        backgroundColor: theme().colors.outlineVariant,
      }}
    />
  );

  const toolsIsland = (includeRightActions: boolean) => (
    <Card
      testID="rossi-topbar-tools-island"
      variant="filled"
      radius={28}
      containerColor="surfaceContainerLow"
    >
      <View class="flex-row items-center gap-[8px] px-[8px] py-[4px]">
        {viewConnectedGroup()}
        {groupDivider()}
        {layoutGroup()}
        {groupDivider()}
        <View class="flex-row items-center gap-[6px]">
          {upscaleCapsule()}
          {translateCapsule()}
        </View>
        {windowGroup() ? groupDivider() : null}
        {windowGroup()}
        {includeRightActions ? (
          <View class="flex-row items-center gap-[4px]">
            {groupDivider()}
            {moreOverflowButton()}
            {prominentSettingsButton()}
          </View>
        ) : null}
      </View>
    </Card>
  );

  const secondaryPanel = () => {
    if (!props.activePanel) return null;
    if (props.activePanel === "upscale") {
      return (
        <View class="w-full flex-row justify-end" style={{ marginTop: 6 }}>
          <RossiUpscalePopover
            upscale={upscale()}
            autoUpscaleEnabled={props.upscaleAutoEnabled}
            resolutionThreshold={props.upscaleResolutionThreshold}
            conditionalUpscaleEnabled={props.upscaleConditionalEnabled}
            onSetAutoUpscale={props.onSetUpscaleAuto}
            onSetResolutionThreshold={props.onSetUpscaleThreshold}
            onSetConditionalUpscale={props.onSetUpscaleConditional}
            onClose={() => props.onTogglePanel(null)}
            onToggleUpscale={props.onToggleUpscale ?? props.onToggleBypassEnhanced}
            onToggleForceUpscale={props.onToggleForceUpscale}
            onToggleDenoise={props.onToggleDenoise}
            onToggleOriginalPreview={props.onToggleOriginalPreview}
            onSelectModel={props.onSelectUpscaleModel}
            onOpenFullSettings={props.onOpenUpscaleDrawer ?? props.onOpenSettings}
          />
        </View>
      );
    }
    if (props.activePanel === "translate") {
      return (
        <View class="w-full flex-row justify-end" style={{ marginTop: 6 }}>
          <RossiTranslatePopover
            translate={translate()}
            currentPage={props.currentPage}
            totalPages={props.totalPages}
            preprocessStage={props.translatePreprocessStage}
            autoTranslateEnabled={props.translateAutoPage}
            skipInpaintEnabled={props.translateSkipInpaint}
            onSetPreprocessStage={props.onSetTranslatePreprocessStage}
            onSetAutoTranslate={props.onSetTranslateAutoPage}
            onSetSkipInpaint={props.onSetTranslateSkipInpaint}
            onClose={() => props.onTogglePanel(null)}
            onTogglePageTranslation={props.onTogglePageTranslation}
            onSetDisplayMode={props.onSetTranslationDisplayMode}
            onToggleBilingualPanel={props.onToggleBilingualPanel}
            onStartChapterPreTranslate={props.onStartChapterPreTranslate}
            onPauseChapterPreTranslate={props.onPauseChapterPreTranslate}
            onStopChapterPreTranslate={props.onStopChapterPreTranslate}
          />
        </View>
      );
    }
    return (
      <View class="w-full flex-row justify-center" style={{ marginTop: 6 }}>
        <Card
          testID={`rossi-topbar-panel-${props.activePanel}`}
          variant="filled"
          radius={28}
          containerColor="surfaceContainerLow"
          style={{ maxWidth: "100%" }}
        >
          <View class="flex-row items-center justify-between gap-[10px] px-[12px] py-[8px]">
            <Scroll horizontal style={{ flex: 1, minWidth: 0 }}>
              <View class="flex-row items-center gap-[8px]">
                {props.activePanel === "layout" ? (
                  <View class="flex-row items-center gap-[8px]">
                    <ButtonGroup variant="connected" size="extraSmall">
                      <ButtonGroupItem
                        label={readerLabel("paged")}
                        selected={props.layoutMode === "paged"}
                        onPress={() => props.onLayoutModeChange("paged")}
                      />
                      <ButtonGroupItem
                        label={readerLabel("vertical")}
                        selected={props.layoutMode === "vertical"}
                        onPress={() => props.onLayoutModeChange("vertical")}
                      />
                    </ButtonGroup>
                    <Chip
                      variant="filter"
                      selected={props.doublePage}
                      label={readerLabel("double")}
                      onPress={props.onToggleDoublePage}
                    />
                    <Chip
                      variant="filter"
                      selected={props.rtl}
                      label={props.rtl ? readerLabel("rtlDir") : readerLabel("ltrDir")}
                      onPress={props.onToggleRtl}
                    />
                    {props.onSetSort || props.onSortOrderChange ? (
                      <Chip
                        variant="assist"
                        label={readerLabel("sort")}
                        leadingIcon={<Icon source={SORT} size={15} color="onSurfaceVariant" />}
                        onPress={() => togglePanel("sort")}
                      />
                    ) : null}
                    {props.onSetSlideshow && props.totalPages >= 2 ? (
                      <Chip
                        variant={playing() ? "filter" : "assist"}
                        selected={playing()}
                        label={readerLabel("slideshow")}
                        leadingIcon={<Icon source={PLAY_ARROW} size={15} color="onSurfaceVariant" />}
                        onPress={() => togglePanel("slideshow")}
                      />
                    ) : null}
                  </View>
                ) : null}

                {props.activePanel === "zoom" ? (
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label={readerLabel("original")}
                      selected={props.fitMode === "original" && (props.zoom ?? 1) === 1}
                      onPress={() => props.onFitModeChange("original")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("contain")}
                      selected={props.fitMode === "contain"}
                      onPress={() => props.onFitModeChange("contain")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("width")}
                      selected={props.fitMode === "fit_width"}
                      onPress={() => props.onFitModeChange("fit_width")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("height")}
                      selected={props.fitMode === "fit_height"}
                      onPress={() => props.onFitModeChange("fit_height")}
                    />
                  </ButtonGroup>
                ) : null}

                {props.activePanel === "zoom" && props.onZoomTo ? (
                  <ButtonGroup variant="connected" size="extraSmall">
                    {[2, 4].map((scale) => (
                      <ButtonGroupItem
                        label={`${scale}×`}
                        selected={props.fitMode === "original" && props.zoom === scale}
                        onPress={() => props.onZoomTo?.(scale)}
                      />
                    ))}
                  </ButtonGroup>
                ) : null}

                {props.activePanel === "rotate" ? (
                  <View class="flex-row items-center gap-[8px]">
                    <Button
                      variant="tonal"
                      size="small"
                      label={readerLabel("clockwise")}
                      onPress={props.onRotateStep}
                    />
                    {props.rotationDeg != null ? <Chip variant="assist" label={`${props.rotationDeg}°`} /> : null}
                    <Button
                      variant="text"
                      size="small"
                      label={props.rotationDeg == null ? "−90°" : readerLabel("reset")}
                      onPress={props.onResetRotation}
                    />
                  </View>
                ) : null}

                {props.activePanel === "slideshow" && props.onSetSlideshow ? (
                  <View class="flex-row items-center gap-2">
                    {playing() ? (
                      <View class="flex-row items-center gap-1">
                        <Button
                          testID="rossi-slides-pause"
                          size="small"
                          variant="tonal"
                          label={readerLabel(props.nativeSettings?.paused ? "resume" : "pause")}
                          onPress={() => props.onPauseSlideshow?.(!props.nativeSettings?.paused)}
                        />
                        <Button
                          testID="rossi-slides-stop"
                          size="small"
                          variant="text"
                          label={readerLabel("stop")}
                          onPress={() => props.onSetSlideshow?.(0)}
                        />
                      </View>
                    ) : null}
                    <ButtonGroup variant="connected" size="extraSmall">
                      {[3, 5, 10].map((seconds) => (
                        <ButtonGroupItem
                          label={readerLabel("interval", { seconds })}
                          selected={(props.nativeSettings?.intervalMs || props.slideshowIntervalMs) === seconds * 1000}
                          onPress={() => props.onSetSlideshow?.(seconds * 1000)}
                        />
                      ))}
                    </ButtonGroup>
                  </View>
                ) : null}

                {props.activePanel === "sort" && props.onSetSort ? (
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label={readerLabel("sourceOrder")}
                      selected={props.nativeSettings?.sort === "original"}
                      onPress={() => props.onSetSort?.("original")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("ascending")}
                      selected={props.nativeSettings?.sort === "name"}
                      onPress={() => props.onSetSort?.("name")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("descending")}
                      selected={props.nativeSettings?.sort === "name_desc"}
                      onPress={() => props.onSetSort?.("name_desc")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("reverse")}
                      selected={props.nativeSettings?.sort === "reverse"}
                      onPress={() => props.onSetSort?.("reverse")}
                    />
                  </ButtonGroup>
                ) : props.activePanel === "sort" ? (
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label={readerLabel("natural")}
                      selected={props.sortOrder === "natural"}
                      onPress={() => props.onSortOrderChange?.("natural")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("ascending")}
                      selected={props.sortOrder === "name_asc"}
                      onPress={() => props.onSortOrderChange?.("name_asc")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("descending")}
                      selected={props.sortOrder === "name_desc"}
                      onPress={() => props.onSortOrderChange?.("name_desc")}
                    />
                  </ButtonGroup>
                ) : null}

              </View>
            </Scroll>
            <IconButton
              testID="rossi-topbar-panel-close-btn"
              size="small"
              accessibilityLabel={readerLabel("closePanel")}
              onPress={() => props.onTogglePanel(null)}
            >
              <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
            </IconButton>
          </View>
        </Card>
      </View>
    );
  };

  return (
    <VenireActionGlowLayer placement="foreground" testID="rossi-reader-topbar-glow-layer">
      <View
        testID="rossi-reader-topbar"
        class="w-full flex-col"
        style={{
          paddingHorizontal: ROSSI_TOP_BAR_HORIZONTAL_MARGIN,
          paddingTop: 8,
          paddingBottom: 4,
        }}
      >
        {spec().isSingleRow ? (
          <View class="w-full flex-row items-center gap-[8px]">
            {backIsland()}
            {titleCapsule()}
            {externalIsland()}
            {toolsIsland(true)}
          </View>
        ) : (
          <View class="w-full flex-col" style={{ rowGap: spec().isMobile ? 6 : 8 }}>
            <View class="w-full flex-row items-center gap-[8px]">
              {backIsland()}
              {titleCapsule()}
              {rightActionIsland()}
            </View>
            {/* Centered Row 2 matching original Rossi `reader_toolbar_rows_part.dart` */}
            <View class="w-full flex-row items-center justify-center">
              <Scroll horizontal>
                <View class="flex-row items-center justify-center gap-[8px]">
                  {externalIsland()}
                  {toolsIsland(false)}
                </View>
              </Scroll>
            </View>
          </View>
        )}
        {secondaryPanel()}
      </View>
    </VenireActionGlowLayer>
  );
}

// Rossi-aligned separated floating island top bar (`ComicReadAppBar` + `reader_toolbar_rows_part.dart`
// + `reader_upscale_status_chip.dart` + `reader_translate_toolbar_chip.dart`).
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
  CLOSE,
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
  readonly onSelectUpscaleModel?: (modelId: string) => void;
  readonly onTogglePageTranslation?: () => void;
  readonly onSetTranslationDisplayMode?: (mode: TranslateDisplayMode) => void;
  readonly onToggleBilingualPanel?: () => void;
  readonly onStartChapterPreTranslate?: () => void;
  readonly onPauseChapterPreTranslate?: () => void;
  readonly onStopChapterPreTranslate?: () => void;
  readonly onTogglePinTop?: () => void;
  readonly onOpenMore?: () => void;
  readonly onOpenSettings?: () => void;
}

/**
 * Separated floating island top bar matching original Rossi's MD3E reader chrome:
 * - Row 1: `[Back Island]` + `[Title Capsule (title + subtitle only)]` + `[More + Settings Island]`
 * - Row 2 (centered): `[External Actions Island]` + `[Connected Tools + Layout + Upscale + Translate + Window Island]`
 * - Single-row at `>= 1320px` (or `>= 1560px` with external actions)
 * - Mutually exclusive expandable secondary panel (`layout`, `zoom`, `rotate`, `sort`, `slideshow`, `upscale`, `translate`)
 */
export function RossiReaderTopBar(props: RossiReaderTopBarProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const hasExternal = () => (props.externalActions?.length ?? 0) > 0;
  const spec = () => resolveRossiTopBarLayout(props.availableWidth, hasExternal());
  const playing = () => (props.nativeSettings?.intervalMs ?? 0) > 0;
  const upscale = () => props.upscale ?? DEFAULT_READER_UPSCALE_STATE;
  const translate = () => props.translate ?? DEFAULT_READER_TRANSLATE_STATE;

  const togglePanel = (panel: RossiReaderPanelId) => {
    props.onTogglePanel(props.activePanel === panel ? null : panel);
  };

  const upscaleActive = () =>
    upscale().bookEnabled || upscale().forceUpscale || upscale().denoiseEnabled;

  const upscaleChipLabel = () => {
    const u = upscale();
    if (u.originalPreview) return readerLabel("upscaleCompare");
    if (u.phase === "applied" && (u.bookEnabled || u.forceUpscale)) {
      return `${readerLabel("upscaleApplied")} ${u.scale}×`;
    }
    if (u.denoiseEnabled && !u.bookEnabled && !u.forceUpscale) {
      return readerLabel("upscaleDenoise");
    }
    if (u.phase === "skipped") return readerLabel("upscaleSkipped");
    return readerLabel("upscale");
  };

  const translateActive = () =>
    translate().pageEnabled || translate().chapterPhase === "running";

  const translateChipLabel = () => {
    const tr = translate();
    if (tr.chapterPhase === "running" && tr.chapterTotal > 0) {
      return `${readerLabel("translate")} ${tr.chapterDone}/${tr.chapterTotal}`;
    }
    if (tr.phase === "blocked_by_original_preview") {
      return readerLabel("translateComparing");
    }
    if (tr.pageEnabled) {
      return tr.displayMode === "overlay"
        ? `${readerLabel("translate")}·${readerLabel("translateOverlay")}`
        : `${readerLabel("translate")}·${readerLabel("translateBaked")}`;
    }
    return readerLabel("translate");
  };

  const backIsland = () => (
    <Card
      testID="rossi-topbar-back-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerHigh"
    >
      <View class="p-[2px]">
        <IconButton
          testID="rossi-reader-back-btn"
          size="small"
          accessibilityLabel={readerLabel("back")}
          onPress={props.onBack}
        >
          <Icon source={ARROW_BACK} size={20} color="onSurface" />
        </IconButton>
      </View>
    </Card>
  );

  // Original Rossi title capsule shows title + subtitle only (no embedded page-count badge).
  const titleCapsule = () => (
    <Card
      testID="rossi-topbar-title-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerHigh"
      style={{ flex: 1, minWidth: 0 }}
    >
      <View class="flex-row items-center gap-[8px] px-[14px] py-[6px]">
        <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="text-[13px] font-semibold truncate"
            style={{ color: theme().colors.onSurface }}
          >
            {props.title}
          </Text>
          {props.subtitle ? (
            <Text
              class="text-[11px] truncate"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {props.subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );

  const rightActionIsland = () => (
    <Card
      testID="rossi-topbar-right-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerHigh"
    >
      <View class="flex-row items-center gap-[2px] px-[4px] py-[2px]">
        <IconButton
          testID="rossi-tool-more-btn"
          size="small"
          accessibilityLabel={readerLabel("more")}
          onPress={props.onOpenMore ?? props.onOpenSettings}
        >
          <Icon source={MORE_VERT} size={18} color="onSurface" />
        </IconButton>
        <IconButton
          testID="rossi-mobile-settings-btn"
          size="small"
          accessibilityLabel={readerLabel("settings")}
          onPress={props.onOpenSettings ?? props.onOpenMore}
        >
          <Icon source={SETTINGS} size={18} color="onSurface" />
        </IconButton>
      </View>
    </Card>
  );

  const externalIsland = () =>
    hasExternal() ? (
      <Card
        testID="rossi-topbar-external-island"
        variant="filled"
        radius={999}
        containerColor="surfaceContainerHigh"
      >
        <View class="flex-row items-center gap-[4px] px-[6px] py-[2px]">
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

  const toolsIsland = () => (
    <Card
      testID="rossi-topbar-tools-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerHigh"
    >
      <View class="flex-row items-center gap-[4px] px-[6px] py-[2px]">
        <IconButton
          testID="rossi-tool-zoom-btn"
          size="small"
          accessibilityLabel={readerLabel("zoom")}
          selected={props.activePanel === "zoom"}
          onPress={() => togglePanel("zoom")}
        >
          <Icon source={TUNE} size={18} color={props.activePanel === "zoom" ? "primary" : "onSurface"} />
        </IconButton>
        <IconButton
          testID="rossi-tool-rotate-btn"
          size="small"
          accessibilityLabel={readerLabel("rotate")}
          selected={props.activePanel === "rotate"}
          onPress={() => togglePanel("rotate")}
        >
          <Icon source={RESTART_ALT} size={18} color={props.activePanel === "rotate" ? "primary" : "onSurface"} />
        </IconButton>
        <IconButton
          testID="rossi-tool-layout-btn"
          size="small"
          accessibilityLabel={readerLabel("layout")}
          selected={props.activePanel === "layout"}
          onPress={() => togglePanel("layout")}
        >
          <Icon source={VIEW_AGENDA} size={18} color={props.activePanel === "layout" ? "primary" : "onSurface"} />
        </IconButton>
        <IconButton
          testID="rossi-tool-sort-btn"
          size="small"
          accessibilityLabel={readerLabel("sort")}
          disabled={!props.onSortOrderChange && !props.onSetSort}
          selected={props.activePanel === "sort"}
          onPress={() => togglePanel("sort")}
        >
          <Icon source={SORT} size={18} color={props.activePanel === "sort" ? "primary" : "onSurface"} />
        </IconButton>
        <IconButton
          testID="rossi-tool-slideshow-btn"
          size="small"
          accessibilityLabel={readerLabel("slideshow")}
          disabled={!props.onSetSlideshow || !props.onPauseSlideshow || props.totalPages < 2}
          selected={props.activePanel === "slideshow" || playing()}
          onPress={() => togglePanel("slideshow")}
        >
          <Icon source={PLAY_ARROW} size={18} color={props.activePanel === "slideshow" ? "primary" : "onSurface"} />
        </IconButton>

        {/* Rossi inline LayoutGroup capsule on desktop widths */}
        {!spec().isMobile ? (
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              label={props.layoutMode === "vertical" ? readerLabel("vertical") : readerLabel("paged")}
              selected={props.layoutMode === "vertical"}
              onPress={() => props.onLayoutModeChange(props.layoutMode === "vertical" ? "paged" : "vertical")}
            />
            <ButtonGroupItem
              label={readerLabel("double")}
              selected={props.doublePage}
              onPress={props.onToggleDoublePage}
            />
            <ButtonGroupItem
              label={props.rtl ? "RTL" : "LTR"}
              selected={props.rtl}
              onPress={props.onToggleRtl}
            />
          </ButtonGroup>
        ) : null}

        {/* Rossi MD3E Super-Resolution Status Capsule */}
        <Chip
          testID="rossi-tool-upscale-chip"
          variant={upscaleActive() || props.activePanel === "upscale" ? "filter" : "assist"}
          selected={upscaleActive() || props.activePanel === "upscale"}
          label={upscaleChipLabel()}
          leadingIcon={
            <Icon
              source={AUTO_AWESOME}
              size={16}
              color={upscaleActive() || props.activePanel === "upscale" ? "primary" : "onSurfaceVariant"}
            />
          }
          onPress={() => togglePanel("upscale")}
        />

        {/* Rossi MD3E Manga Translation Status Capsule */}
        <Chip
          testID="rossi-tool-translate-chip"
          variant={translateActive() || props.activePanel === "translate" ? "filter" : "assist"}
          selected={translateActive() || props.activePanel === "translate"}
          label={translateChipLabel()}
          leadingIcon={
            <Icon
              source={translate().pageEnabled && translate().displayMode === "overlay" ? LAYERS : TRANSLATE}
              size={16}
              color={translateActive() || props.activePanel === "translate" ? "primary" : "onSurfaceVariant"}
            />
          }
          onPress={() => togglePanel("translate")}
        />

        {/* Rossi WindowGroup: Pin Top Bar */}
        {props.onTogglePinTop ? (
          <IconButton
            testID="rossi-tool-pin-top-btn"
            size="small"
            accessibilityLabel={readerLabel("pinTop")}
            selected={props.topPinned}
            onPress={props.onTogglePinTop}
          >
            <Icon source={PUSH_PIN} size={17} color={props.topPinned ? "primary" : "onSurfaceVariant"} />
          </IconButton>
        ) : null}
      </View>
    </Card>
  );

  const secondaryPanel = () => {
    if (!props.activePanel) return null;
    const u = upscale();
    const tr = translate();
    return (
      <Card
        testID={`rossi-topbar-panel-${props.activePanel}`}
        variant="filled"
        radius={20}
        containerColor="surfaceContainerHighest"
        style={{ marginTop: 6 }}
      >
        <View class="flex-row items-center justify-between gap-[10px] px-[12px] py-[8px]">
          <Scroll horizontal style={{ flex: 1, minWidth: 0 }}>
            <View class="flex-row items-center gap-[8px]">
              {props.activePanel === "layout" ? (
                <View class="flex-row items-center gap-[8px]" style={{ flexWrap: "wrap" }}>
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
                    label="RTL"
                    onPress={props.onToggleRtl}
                  />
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
                        selected={props.nativeSettings?.intervalMs === seconds * 1000}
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

              {props.activePanel === "upscale" ? (
                <View class="flex-row items-center gap-[8px]">
                  <Chip
                    testID="rossi-upscale-book-toggle"
                    variant="filter"
                    selected={u.bookEnabled}
                    label={readerLabel("upscaleBook")}
                    onPress={props.onToggleUpscale ?? props.onToggleBypassEnhanced}
                  />
                  <Chip
                    testID="rossi-upscale-force-toggle"
                    variant="filter"
                    selected={u.forceUpscale}
                    label={readerLabel("upscaleForce")}
                    onPress={props.onToggleForceUpscale}
                  />
                  <Chip
                    testID="rossi-upscale-denoise-toggle"
                    variant="filter"
                    selected={u.denoiseEnabled}
                    label={readerLabel("upscaleDenoise")}
                    onPress={props.onToggleDenoise}
                  />
                  <Chip
                    testID="rossi-upscale-compare-toggle"
                    variant="filter"
                    selected={u.originalPreview}
                    label={readerLabel("upscaleCompare")}
                    onPress={props.onToggleOriginalPreview}
                  />
                  <ButtonGroup variant="connected" size="extraSmall">
                    {[
                      { id: "realcugan_4x", label: "Real-CUGAN 4×" },
                      { id: "realesrgan_anime6b", label: "Anime6B 4×" },
                      { id: "mangajanai_4x", label: "MangaJaNai 4×" },
                      { id: "mangajanai_2x", label: "MangaJaNai 2×" },
                    ].map((m) => (
                      <ButtonGroupItem
                        label={m.label}
                        selected={u.modelId === m.id}
                        onPress={() => props.onSelectUpscaleModel?.(m.id)}
                      />
                    ))}
                  </ButtonGroup>
                  {u.sourceWidth > 0 && u.sourceHeight > 0 ? (
                    <Chip
                      variant="assist"
                      label={
                        u.enhancedWidth > 0
                          ? `${u.sourceWidth}×${u.sourceHeight} → ${u.enhancedWidth}×${u.enhancedHeight}`
                          : `${u.sourceWidth}×${u.sourceHeight}`
                      }
                    />
                  ) : null}
                </View>
              ) : null}

              {props.activePanel === "translate" ? (
                <View class="flex-row items-center gap-[8px]">
                  <Chip
                    testID="rossi-translate-page-toggle"
                    variant="filter"
                    selected={tr.pageEnabled}
                    label={readerLabel("translatePage")}
                    onPress={props.onTogglePageTranslation}
                  />
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label={readerLabel("translateOverlay")}
                      selected={tr.displayMode === "overlay"}
                      onPress={() => props.onSetTranslationDisplayMode?.("overlay")}
                    />
                    <ButtonGroupItem
                      label={readerLabel("translateBaked")}
                      selected={tr.displayMode === "baked"}
                      onPress={() => props.onSetTranslationDisplayMode?.("baked")}
                    />
                  </ButtonGroup>
                  <Chip
                    testID="rossi-translate-bilingual-toggle"
                    variant="filter"
                    selected={tr.bilingualOpen}
                    label={readerLabel("translateBilingual")}
                    onPress={props.onToggleBilingualPanel}
                  />
                  {tr.chapterPhase === "running" ? (
                    <View class="flex-row items-center gap-[4px]">
                      <Button
                        testID="rossi-translate-chapter-pause"
                        variant="tonal"
                        size="small"
                        label={readerLabel("pause")}
                        onPress={props.onPauseChapterPreTranslate}
                      />
                      <Button
                        testID="rossi-translate-chapter-stop"
                        variant="text"
                        size="small"
                        label={readerLabel("stop")}
                        onPress={props.onStopChapterPreTranslate}
                      />
                    </View>
                  ) : (
                    <Button
                      testID="rossi-translate-chapter-start"
                      variant="tonal"
                      size="small"
                      label={
                        tr.chapterPhase === "paused"
                          ? `${readerLabel("resume")} (${tr.chapterDone}/${tr.chapterTotal})`
                          : readerLabel("translateChapter")
                      }
                      onPress={props.onStartChapterPreTranslate}
                    />
                  )}
                </View>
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
    );
  };

  return (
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
          {toolsIsland()}
          {rightActionIsland()}
        </View>
      ) : (
        <View class="w-full flex-col gap-[6px]">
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
                {toolsIsland()}
              </View>
            </Scroll>
          </View>
        </View>
      )}
      {secondaryPanel()}
    </View>
  );
}

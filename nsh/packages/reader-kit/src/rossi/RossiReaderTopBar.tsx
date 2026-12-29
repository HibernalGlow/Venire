// Rossi-aligned separated floating island top bar (`ComicReadAppBar` + `reader_toolbar_rows_part.dart`).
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
  MORE_VERT,
  PLAY_ARROW,
  RESTART_ALT,
  SETTINGS,
  SORT,
  TUNE,
  VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import type { ReaderSettings, ReaderSort } from "./rossi_native_session";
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
  readonly onOpenMore?: () => void;
  readonly onOpenSettings?: () => void;
}

/**
 * Separated floating island top bar matching Rossi's MD3E reader chrome:
 * - Back island
 * - Title + progress capsule
 * - Optional external-source island
 * - Reading tools island (`sort`, `zoom`, `rotate`, `layout`, `slideshow`, `more`)
 * - Mutually exclusive expandable secondary panel
 */
export function RossiReaderTopBar(props: RossiReaderTopBarProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const hasExternal = () => (props.externalActions?.length ?? 0) > 0;
  const spec = () => resolveRossiTopBarLayout(props.availableWidth, hasExternal());
  const playing = () => (props.nativeSettings?.intervalMs ?? 0) > 0;

  const togglePanel = (panel: RossiReaderPanelId) => {
    props.onTogglePanel(props.activePanel === panel ? null : panel);
  };

  const pageLabel = () =>
    props.totalPages > 0 ? `${props.currentPage + 1} / ${props.totalPages}` : "0 / 0";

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

  const titleCapsule = () => (
    <Card
      testID="rossi-topbar-title-island"
      variant="filled"
      radius={999}
      containerColor="surfaceContainerHigh"
      style={{ flex: 1, minWidth: 0 }}
    >
      <View class="flex-row items-center justify-between gap-[8px] px-[14px] py-[6px]">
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
        <Chip
          testID="rossi-topbar-page-badge"
          variant="assist"
          label={pageLabel()}
          onPress={props.onOpenJump}
        />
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
      <View class="flex-row items-center gap-[2px] px-[4px] py-[2px]">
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
          testID="rossi-tool-sort-btn"
          size="small"
          accessibilityLabel={readerLabel("sort")}
          disabled={!props.onSortOrderChange && !props.onSetSort}
          selected={props.activePanel === "sort"}
          onPress={() => togglePanel("sort")}
        >
          <Icon source={SORT} size={18} color={props.activePanel === "sort" ? "primary" : "onSurface"} />
        </IconButton>
        {props.onToggleBypassEnhanced ? (
          <IconButton
            testID="rossi-tool-enhance-btn"
            size="small"
            accessibilityLabel={props.bypassEnhanced ? readerLabel("originalTrack") : readerLabel("enhanced")}
            selected={!props.bypassEnhanced}
            onPress={props.onToggleBypassEnhanced}
          >
            <Icon source={AUTO_AWESOME} size={18} color={!props.bypassEnhanced ? "primary" : "onSurfaceVariant"} />
          </IconButton>
        ) : null}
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
        <IconButton
          testID="rossi-tool-more-btn"
          size="small"
          accessibilityLabel={readerLabel("more")}
          onPress={props.onOpenMore ?? props.onOpenSettings}
        >
          <Icon source={MORE_VERT} size={18} color="onSurface" />
        </IconButton>
      </View>
    </Card>
  );

  const secondaryPanel = () => {
    if (!props.activePanel) return null;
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
                  <ButtonGroupItem label={`${scale}×`}
                    selected={props.fitMode === "original" && props.zoom === scale}
                    onPress={() => props.onZoomTo?.(scale)} />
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
                    <Button testID="rossi-slides-pause" size="small" variant="tonal"
                      label={readerLabel(props.nativeSettings?.paused ? "resume" : "pause")}
                      onPress={() => props.onPauseSlideshow?.(!props.nativeSettings?.paused)} />
                    <Button testID="rossi-slides-stop" size="small" variant="text"
                      label={readerLabel("stop")} onPress={() => props.onSetSlideshow?.(0)} />
                  </View>
                ) : null}
                <ButtonGroup variant="connected" size="extraSmall">
                  {[3, 5, 10].map(seconds => (
                    <ButtonGroupItem label={readerLabel("interval", { seconds })}
                      selected={props.nativeSettings?.intervalMs === seconds * 1000}
                      onPress={() => props.onSetSlideshow?.(seconds * 1000)} />
                  ))}
                </ButtonGroup>
              </View>
            ) : null}

            {props.activePanel === "sort" && props.onSetSort ? (
              <ButtonGroup variant="connected" size="extraSmall">
                <ButtonGroupItem label={readerLabel("sourceOrder")}
                  selected={props.nativeSettings?.sort === "original"}
                  onPress={() => props.onSetSort?.("original")} />
                <ButtonGroupItem label={readerLabel("ascending")}
                  selected={props.nativeSettings?.sort === "name"}
                  onPress={() => props.onSetSort?.("name")} />
                <ButtonGroupItem label={readerLabel("descending")}
                  selected={props.nativeSettings?.sort === "name_desc"}
                  onPress={() => props.onSetSort?.("name_desc")} />
                <ButtonGroupItem label={readerLabel("reverse")}
                  selected={props.nativeSettings?.sort === "reverse"}
                  onPress={() => props.onSetSort?.("reverse")} />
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
        </View>
      ) : (
        <View class="w-full flex-col gap-[6px]">
          <View class="w-full flex-row items-center gap-[8px]">
            {backIsland()}
            {titleCapsule()}
            {spec().isMobile ? (
              <Card variant="filled" radius={999} containerColor="surfaceContainerHigh">
                <View class="p-[2px]">
                  <IconButton
                    testID="rossi-mobile-settings-btn"
                    size="small"
                    accessibilityLabel={readerLabel("settings")}
                    onPress={props.onOpenSettings ?? props.onOpenMore}
                  >
                    <Icon source={SETTINGS} size={20} color="onSurface" />
                  </IconButton>
                </View>
              </Card>
            ) : null}
          </View>
          <Scroll horizontal style={{ width: "100%" }}>
            <View class="flex-row items-center gap-[8px]">
              {externalIsland()}
              {toolsIsland()}
            </View>
          </Scroll>
        </View>
      )}
      {secondaryPanel()}
    </View>
  );
}

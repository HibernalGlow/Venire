// Secondary inline control panel for `RossiReaderTopBar` (`layout`, `zoom`, `rotate`, `slideshow`, `sort`).
// Extracted to keep `RossiReaderTopBar.tsx` well under the 1000-line ceiling while reusing `nsh-m3 0.3.3`
// and semantic theme tokens with zero hardcoded colors.

import { Scroll, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  IconButton,
} from "nsh-m3";
import { CLOSE, PLAY_ARROW, SORT } from "nsh-m3/icons/rounded";
import { readerLabel } from "./rossi_reader_i18n";
import type { ReaderSettings, ReaderSort } from "./rossi_native_session";
import type {
  RossiReaderFitMode,
  RossiReaderLayoutMode,
  RossiReaderPanelId,
  RossiReaderSortOrder,
} from "./rossi_reader_contract";

export interface RossiReaderTopBarPanelProps {
  readonly activePanel: Exclude<RossiReaderPanelId, "upscale" | "translate">;
  readonly totalPages: number;
  readonly layoutMode?: RossiReaderLayoutMode;
  readonly doublePage: boolean;
  readonly rtl: boolean;
  readonly rotationDeg?: number;
  readonly fitMode?: RossiReaderFitMode;
  readonly zoom?: number;
  readonly sortOrder?: RossiReaderSortOrder;
  readonly nativeSettings?: ReaderSettings;
  readonly slideshowIntervalMs?: number;
  readonly playing: boolean;
  readonly onTogglePanel: (panel: RossiReaderPanelId | null) => void;
  readonly onLayoutModeChange: (mode: RossiReaderLayoutMode) => void;
  readonly onToggleDoublePage: () => void;
  readonly onToggleRtl: () => void;
  readonly onRotateStep: () => void;
  readonly onResetRotation: () => void;
  readonly onFitModeChange: (fit: RossiReaderFitMode) => void;
  readonly onZoomTo?: (zoom: number) => void;
  readonly onSetSort?: (order: ReaderSort) => void;
  readonly onSortOrderChange?: (order: RossiReaderSortOrder) => void;
  readonly onSetSlideshow?: (ms: number) => void;
  readonly onPauseSlideshow?: (paused: boolean) => void;
}

export function RossiReaderTopBarPanel(props: RossiReaderTopBarPanelProps) {
  const switchPanel = (panel: RossiReaderPanelId) => {
    props.onTogglePanel(props.activePanel === panel ? null : panel);
  };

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
                      onPress={() => switchPanel("sort")}
                    />
                  ) : null}
                  {props.onSetSlideshow && props.totalPages >= 2 ? (
                    <Chip
                      variant={props.playing ? "filter" : "assist"}
                      selected={props.playing}
                      label={readerLabel("slideshow")}
                      leadingIcon={<Icon source={PLAY_ARROW} size={15} color="onSurfaceVariant" />}
                      onPress={() => switchPanel("slideshow")}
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
                  {props.playing ? (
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
}

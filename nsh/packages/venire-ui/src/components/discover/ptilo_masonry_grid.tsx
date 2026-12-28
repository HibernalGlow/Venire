/**
 * Real NSH TSX port of `ptilo_masonry_grid.dart`.
 * Implements adaptive column counts, aspect-ratio damping, and balanced column masonry layout.
 */

import { Text, View, type Child } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type PtiloCardAspectMode = "masonry" | "square" | "portrait" | "landscape";
export type PtiloCardInfoStyle = "overlay" | "below" | "minimal";
export type PtiloFeedLayoutMode = "masonry" | "grid" | "stream";

export function computePtiloAspectRatio(
  width: number,
  height: number,
  mode: PtiloCardAspectMode,
): number {
  switch (mode) {
    case "square":
      return 1.0;
    case "portrait":
      return 0.75;
    case "landscape":
      return 4 / 3;
    case "masonry": {
      if (width <= 0 || height <= 0) return 0.82;
      const raw = width / height;
      return Math.max(0.58, Math.min(1.85, raw));
    }
  }
}

export function computePtiloAspectRatioOrNull(
  width: number,
  height: number,
  mode: PtiloCardAspectMode,
): number | null {
  if (mode === "masonry" && (width <= 0 || height <= 0)) {
    return null;
  }
  return computePtiloAspectRatio(width, height, mode);
}

export function computeAdaptiveColumnCount(
  viewportWidth: number,
  layoutMode: PtiloFeedLayoutMode,
  densityOffset: number = 0,
): number {
  if (layoutMode === "stream") return 1;
  let base = 2;
  if (viewportWidth >= 1400) base = 6;
  else if (viewportWidth >= 1120) base = 5;
  else if (viewportWidth >= 860) base = 4;
  else if (viewportWidth >= 600) base = 3;
  return Math.max(1, Math.min(8, base + Math.round(densityOffset)));
}

export function partitionIntoColumns<T>(
  items: readonly T[],
  columnCount: number,
): T[][] {
  const cols = Math.max(1, Math.floor(columnCount));
  const buckets: T[][] = Array.from({ length: cols }, () => []);
  items.forEach((item, index) => {
    buckets[index % cols].push(item);
  });
  return buckets;
}

export interface PtiloSliverMasonryGridProps<T = unknown> {
  readonly items: readonly T[];
  readonly columnCount?: number;
  readonly viewportWidth?: number;
  readonly densityOffset?: number;
  readonly mainAxisSpacing?: number;
  readonly crossAxisSpacing?: number;
  readonly horizontalMode?: boolean;
  readonly emptyLabel?: string;
  readonly keyOf?: (item: T, index: number) => string;
  readonly renderItem: (item: T, index: number) => Child;
  readonly testID?: string;
}

export function Tree_PtiloSliverMasonryGrid_build<T = unknown>(
  props: PtiloSliverMasonryGridProps<T>,
) {
  const theme = useVenireExpressiveTheme();
  const mainGap = props.mainAxisSpacing ?? 12;
  const crossGap = props.crossAxisSpacing ?? 12;
  const colCount =
    props.columnCount ??
    computeAdaptiveColumnCount(
      props.viewportWidth ?? 960,
      "masonry",
      props.densityOffset ?? 0,
    );

  if (props.items.length === 0) {
    return (
      <View
        testID={props.testID ?? "ptilo-masonry-grid-empty"}
        style={{
          paddingVertical: 28,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
          {props.emptyLabel ?? "暂无可展示作品"}
        </Text>
      </View>
    );
  }

  if (props.horizontalMode) {
    return (
      <View
        testID={props.testID ?? "ptilo-masonry-grid-horizontal"}
        style={{
          flexDirection: "row",
          columnGap: crossGap,
          overflow: "hidden",
        }}
      >
        {props.items.map((item, idx) => (
          <View key={props.keyOf ? props.keyOf(item, idx) : String(idx)}>
            {props.renderItem(item, idx)}
          </View>
        ))}
      </View>
    );
  }

  const columns = partitionIntoColumns(props.items, colCount);

  return (
    <View
      testID={props.testID ?? "ptilo-masonry-grid"}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        columnGap: crossGap,
        width: "100%",
      }}
    >
      {columns.map((bucket, colIdx) => (
        <View
          key={`col-${colIdx}`}
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "column",
            rowGap: mainGap,
          }}
        >
          {bucket.map((item, rowIdx) => {
            const globalIdx = rowIdx * columns.length + colIdx;
            return (
              <View key={props.keyOf ? props.keyOf(item, globalIdx) : String(globalIdx)}>
                {props.renderItem(item, globalIdx)}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * NSH-70 Native Sticky-Header & Pull-to-Refresh Grouped List.
 * Uses `<List stickyHeaderIndices onViewableItemsChange refreshing onRefresh>` directly.
 */
import { type JSX, List, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type VenireStickyRow<T> =
  | { readonly kind: "header"; readonly id: string; readonly title: string; readonly badge?: string }
  | { readonly kind: "item"; readonly id: string; readonly data: T };

export interface VenireStickyGroupedListProps<T> {
  readonly rows: () => readonly VenireStickyRow<T>[];
  readonly stickyHeaderIndices: () => number[];
  readonly estimatedItemSize?: number;
  readonly refreshing?: () => boolean;
  readonly onRefresh?: () => void;
  readonly onViewableIndicesChange?: (indices: number[]) => void;
  readonly renderItem: (item: T, index: number) => JSX.Element;
  readonly testID?: string;
}

export function computeStickyHeaderIndices<T>(rows: readonly VenireStickyRow<T>[]): number[] {
  const indices: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind === "header") indices.push(i);
  }
  return indices;
}

export function VenireStickyGroupedList<T>(props: VenireStickyGroupedListProps<T>) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <List<VenireStickyRow<T>>
      testID={props.testID ?? "venire_sticky_grouped_list"}
      each={props.rows()}
      estimatedItemSize={props.estimatedItemSize ?? 52}
      stickyHeaderIndices={props.stickyHeaderIndices()}
      refreshing={props.refreshing?.()}
      onRefresh={props.onRefresh}
      onViewableItemsChange={
        props.onViewableIndicesChange
          ? ({ viewableItems }) => props.onViewableIndicesChange?.(viewableItems.map((row) => row.index))
          : undefined
      }
      class="flex-1 w-full"
      contentStyle={{ paddingHorizontal: 12, paddingBottom: 16, gap: 6 }}
    >
      {(row, index) => {
        const entry = row();
        if (entry.kind === "header") {
          return (
            <View
              testID={`sticky_header_${entry.id}`}
              class="flex-row items-center justify-between px-[12px] py-[8px] rounded-[12px]"
              style={{
                backgroundColor: colors().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: colors().outlineVariant,
              }}
            >
              <Text class="text-[12px] font-semibold" style={{ color: colors().onSurface }}>
                {entry.title}
              </Text>
              {entry.badge ? (
                <Text class="text-[11px]" style={{ color: colors().onSurfaceVariant }}>
                  {entry.badge}
                </Text>
              ) : null}
            </View>
          );
        }
        return props.renderItem(entry.data, index());
      }}
    </List>
  );
}

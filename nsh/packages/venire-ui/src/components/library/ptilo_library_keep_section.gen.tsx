// vendor/ptilo/flutter/lib/features/library/ptilo_library_keep_section.dart
import { Each, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export type PtiloKeepSortOrder = "newest" | "oldest";

export interface PtiloKeepArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistName?: string;
}

export interface PtiloLibraryKeepSectionProps {
  readonly title?: string;
  readonly items?: readonly PtiloKeepArtworkItem[];
  readonly sortOrder?: PtiloKeepSortOrder;
  readonly onChangeSortOrder?: (order: PtiloKeepSortOrder) => void;
  readonly onOpenFilter?: () => void;
  readonly onOpenItem?: (id: string) => void;
  readonly onRemoveItem?: (id: string) => void;
  readonly testID?: string;
}

export function Tree__PtiloLibraryKeepSection__buildKeepSlivers(
  props: PtiloLibraryKeepSectionProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localSort = signal<PtiloKeepSortOrder>(props.sortOrder ?? "newest");
  const sortOrder = () => props.sortOrder ?? localSort();
  const items = () => props.items ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo-library-keep-section"}
      style={{ rowGap: 10, paddingHorizontal: 14, paddingVertical: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        <VenireGlyph name="bookmark" size={16} color={() => c().primary} />
        <Text
          style={{
            fontSize: 14.5,
            fontWeight: "800",
            color: c().onSurface,
          }}
        >
          {props.title ?? "留存队列"}
        </Text>
        <Badge
          inline
          label={`${items().length}`}
          containerColor="primaryContainer"
          contentColor="onPrimaryContainer"
        />
        <View style={{ flex: 1 }} />
        {props.onOpenFilter ? (
          <Button
            testID="keep-section-filter-btn"
            variant="outlined"
            size="extraSmall"
            shape="round"
            label="筛选"
            onPress={props.onOpenFilter}
          />
        ) : null}
        <ButtonGroup variant="connected" size="extraSmall">
          <ButtonGroupItem
            testID="keep-sort-newest"
            label="最新留存"
            selected={sortOrder() === "newest"}
            onPress={() => {
              localSort.set("newest");
              props.onChangeSortOrder?.("newest");
            }}
          />
          <ButtonGroupItem
            testID="keep-sort-oldest"
            label="最早留存"
            selected={sortOrder() === "oldest"}
            onPress={() => {
              localSort.set("oldest");
              props.onChangeSortOrder?.("oldest");
            }}
          />
        </ButtonGroup>
      </View>

      {items().length === 0 ? (
        <Text
          style={{
            paddingVertical: 16,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          暂无留存作品
        </Text>
      ) : (
        <View style={{ rowGap: 8 }}>
          <Each of={items()} key={(item) => `keep-${item.id}`}>
            {(item) => (
              <Card variant="filled" radius={16} containerColor="surfaceContainer">
                <View
                  role="button"
                  testID={`keep-item-${item().id}`}
                  onPress={() => props.onOpenItem?.(item().id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    columnGap: 8,
                  }}
                >
                  <View style={{ flex: 1, rowGap: 2 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: c().onSurface,
                      }}
                    >
                      {item().title}
                    </Text>
                    {item().artistName ? (
                      <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                        {item().artistName}
                      </Text>
                    ) : null}
                  </View>
                  {props.onRemoveItem ? (
                    <Button
                      testID={`keep-remove-${item().id}`}
                      variant="text"
                      size="extraSmall"
                      label="移出"
                      onPress={() => props.onRemoveItem?.(item().id)}
                    />
                  ) : null}
                </View>
              </Card>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}

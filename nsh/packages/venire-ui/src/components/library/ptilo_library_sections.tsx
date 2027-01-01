// vendor/ptilo/flutter/lib/features/library/ptilo_library_sections.dart
import { signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export interface PtiloLibraryHistoryItem {
  readonly id: string;
  readonly title: string;
  readonly visitedAt?: string;
}

export interface PtiloConfirmClearHistoryProps {
  readonly visible?: boolean;
  readonly message?: string;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

export function Tree__PtiloLibrarySections__confirmClearHistory(
  props: PtiloConfirmClearHistoryProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  if (props.visible === false) {
    return null;
  }

  return (
    <Card variant="elevated" radius={24} containerColor={c().surfaceContainerHigh}>
      <View
        testID="ptilo-confirm-clear-history"
        style={{ padding: 18, rowGap: 14, maxWidth: 380 }}
      >
        <Text
          style={{
            fontSize: 13.5,
            lineHeight: 20,
            color: c().onSurface,
          }}
        >
          {props.message ?? "确定清空全部本地浏览历史吗？此操作无法撤销。"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "flex-end",
            columnGap: 8,
          }}
        >
          <Button
            testID="clear-history-cancel"
            variant="text"
            size="small"
            label="取消"
            onPress={props.onCancel}
          />
          <Button
            testID="clear-history-confirm"
            variant="filled"
            size="small"
            label="清空"
            onPress={props.onConfirm}
          />
        </View>
      </View>
    </Card>
  );
}

export type PtiloHistoryViewMode = "gallery" | "list";

export interface PtiloLibraryTrailingSliversProps {
  readonly items?: readonly PtiloLibraryHistoryItem[];
  readonly searchQuery?: string;
  readonly viewMode?: PtiloHistoryViewMode;
  readonly onViewModeChange?: (mode: PtiloHistoryViewMode) => void;
  readonly onSearchChange?: (query: string) => void;
  readonly onClearSearch?: () => void;
  readonly onClearHistory?: () => void;
  readonly onOpenItem?: (id: string) => void;
}

export function Tree__PtiloLibrarySections__buildTrailingSlivers(
  props: PtiloLibraryTrailingSliversProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localQuery = signal(props.searchQuery ?? "");
  const query = () => props.searchQuery ?? localQuery();
  const localViewMode = signal<PtiloHistoryViewMode>(props.viewMode ?? "list");
  const viewMode = () => props.viewMode ?? localViewMode();
  const selectViewMode = (mode: PtiloHistoryViewMode) => {
    localViewMode.set(mode);
    props.onViewModeChange?.(mode);
  };
  const items = () => {
    const q = query().trim().toLowerCase();
    const all = props.items ?? [];
    if (!q) return all;
    return all.filter((it) => it.title.toLowerCase().includes(q));
  };

  return (
    <View
      testID="ptilo-library-trailing-sections"
      style={{ rowGap: 10, paddingHorizontal: 14, paddingVertical: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <SearchBar
            testID="library-history-search"
            size="compact"
            value={query()}
            placeholder="筛选浏览历史…"
            clearable
            onChange={(e) => {
              localQuery.set(e.value);
              props.onSearchChange?.(e.value);
            }}
            onClear={() => {
              localQuery.set("");
              props.onClearSearch?.();
            }}
          />
        </View>
        <ButtonGroup
          testID="library-history-view-mode"
          variant="connected"
          spacing={2}
        >
          <ButtonGroupItem
            testID="library-history-view-gallery"
            selected={viewMode() === "gallery"}
            accessibilityLabel="画廊视图"
            label="画廊"
            onPress={() => selectViewMode("gallery")}
          />
          <ButtonGroupItem
            testID="library-history-view-list"
            selected={viewMode() === "list"}
            accessibilityLabel="列表视图"
            label="列表"
            onPress={() => selectViewMode("list")}
          />
        </ButtonGroup>
        {props.onClearHistory ? (
          <Button
            testID="library-clear-history-btn"
            variant="outlined"
            size="extraSmall"
            shape="round"
            label="清空历史"
            onPress={props.onClearHistory}
          />
        ) : null}
      </View>

      {items().length === 0 ? (
        <Text
          style={{
            paddingVertical: 14,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          暂无匹配的浏览记录
        </Text>
      ) : (
        <View
          style={
            viewMode() === "gallery"
              ? { flexDirection: "row", flexWrap: "wrap", gap: 8 }
              : { rowGap: 6 }
          }
        >
          {items().map((it) => (
            <Card variant="filled" radius={14} containerColor={c().surfaceContainer}>
              <View
                role="button"
                testID={`history-item-${it.id}`}
                onPress={() => props.onOpenItem?.(it.id)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                }}
              >
                <VenireGlyph
                  name="clock"
                  size={14}
                  color={() => c().onSurfaceVariant}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 12.5,
                    color: c().onSurface,
                  }}
                >
                  {it.title}
                </Text>
                {it.visitedAt ? (
                  <Badge
                    inline
                    label={it.visitedAt!}
                    containerColor={c().surfaceContainerHigh}
                    contentColor={c().onSurfaceVariant}
                  />
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

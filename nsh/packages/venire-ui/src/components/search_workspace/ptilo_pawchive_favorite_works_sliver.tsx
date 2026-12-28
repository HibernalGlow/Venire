/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_pawchive_favorite_works_sliver.dart`.
 *
 * Pawchive favorite works section with import actions, status feedback, and results list.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPawchiveFavoriteWorkItem {
  readonly id: string;
  readonly title: string;
  readonly creatorName?: string | null;
  readonly sourceLabel?: string | null;
}

export interface PtiloPawchiveImportActionsProps {
  readonly importing?: boolean;
  readonly canImport?: boolean;
  readonly onImportAll?: () => void;
  readonly onRefresh?: () => void;
  readonly onOpenSettings?: () => void;
  readonly testID?: string;
}

export interface PtiloPawchiveFavoriteWorksResultsProps {
  readonly items: readonly PtiloPawchiveFavoriteWorkItem[];
  readonly loading?: boolean;
  readonly errorMessage?: string | null;
  readonly onOpenWork: (item: PtiloPawchiveFavoriteWorkItem) => void;
  readonly testID?: string;
}

export interface PtiloPawchiveFavoriteWorksSliverProps
  extends PtiloPawchiveImportActionsProps,
    PtiloPawchiveFavoriteWorksResultsProps {
  readonly title?: string;
}

/** Import and refresh action bar matching `_PtiloPawchiveFavoriteWorksSliverState._importActions`. */
export function Tree__PtiloPawchiveFavoriteWorksSliverState__importActions(
  props: PtiloPawchiveImportActionsProps,
): JSX.Element {
  return (
    <View
      testID={props.testID ?? "ptilo_pawchive_import_actions"}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}
    >
      {props.onImportAll ? (
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          disabled={Boolean(props.importing) || props.canImport === false}
          accessibilityLabel="导入全部收藏作品"
          onPress={() => props.onImportAll?.()}
        >
          {props.importing ? "导入中…" : "导入全部"}
        </Button>
      ) : null}
      {props.onRefresh ? (
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          disabled={Boolean(props.importing)}
          accessibilityLabel="刷新收藏作品"
          onPress={() => props.onRefresh?.()}
        >
          刷新
        </Button>
      ) : null}
      {props.onOpenSettings ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="打开站点设置"
          onPress={() => props.onOpenSettings?.()}
        >
          设置
        </Button>
      ) : null}
    </View>
  );
}

/** Results list matching `_PtiloPawchiveFavoriteWorksSliverState._buildResults`. */
export function Tree__PtiloPawchiveFavoriteWorksSliverState__buildResults(
  props: PtiloPawchiveFavoriteWorksResultsProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  if (props.errorMessage) {
    return (
      <Text
        testID={props.testID ?? "ptilo_pawchive_favorite_works_error"}
        style={{ fontSize: 13, color: theme().colors.error }}
      >
        {props.errorMessage}
      </Text>
    );
  }

  if (props.loading && props.items.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        正在加载收藏作品…
      </Text>
    );
  }

  if (props.items.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
        暂无收藏作品
      </Text>
    );
  }

  return (
    <View
      testID={props.testID ?? "ptilo_pawchive_favorite_works_results"}
      style={{ rowGap: 6 }}
    >
      <Each
        items={props.items}
        key={(item, idx) => `pawchive_work_${item.id}_${idx}`}
      >
        {(item) => (
          <View
            role="button"
            accessibilityLabel={item.title}
            onPress={() => props.onOpenWork(item)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: theme().colors.surfaceContainer,
              columnGap: 10,
            }}
          >
            <View style={{ flexShrink: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
                {item.title}
              </Text>
              <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                {[item.creatorName, item.sourceLabel].filter(Boolean).join(" · ") || item.id}
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: theme().colors.onSurfaceVariant }}>›</Text>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Complete Pawchive favorite works section with header actions and result rows. */
export function Tree__PtiloPawchiveFavoriteWorksSliverState_build(
  props: PtiloPawchiveFavoriteWorksSliverProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_pawchive_favorite_works_sliver"}
      style={{
        rowGap: 10,
        padding: 12,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "Pawchive 收藏作品"}
        </Text>
        <Tree__PtiloPawchiveFavoriteWorksSliverState__importActions
          importing={props.importing}
          canImport={props.canImport}
          onImportAll={props.onImportAll}
          onRefresh={props.onRefresh}
          onOpenSettings={props.onOpenSettings}
        />
      </View>

      <Divider />

      <Tree__PtiloPawchiveFavoriteWorksSliverState__buildResults
        items={props.items}
        loading={props.loading}
        errorMessage={props.errorMessage}
        onOpenWork={props.onOpenWork}
      />
    </View>
  );
}

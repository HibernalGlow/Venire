// Hand-rewritten NSH TSX components from vendor/ptilo/flutter/lib/features/search/ptilo_search_artist_and_result_slivers.dart (R45).
// Eliminates all 9 `⟦nX⟧` placeholders, `props.scope`, and `key="index"` stubs.

import { Image, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Icon,
  LoadingIndicator,
} from "nsh-m3";
import { REFRESH, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  PtiloSearchArtistScopeBar,
  type ArtistFilters,
} from "./PtiloSearchArtistScopeBar";
import type { VenireDetailScheme } from "../detail/detail_tokens";

export { PtiloSearchArtistScopeBar };

export interface PtiloSearchUserResultItem {
  readonly id: string;
  readonly name: string;
  readonly handle?: string;
  readonly avatarUri?: string;
  readonly followed?: boolean;
  readonly previewUris?: readonly string[];
}

export interface PtiloSearchUserResultsSliverProps {
  readonly items?: readonly PtiloSearchUserResultItem[];
  readonly onOpenUser?: (user: PtiloSearchUserResultItem) => void;
  readonly onToggleFollow?: (user: PtiloSearchUserResultItem) => void;
  readonly testID?: string;
}

export function PtiloSearchUserResultsSliver(props: PtiloSearchUserResultsSliverProps) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.items ?? [];

  if (list().length === 0) {
    return (
      <View style={{ padding: 24, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无匹配的画师结果
        </Text>
      </View>
    );
  }

  return (
    <View testID={props.testID ?? "ptilo-search-user-results"} style={{ gap: 10 }}>
      {list().map((user) => (
        <Card
          variant="outlined"
          style={{ padding: 12, gap: 10 }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <View
              role="button"
              accessibilityLabel={user.name}
              onPress={() => props.onOpenUser?.(user)}
              style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0, flexShrink: 1 }}
            >
              {user.avatarUri ? (
                <Image
                  src={user.avatarUri}
                  style={{ width: 40, height: 40, borderRadius: 999, flexShrink: 0 }}
                />
              ) : (
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 999,
                    backgroundColor: theme().colors.secondaryContainer,
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSecondaryContainer }}>
                    {user.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{ minWidth: 0, flexShrink: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface, textOverflow: "ellipsis" }}>
                  {user.name}
                </Text>
                {user.handle ? (
                  <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, textOverflow: "ellipsis" }}>
                    {user.handle}
                  </Text>
                ) : null}
              </View>
            </View>
            <Button
              variant={user.followed ? "tonal" : "filled"}
              size="small"
              label={user.followed ? "已关注" : "关注"}
              onPress={() => props.onToggleFollow?.(user)}
            />
          </View>
          {user.previewUris?.length ? (
            <View style={{ flexDirection: "row", gap: 6 }}>
              {user.previewUris.slice(0, 3).map((uri) => (
                <Image
                  src={uri}
                  style={{ flex: 1, height: 72, borderRadius: 10 }}
                />
              ))}
            </View>
          ) : null}
        </Card>
      ))}
    </View>
  );
}

export interface PtiloSearchNovelResultItem {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly coverUri?: string;
  readonly tags?: readonly string[];
}

export interface PtiloSearchNovelResultsSliverProps {
  readonly items?: readonly PtiloSearchNovelResultItem[];
  readonly onOpenNovel?: (novel: PtiloSearchNovelResultItem) => void;
  readonly onTagPress?: (tag: string) => void;
  readonly testID?: string;
}

export function PtiloSearchNovelResultsSliver(props: PtiloSearchNovelResultsSliverProps) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.items ?? [];

  if (list().length === 0) {
    return (
      <View style={{ padding: 24, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无匹配的小说结果
        </Text>
      </View>
    );
  }

  return (
    <View testID={props.testID ?? "ptilo-search-novel-results"} style={{ gap: 10 }}>
      {list().map((novel) => (
        <Card
          variant="outlined"
          style={{ padding: 12 }}
        >
          <View
            role="button"
            accessibilityLabel={`${novel.title} - ${novel.author}`}
            onPress={() => props.onOpenNovel?.(novel)}
            style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}
          >
            {novel.coverUri ? (
              <Image
                src={novel.coverUri}
                style={{ width: 68, height: 92, borderRadius: 10, flexShrink: 0 }}
              />
            ) : (
              <View
                style={{
                  width: 68,
                  height: 92,
                  borderRadius: 10,
                  backgroundColor: theme().colors.surfaceContainerHigh,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>封面</Text>
              </View>
            )}
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme().colors.onSurface, textOverflow: "ellipsis" }}>
                {novel.title}
              </Text>
              <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant, textOverflow: "ellipsis" }}>
                {novel.author}
              </Text>
              {novel.tags?.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
                  {novel.tags.slice(0, 4).map((tag) => (
                    <Chip
                      variant="assist"
                      label={tag}
                      onPress={() => props.onTagPress?.(tag)}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
}

export interface PtiloSearchEmptyStateCardProps {
  readonly title?: string;
  readonly description?: string;
  readonly primaryActionLabel?: string;
  readonly onPrimaryAction?: () => void;
  readonly secondaryActionLabel?: string;
  readonly onSecondaryAction?: () => void;
  readonly onResetFilters?: () => void;
  readonly testID?: string;
}

export function PtiloSearchEmptyStateCard(props: PtiloSearchEmptyStateCardProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      testID={props.testID ?? "ptilo-search-empty-state"}
      variant="outlined"
      style={{
        paddingHorizontal: 20,
        paddingVertical: 28,
        alignItems: "center",
        gap: 10,
      }}
    >
      <Icon source={SEARCH} size={28} color={theme().colors.onSurfaceVariant} />
      <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
        {props.title ?? "没有找到匹配结果"}
      </Text>
      <Text style={{ fontSize: 12, lineHeight: 18, color: theme().colors.onSurfaceVariant }}>
        {props.description ?? "尝试更换关键词、放宽筛选条件或切换到本地搜索"}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
        {props.onPrimaryAction ? (
          <Button
            variant="filled"
            size="small"
            label={props.primaryActionLabel ?? "重新搜索"}
            onPress={props.onPrimaryAction}
          />
        ) : null}
        {props.onSecondaryAction ? (
          <Button
            variant="tonal"
            size="small"
            label={props.secondaryActionLabel ?? "切换范围"}
            onPress={props.onSecondaryAction}
          />
        ) : null}
        {props.onResetFilters ? (
          <Button
            variant="tonal"
            size="small"
            label="重置筛选"
            onPress={props.onResetFilters}
          />
        ) : null}
      </View>
    </Card>
  );
}

export interface PtiloSearchTopTabsRowProps {
  readonly scope?: "online" | "local";
  readonly onScopeChange?: (scope: "online" | "local") => void;
  readonly loading?: boolean;
  readonly onRefresh?: () => void;
  readonly testID?: string;
}

export function PtiloSearchTopTabsRow(props: PtiloSearchTopTabsRowProps) {
  const theme = useVenireExpressiveTheme();
  const activeScope = () => props.scope ?? "online";
  return (
    <View
      testID={props.testID ?? "ptilo-search-top-tabs-row"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <ButtonGroup variant="connected" size="small">
        <ButtonGroupItem
          label="搜索"
          selected={activeScope() === "online"}
          onPress={() => props.onScopeChange?.("online")}
        />
        <ButtonGroupItem
          label="本地"
          selected={activeScope() === "local"}
          onPress={() => props.onScopeChange?.("local")}
        />
      </ButtonGroup>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {props.loading ? <LoadingIndicator size={18} /> : null}
        {props.onRefresh ? (
          <Chip
            variant="assist"
            label="刷新"
            onPress={props.onRefresh}
            leading={<Icon source={REFRESH} size={14} color={theme().colors.onSurfaceVariant} />}
          />
        ) : null}
      </View>
    </View>
  );
}

export function Tree_PtiloSearchArtistScopeBar_build(props: {
  readonly controller: ArtistFilters;
  readonly scheme: () => VenireDetailScheme;
}) {
  return <PtiloSearchArtistScopeBar {...props} />;
}

export function Tree_PtiloSearchUserResultsSliver_build(
  props: PtiloSearchUserResultsSliverProps = {},
) {
  return <PtiloSearchUserResultsSliver {...props} />;
}

export function Tree_PtiloSearchNovelResultsSliver_build(
  props: PtiloSearchNovelResultsSliverProps = {},
) {
  return <PtiloSearchNovelResultsSliver {...props} />;
}

export function Tree_PtiloSearchEmptyStateCard_build(
  props: PtiloSearchEmptyStateCardProps = {},
) {
  return <PtiloSearchEmptyStateCard {...props} />;
}

export function Tree_PtiloSearchTopTabsRow_build(
  props: PtiloSearchTopTabsRowProps = {},
) {
  return <PtiloSearchTopTabsRow {...props} />;
}

// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_content_widgets.dart
import { Each, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloMeWidgetCardShell_build,
  Tree_PtiloStatsMetricTile_build,
} from "./ptilo_me_widgets";

export interface MeLibraryPreviewItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
}

export interface MeLibraryWidgetProps {
  readonly downloadsCount?: () => number;
  readonly bookmarksCount?: () => number;
  readonly historyCount?: () => number;
  readonly previewItems?: () => readonly MeLibraryPreviewItem[];
  readonly onOpenTab?: (tab: "bookmarks" | "history" | "downloads") => void;
  readonly onSelectItem?: (id: string) => void;
}

export function Tree__MeLibraryWidgetState__buildPreviewStrip(props: {
  readonly items: () => readonly MeLibraryPreviewItem[];
  readonly onSelectItem?: (id: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  if (props.items().length === 0) {
    return (
      <View
        accessibilityLabel="暂无可预览条目"
        class="rounded-[12px] p-[12px] items-center"
        style={{ backgroundColor: colors().surfaceContainerHigh }}
      >
        <Text class="text-[12px]" style={{ color: colors().onSurfaceVariant }}>
          暂无可预览条目
        </Text>
      </View>
    );
  }

  return (
    <View class="flex-row gap-[8px] min-w-0">
      <Each of={() => props.items().slice(0, 4)} key={(item) => item.id}>
        {(item) => (
          <View
            role="button"
            accessibilityLabel={item().title}
            accessibilityState={{ disabled: !props.onSelectItem }}
            onPress={() => props.onSelectItem?.(item().id)}
            class="flex-1 rounded-[12px] p-[10px] min-w-0"
            style={{ backgroundColor: colors().surfaceContainerHigh, flexShrink: 1 }}
          >
            <Text class="text-[12px] font-semibold truncate" style={{ color: colors().onSurface }}>
              {item().title}
            </Text>
            {item().subtitle ? (
              <Text class="text-[11px] truncate" style={{ color: colors().onSurfaceVariant }}>
                {item().subtitle}
              </Text>
            ) : null}
          </View>
        )}
      </Each>
    </View>
  );
}

export function Tree__MeLibraryWidgetState_build(props: MeLibraryWidgetProps) {
  const tab = signal<"bookmarks" | "history" | "downloads">("bookmarks");
  const downloadsCount = () => (props.downloadsCount ? props.downloadsCount() : 0);
  const bookmarksCount = () => (props.bookmarksCount ? props.bookmarksCount() : 0);
  const historyCount = () => (props.historyCount ? props.historyCount() : 0);

  return (
    <Tree_PtiloMeWidgetCardShell_build
      title={() => `收藏 · ${downloadsCount()} 下载`}
      trailing={
        <Button
          variant="text"
          size="sm"
          label="全部"
          accessibilityLabel="查看全部"
          onPress={() => props.onOpenTab?.(tab())}
        />
      }
    >
      <View class="flex-col gap-[10px] min-w-0">
        <View class="flex-row items-center flex-wrap gap-[8px]" style={{ flexWrap: "wrap" }}>
          <Chip
            label={`收藏 (${bookmarksCount()})`}
            accessibilityLabel={`收藏 ${bookmarksCount()} 项`}
            selected={tab() === "bookmarks"}
            onPress={() => tab.set("bookmarks")}
          />
          <Chip
            label={`历史 (${historyCount()})`}
            accessibilityLabel={`历史 ${historyCount()} 项`}
            selected={tab() === "history"}
            onPress={() => tab.set("history")}
          />
          <Chip
            label={`下载 (${downloadsCount()})`}
            accessibilityLabel={`下载 ${downloadsCount()} 项`}
            selected={tab() === "downloads"}
            onPress={() => tab.set("downloads")}
          />
        </View>
        <Tree__MeLibraryWidgetState__buildPreviewStrip
          items={() => (props.previewItems ? props.previewItems() : [])}
          onSelectItem={props.onSelectItem}
        />
      </View>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeQuickReviewWidget_build(props: {
  readonly pendingCount?: () => number;
  readonly onStartReview?: () => void;
}) {
  const count = () => (props.pendingCount ? props.pendingCount() : 0);
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <Tree_PtiloMeWidgetCardShell_build
      title={() => "快速回顾"}
      trailing={
        <Button
          variant="tonal"
          size="sm"
          label="松手进入"
          accessibilityLabel={count() > 0 ? "开始快速回顾" : "暂无待回顾内容"}
          onPress={props.onStartReview}
        />
      }
    >
      <Text class="text-[12px]" style={{ color: colors().onSurfaceVariant }}>
        {count() > 0 ? `待整理 ${count()} 项内容` : "暂无待回顾内容"}
      </Text>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeStatisticsWidget_build(props: {
  readonly totalBookmarks?: () => number;
  readonly totalDownloads?: () => number;
  readonly weeklyViews?: () => number;
}) {
  return (
    <Tree_PtiloMeWidgetCardShell_build title={() => "统计概览"}>
      <View accessibilityLabel="统计概览" class="flex-row gap-[8px] min-w-0">
        <Tree_PtiloStatsMetricTile_build
          label={() => "收藏"}
          value={() => `${props.totalBookmarks ? props.totalBookmarks() : 0}`}
        />
        <Tree_PtiloStatsMetricTile_build
          label={() => "下载"}
          value={() => `${props.totalDownloads ? props.totalDownloads() : 0}`}
        />
        <Tree_PtiloStatsMetricTile_build
          label={() => "本周浏览"}
          value={() => `${props.weeklyViews ? props.weeklyViews() : 0}`}
        />
      </View>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

export function Tree_MeFollowingArtistsWidget_build(props: {
  readonly siteName?: () => string;
  readonly count?: () => number;
  readonly onOpenAll?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const site = () => (props.siteName && props.siteName() ? props.siteName() : "当前站点");

  return (
    <Tree_PtiloMeWidgetCardShell_build
      title={() => `${site()} 关注`}
      trailing={
        <Button
          variant="text"
          size="sm"
          label="查看全部"
          accessibilityLabel={`查看 ${site()} 全部关注画师`}
          onPress={props.onOpenAll}
        />
      }
    >
      <Text class="text-[12px]" style={{ color: colors().onSurfaceVariant }}>
        {`已同步 ${props.count ? props.count() : 0} 位关注画师`}
      </Text>
    </Tree_PtiloMeWidgetCardShell_build>
  );
}

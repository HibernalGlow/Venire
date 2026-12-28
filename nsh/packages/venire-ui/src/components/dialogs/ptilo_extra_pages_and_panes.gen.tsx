// vendor/ptilo/flutter/lib/features/dialogs/ptilo_extra_pages_and_panes.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloR18ViewProps {
  ageVerified?: boolean;
  onConfirmAge?: () => void;
  onDecline?: () => void;
  children?: unknown;
}

export interface NovelRecCardItem {
  readonly id: string;
  readonly title: string;
  readonly author?: string;
  readonly tagLabel?: string;
  readonly summary?: string;
}

export interface PtiloNovelRecommendationViewProps {
  title?: string;
  items?: readonly NovelRecCardItem[];
  onSelectNovel?: (id: string) => void;
  onRefresh?: () => void;
}

export interface PtiloStatsSummaryWidgetsProps {
  bookmarkCount?: number;
  downloadCount?: number;
  readingMinutes?: number;
  streakDays?: number;
}

export function Tree__PtiloR18ViewState_build(props: PtiloR18ViewProps = {}) {
  const theme = useVenireExpressiveTheme();
  const confirmed = signal(Boolean(props.ageVerified));

  if (confirmed()) {
    return (
      <View testID="ptilo-r18-view-unlocked" class="w-full h-full">
        {props.children as any}
      </View>
    );
  }

  return (
    <View testID="ptilo-r18-gate" class="w-full h-full items-center justify-center p-[24px]" style={{ backgroundColor: theme().colors.surface }}>
      <Card variant="outlined" radius={20} containerColor="surfaceContainerLow" style={{ width: "100%", maxWidth: 420 }}>
        <View class="p-[20px] gap-[10px] items-center">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            年龄分级内容提示
          </Text>
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            此专区可能包含成人向内容，请确认是否继续浏览。
          </Text>
          <View class="flex-row items-center gap-[8px] pt-[6px]">
            {props.onDecline ? <Button variant="text" size="small" label="返回" onPress={props.onDecline} /> : null}
            <Button
              testID="r18-confirm-btn"
              variant="filled"
              size="small"
              label="确认继续"
              onPress={() => {
                confirmed.set(true);
                props.onConfirmAge?.();
              }}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree__PtiloNovelRecommendationCardStreamState_build(
  props: PtiloNovelRecommendationViewProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  if (items().length === 0) {
    return (
      <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
        <View class="p-[20px] items-center gap-[8px]">
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            暂无推荐小说
          </Text>
          {props.onRefresh ? <Button variant="tonal" size="small" label="换一批" onPress={props.onRefresh} /> : null}
        </View>
      </Card>
    );
  }

  return (
    <View class="flex-col gap-[8px]">
      <Each items={items()} key={(item, idx) => `${item.id}_${idx}`}>
        {(item) => (
          <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
            <View
              class="p-[14px] gap-[6px]"
              role="button"
              onPress={() => props.onSelectNovel?.(item().id)}
            >
              <View class="flex-row items-center justify-between gap-[8px]">
                <Text class="text-[14px] font-bold truncate" style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}>
                  {item().title}
                </Text>
                {item().tagLabel ? <Chip variant="assist" label={item().tagLabel!} /> : null}
              </View>
              {item().author ? (
                <Text class="text-[11px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                  {item().author}
                </Text>
              ) : null}
              {item().summary ? (
                <Text class="text-[12px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                  {item().summary}
                </Text>
              ) : null}
            </View>
          </Card>
        )}
      </Each>
    </View>
  );
}

export function Tree_PtiloNovelRecommendationView_build(
  props: PtiloNovelRecommendationViewProps = {},
) {
  const theme = useVenireExpressiveTheme();
  return (
    <View testID="ptilo-novel-recommendation-view" class="w-full h-full flex-col gap-[10px] p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between">
        <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
          {props.title ?? "推荐小说"}
        </Text>
        {props.onRefresh ? <Button variant="text" size="small" label="刷新" onPress={props.onRefresh} /> : null}
      </View>
      <Scroll style={{ flex: 1 }}>
        <Tree__PtiloNovelRecommendationCardStreamState_build {...props} />
      </Scroll>
    </View>
  );
}

export function Tree_PtiloStatsSummaryWidgets_build(
  props: PtiloStatsSummaryWidgetsProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const metrics = [
    { id: "bm", label: "累计收藏", value: String(props.bookmarkCount ?? 0) },
    { id: "dl", label: "已完成下载", value: String(props.downloadCount ?? 0) },
    { id: "rt", label: "阅读时长", value: `${props.readingMinutes ?? 0} 分钟` },
    { id: "st", label: "连续打卡", value: `${props.streakDays ?? 0} 天` },
  ];

  return (
    <View testID="ptilo-stats-summary-widgets" class="w-full flex-row flex-wrap gap-[8px]">
      <Each items={metrics} key={(m) => m.id}>
        {(m) => (
          <Card variant="outlined" radius={14} containerColor="surfaceContainerLow" style={{ flex: 1, minWidth: 130 }}>
            <View class="p-[12px] gap-[4px]">
              <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {m().label}
              </Text>
              <Text class="text-[18px] font-bold" style={{ color: theme().colors.onSurface }}>
                {m().value}
              </Text>
            </View>
          </Card>
        )}
      </Each>
    </View>
  );
}

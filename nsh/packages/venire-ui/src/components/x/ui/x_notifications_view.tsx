// vendor/ptilo/flutter/lib/features/x/ui/x_notifications_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Pressable, ScrollView, Text, View } from "nsh";
import { Button, Card, Chip, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XNotificationItem {
  id: string;
  message: string;
  actorName?: string;
  createdAt?: string;
  isMention?: boolean;
}

export interface XNotificationsViewProps {
  items?: readonly XNotificationItem[];
  activeTab?: "all" | "mentions";
  errorCode?: string;
  onTabChange?: (tab: "all" | "mentions") => void;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onItemPress?: (id: string) => void;
}

export function Tree_XNotificationsView_build(props: XNotificationsViewProps) {
  const theme = useVenireExpressiveTheme();
  const activeTab = props.activeTab ?? "all";
  const items = props.items ?? [];

  return (
    <View class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between px-[16px] py-[10px] gap-[8px]">
        <View class="flex-row gap-[8px]">
          <Chip
            label="全部通知"
            selected={activeTab === "all"}
            onPress={() => props.onTabChange?.("all")}
          />
          <Chip
            label="提及"
            selected={activeTab === "mentions"}
            onPress={() => props.onTabChange?.("mentions")}
          />
        </View>
        <Button variant="text" label="刷新通知" onPress={() => props.onRefresh?.()} />
      </View>
      <Divider />
      <If when={() => Boolean(props.errorCode)}>
        <Text class="text-[12px] px-[16px] py-[8px]" style={{ color: theme().colors.error }}>
          {`通知加载失败：${props.errorCode}`}
        </Text>
      </If>
      <If when={() => items.length === 0}>
        <View class="flex-1 items-center justify-center p-[24px]">
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            暂无通知
          </Text>
        </View>
      </If>
      <ScrollView class="flex-1">
        <View class="p-[12px] gap-[8px]">
          <Each items={() => items} key={(item) => item.id}>
            {(item) => (
              <Pressable
                accessibilityLabel={item().message}
                onPress={() => props.onItemPress?.(item().id)}
              >
                <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
                  <View class="p-[12px] gap-[4px]">
                    <If when={() => Boolean(item().actorName)}>
                      <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
                        {item().actorName}
                      </Text>
                    </If>
                    <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
                      {item().message}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            )}
          </Each>
          <If when={() => Boolean(props.onLoadMore)}>
            <Button variant="text" label="加载更多" onPress={() => props.onLoadMore?.()} />
          </If>
        </View>
      </ScrollView>
    </View>
  );
}

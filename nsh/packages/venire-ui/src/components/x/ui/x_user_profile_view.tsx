// vendor/ptilo/flutter/lib/features/x/ui/x_user_profile_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, ScrollView, Text, View } from "nsh";
import { Avatar, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XUserProfileViewProps {
  name?: string;
  handle?: string;
  bio?: string;
  avatarUrl?: string;
  followingCount?: number;
  followersCount?: number;
  statusesCount?: number;
  isFollowing?: boolean;
  isMuted?: boolean;
  isBlocked?: boolean;
  errorMessage?: string;
  posts?: readonly { id: string; text: string }[];
  onRefresh?: () => void;
  onToggleFollow?: () => void;
  onSendDm?: () => void;
  onToggleMute?: () => void;
  onToggleBlock?: () => void;
}

export function Tree__XUserProfileViewState__buildErrorBanner(props: {
  message: string;
  onRetry?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="filled" radius={12} containerColor="errorContainer">
      <View class="flex-row items-center justify-between p-[12px] gap-[8px]">
        <Text class="text-[12px] flex-1" style={{ color: theme().colors.onErrorContainer }}>
          {props.message}
        </Text>
        <If when={() => Boolean(props.onRetry)}>
          <Button variant="text" label="刷新" onPress={() => props.onRetry?.()} />
        </If>
      </View>
    </Card>
  );
}

export function Tree__XUserProfileViewState_build(props: XUserProfileViewProps) {
  const theme = useVenireExpressiveTheme();
  const posts = props.posts ?? [];

  return (
    <ScrollView class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      <View class="p-[16px] gap-[12px]">
        <View class="flex-row items-center justify-between">
          <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
            用户主页
          </Text>
          <Button variant="text" label="刷新资料与动态" onPress={() => props.onRefresh?.()} />
        </View>

        <If when={() => Boolean(props.errorMessage)}>
          <Tree__XUserProfileViewState__buildErrorBanner
            message={props.errorMessage ?? ""}
            onRetry={props.onRefresh}
          />
        </If>

        <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
          <View class="p-[16px] gap-[10px]">
            <View class="flex-row items-center gap-[12px]">
              <Avatar name={props.name ?? "用户"} src={props.avatarUrl} size={48} />
              <View class="flex-1 gap-[2px]">
                <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  {props.name ?? "用户"}
                </Text>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {`@${props.handle ?? "user"}`}
                </Text>
              </View>
            </View>
            <If when={() => Boolean(props.bio)}>
              <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                {props.bio}
              </Text>
            </If>
            <View class="flex-row flex-wrap gap-[12px]">
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`正在关注 ${props.followingCount ?? 0}`}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`关注者 ${props.followersCount ?? 0}`}
              </Text>
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`帖子 ${props.statusesCount ?? 0}`}
              </Text>
            </View>
            <View class="flex-row flex-wrap gap-[8px] pt-[4px]">
              <Button
                variant={props.isFollowing ? "tonal" : "filled"}
                label={props.isFollowing ? "已关注" : "关注"}
                onPress={() => props.onToggleFollow?.()}
              />
              <Button variant="outlined" label="发送私信" onPress={() => props.onSendDm?.()} />
              <Button
                variant="text"
                label={props.isMuted ? "取消屏蔽" : "屏蔽该用户"}
                onPress={() => props.onToggleMute?.()}
              />
              <Button
                variant="text"
                label={props.isBlocked ? "取消拉黑" : "拉黑该用户"}
                onPress={() => props.onToggleBlock?.()}
              />
            </View>
          </View>
        </Card>

        <Divider />

        <Each items={() => posts} key={(p) => p.id}>
          {(post) => (
            <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
              <View class="p-[12px]">
                <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                  {post().text}
                </Text>
              </View>
            </Card>
          )}
        </Each>
      </View>
    </ScrollView>
  );
}

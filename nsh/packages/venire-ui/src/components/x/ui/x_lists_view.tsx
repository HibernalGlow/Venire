// vendor/ptilo/flutter/lib/features/x/ui/x_lists_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Pressable, ScrollView, Text, View, signal } from "nsh";
import { Button, Card, Dialog, Divider, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XListSummary {
  id: string;
  name: string;
  description?: string;
  memberCount?: number;
}

export interface XListMember {
  id: string;
  name: string;
  handle: string;
}

export interface XListsViewProps {
  lists?: readonly XListSummary[];
  activeList?: XListSummary;
  posts?: readonly { id: string; text: string; authorName: string }[];
  members?: readonly XListMember[];
  errorCode?: string;
  onRefresh?: () => void;
  onSelectList?: (listId: string) => void;
  onBack?: () => void;
  onCreateList?: (name: string, description: string) => void;
  onEditList?: (listId: string, name: string, description: string) => void;
  onDeleteList?: (listId: string) => void;
  onOpenMembers?: (listId: string) => void;
  onRemoveMember?: (memberId: string) => void;
}

export function Tree_XListsView__buildListDirectory(props: XListsViewProps) {
  const theme = useVenireExpressiveTheme();
  const lists = props.lists ?? [];

  return (
    <ScrollView class="flex-1">
      <View class="p-[16px] gap-[10px]">
        <View class="flex-row items-center justify-between">
          <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
            我的列表
          </Text>
          <View class="flex-row gap-[8px]">
            <Button variant="text" label="刷新列表" onPress={() => props.onRefresh?.()} />
            <If when={() => Boolean(props.onCreateList)}>
              <Button variant="filled" label="新建列表" onPress={() => props.onCreateList?.("", "")} />
            </If>
          </View>
        </View>
        <If when={() => Boolean(props.errorCode)}>
          <Text class="text-[12px]" style={{ color: theme().colors.error }}>
            {`列表加载失败：${props.errorCode}`}
          </Text>
        </If>
        <If when={() => lists.length === 0}>
          <Text class="text-[13px] py-[16px]" style={{ color: theme().colors.onSurfaceVariant }}>
            暂无列表
          </Text>
        </If>
        <Each items={() => lists} key={(item) => item.id}>
          {(item) => (
            <Pressable
              accessibilityLabel={`打开列表：${item().name}`}
              onPress={() => props.onSelectList?.(item().id)}
            >
              <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
                <View class="p-[12px] gap-[4px]">
                  <View class="flex-row items-center justify-between gap-[8px]">
                    <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                      {item().name}
                    </Text>
                    <View class="flex-row gap-[6px]">
                      <If when={() => Boolean(props.onEditList)}>
                        <Button
                          variant="text"
                          label="编辑"
                          onPress={() => props.onEditList?.(item().id, item().name, item().description ?? "")}
                        />
                      </If>
                      <If when={() => Boolean(props.onDeleteList)}>
                        <Button
                          variant="text"
                          label="删除"
                          onPress={() => props.onDeleteList?.(item().id)}
                        />
                      </If>
                    </View>
                  </View>
                  <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                    {item().description
                      ? `${item().description} · ${item().memberCount ?? 0} 成员`
                      : `${item().memberCount ?? 0} 成员`}
                  </Text>
                </View>
              </Card>
            </Pressable>
          )}
        </Each>
      </View>
    </ScrollView>
  );
}

export function Tree_XListsView__buildActiveListDetail(props: XListsViewProps) {
  const theme = useVenireExpressiveTheme();
  const posts = props.posts ?? [];
  return (
    <ScrollView class="flex-1">
      <View class="p-[16px] gap-[10px]">
        <View class="flex-row items-center justify-between gap-[8px]">
          <Button variant="text" label="返回列表" onPress={() => props.onBack?.()} />
          <Text class="text-[15px] font-semibold flex-1" style={{ color: theme().colors.onSurface }}>
            {props.activeList?.name ?? "列表详情"}
          </Text>
          <Button
            variant="tonal"
            label="成员"
            onPress={() => props.activeList && props.onOpenMembers?.(props.activeList.id)}
          />
        </View>
        <Divider />
        <If when={() => posts.length === 0}>
          <Text class="text-[13px] py-[16px]" style={{ color: theme().colors.onSurfaceVariant }}>
            该列表暂无帖子
          </Text>
        </If>
        <Each items={() => posts} key={(post) => post.id}>
          {(post) => (
            <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
              <View class="p-[12px] gap-[4px]">
                <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  {post().authorName}
                </Text>
                <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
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

export function Tree_XListsView__showCreateOrEditDialog(props: {
  open: boolean;
  initialName?: string;
  initialDescription?: string;
  isEdit?: boolean;
  onCancel?: () => void;
  onSave?: (name: string, description: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const [name, setName] = signal(props.initialName ?? "");
  const [desc, setDesc] = signal(props.initialDescription ?? "");

  return (
    <Dialog open={props.open} onDismiss={() => props.onCancel?.()}>
      <View class="p-[20px] gap-[12px]">
        <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
          {props.isEdit ? "编辑列表" : "新建列表"}
        </Text>
        <TextField value={name()} placeholder="列表名称" onChange={(v) => setName(v)} />
        <TextField value={desc()} placeholder="列表简介（可选）" onChange={(v) => setDesc(v)} />
        <View class="flex-row justify-end gap-[8px]">
          <Button variant="text" label="取消" onPress={() => props.onCancel?.()} />
          <Button variant="filled" label="保存" onPress={() => props.onSave?.(name(), desc())} />
        </View>
      </View>
    </Dialog>
  );
}

export function Tree_XListsView__showMembersDialog(props: {
  open: boolean;
  members?: readonly XListMember[];
  onClose?: () => void;
  onRemoveMember?: (id: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const members = props.members ?? [];
  return (
    <Dialog open={props.open} onDismiss={() => props.onClose?.()}>
      <View class="p-[20px] gap-[10px]">
        <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
          列表成员
        </Text>
        <Each items={() => members} key={(m) => m.id}>
          {(m) => (
            <View class="flex-row items-center justify-between py-[6px]">
              <View>
                <Text class="text-[13px] font-medium" style={{ color: theme().colors.onSurface }}>
                  {m().name}
                </Text>
                <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {`@${m().handle}`}
                </Text>
              </View>
              <If when={() => Boolean(props.onRemoveMember)}>
                <Button variant="text" label="移除" onPress={() => props.onRemoveMember?.(m().id)} />
              </If>
            </View>
          )}
        </Each>
        <View class="flex-row justify-end">
          <Button variant="text" label="关闭" onPress={() => props.onClose?.()} />
        </View>
      </View>
    </Dialog>
  );
}

export function Tree_XListsView_build(props: XListsViewProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-1" style={{ backgroundColor: theme().colors.surface }}>
      {props.activeList ? (
        <Tree_XListsView__buildActiveListDetail {...props} />
      ) : (
        <Tree_XListsView__buildListDirectory {...props} />
      )}
    </View>
  );
}

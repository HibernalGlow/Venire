// vendor/ptilo/flutter/lib/features/dialogs/ptilo_feature_dialogs.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton, TextField } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface SimpleDialogItem {
  readonly id: string;
  readonly label: string;
  readonly subtitle?: string;
}

export interface SeriesDialogProps {
  visible?: boolean;
  title?: string;
  chapters?: readonly SimpleDialogItem[];
  onSelectChapter?: (id: string) => void;
  onClose?: () => void;
}

export interface MuteDialogProps {
  visible?: boolean;
  mutedTags?: readonly string[];
  onAddTag?: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
  onClose?: () => void;
}

export interface ReverseSearchDialogProps {
  visible?: boolean;
  imageUrl?: string;
  engines?: readonly { id: string; label: string }[];
  onSearch?: (engineId: string, url: string) => void;
  onClose?: () => void;
}

export interface TagWorkspaceDialogProps {
  visible?: boolean;
  tags?: readonly string[];
  onApplyTags?: (tags: string[]) => void;
  onClose?: () => void;
}

export interface SubscriptionCenterDialogProps {
  visible?: boolean;
  subscriptions?: readonly SimpleDialogItem[];
  onOpenSubscription?: (id: string) => void;
  onClose?: () => void;
}

export function Tree_showPtiloSeriesDialog(props: SeriesDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const chapters = () => props.chapters ?? [];
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-series-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 440 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[16px] font-bold truncate" style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}>
              {props.title ?? "系列目录"}
            </Text>
            {props.onClose ? <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} /> : null}
          </View>
          <Scroll style={{ maxHeight: 280 }}>
            {chapters().length === 0 ? (
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无系列章节</Text>
            ) : (
              <View class="flex-col gap-[6px]">
                <Each items={chapters()} key={(item, idx) => `${item.id}_${idx}`}>
                  {(item) => (
                    <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                      <View class="px-[12px] py-[8px]" role="button" onPress={() => props.onSelectChapter?.(item().id)}>
                        <Text class="text-[13px] font-semibold truncate" style={{ color: theme().colors.onSurface }}>
                          {item().label}
                        </Text>
                        {item().subtitle ? (
                          <Text class="text-[11px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                            {item().subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </Card>
                  )}
                </Each>
              </View>
            )}
          </Scroll>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloMuteDialog(props: MuteDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const input = signal("");
  const tags = () => props.mutedTags ?? [];
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-mute-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 420 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>屏蔽标签管理</Text>
            {props.onClose ? <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} /> : null}
          </View>
          <View class="flex-row items-center gap-[8px]">
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextField value={input()} placeholder="输入要屏蔽的标签…" onChange={(e) => input.set(e.value)} />
            </View>
            <Button
              variant="filled"
              size="small"
              disabled={input().trim().length === 0}
              label="添加"
              onPress={() => {
                const t = input().trim();
                if (!t) return;
                props.onAddTag?.(t);
                input.set("");
              }}
            />
          </View>
          <View class="flex-row flex-wrap gap-[6px]">
            {tags().length === 0 ? (
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>当前无屏蔽标签</Text>
            ) : (
              <Each items={tags()} key={(t, idx) => `mute_${idx}_${t}`}>
                {(t) => (
                  <Chip variant="input" label={t()} closeable onClose={() => props.onRemoveTag?.(t())} />
                )}
              </Each>
            )}
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloReverseSearchDialog(props: ReverseSearchDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const url = signal(props.imageUrl ?? "");
  const engines = props.engines ?? [
    { id: "saucenao", label: "SauceNAO" },
    { id: "iqdb", label: "IQDB" },
    { id: "ascii2d", label: "ASCII2D" },
  ];
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-reverse-search-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 420 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>以图搜图</Text>
            {props.onClose ? <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} /> : null}
          </View>
          <TextField value={url()} placeholder="输入图片链接…" onChange={(e) => url.set(e.value)} />
          <View class="flex-row flex-wrap gap-[8px]">
            <Each items={engines} key={(e) => e.id}>
              {(e) => (
                <Button
                  variant="tonal"
                  size="small"
                  label={e().label}
                  onPress={() => props.onSearch?.(e().id, url().trim())}
                />
              )}
            </Each>
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloTagWorkspaceDialog(props: TagWorkspaceDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const draft = signal<string[]>(props.tags ? [...props.tags] : []);
  const input = signal("");
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-tag-workspace-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 440 }}>
        <View class="p-[18px] gap-[10px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>标签工作台</Text>
          <View class="flex-row items-center gap-[8px]">
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextField value={input()} placeholder="新增标签…" onChange={(e) => input.set(e.value)} />
            </View>
            <Button
              variant="tonal"
              size="small"
              disabled={input().trim().length === 0}
              label="加入"
              onPress={() => {
                const t = input().trim();
                if (!t) return;
                if (!draft().includes(t)) draft.set([...draft(), t]);
                input.set("");
              }}
            />
          </View>
          <View class="flex-row flex-wrap gap-[6px]">
            <Each items={draft()} key={(t, idx) => `ws_${idx}_${t}`}>
              {(t) => (
                <Chip
                  variant="input"
                  label={t()}
                  closeable
                  onClose={() => draft.set(draft().filter((x) => x !== t()))}
                />
              )}
            </Each>
          </View>
          <View class="flex-row justify-end gap-[8px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button variant="filled" size="small" label="应用标签" onPress={() => props.onApplyTags?.(draft())} />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloSubscriptionCenterDialog(props: SubscriptionCenterDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const subs = () => props.subscriptions ?? [];
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-subscription-center-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 440 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>订阅中心</Text>
            {props.onClose ? <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} /> : null}
          </View>
          <Scroll style={{ maxHeight: 280 }}>
            {subs().length === 0 ? (
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>暂无活跃订阅</Text>
            ) : (
              <View class="flex-col gap-[6px]">
                <Each items={subs()} key={(s, idx) => `${s.id}_${idx}`}>
                  {(s) => (
                    <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                      <View class="px-[12px] py-[8px]" role="button" onPress={() => props.onOpenSubscription?.(s().id)}>
                        <Text class="text-[13px] font-semibold truncate" style={{ color: theme().colors.onSurface }}>
                          {s().label}
                        </Text>
                        {s().subtitle ? (
                          <Text class="text-[11px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                            {s().subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </Card>
                  )}
                </Each>
              </View>
            )}
          </Scroll>
        </View>
      </Card>
    </View>
  );
}

// vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_and_filter_dialogs.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton, Switch, TextField } from "nsh-m3";
import { CLOSE, PUBLIC, SECURITY } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface BooruSiteEditorProps {
  visible?: boolean;
  initialName?: string;
  initialBaseUrl?: string;
  initialUsername?: string;
  initialApiKey?: string;
  initialSafeOnly?: boolean;
  onSave?: (payload: {
    name: string;
    baseUrl: string;
    username: string;
    apiKey: string;
    safeOnly: boolean;
  }) => void;
  onClose?: () => void;
}

export interface BooruWebVerifyDialogProps {
  visible?: boolean;
  siteName?: string;
  verifyUrl?: string;
  statusText?: string;
  onOpenExternal?: () => void;
  onRetry?: () => void;
  onClose?: () => void;
}

export interface LocalPoolEntry {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly enabled: boolean;
}

export interface LocalPoolManagerProps {
  visible?: boolean;
  title?: string;
  entries?: readonly LocalPoolEntry[];
  onToggleEntry?: (id: string, enabled: boolean) => void;
  onRemoveEntry?: (id: string) => void;
  onAddTag?: (tag: string) => void;
  onClose?: () => void;
}

export interface PtiloBindingRecordWidgetProps {
  sourceLabel?: string;
  targetLabel?: string;
  boundCount?: number;
  statusLabel?: string;
  onUnbind?: () => void;
}

export function Tree_showPtiloBooruSiteEditorDialog(props: BooruSiteEditorProps = {}) {
  const theme = useVenireExpressiveTheme();
  const name = signal(props.initialName ?? "");
  const baseUrl = signal(props.initialBaseUrl ?? "");
  const username = signal(props.initialUsername ?? "");
  const apiKey = signal(props.initialApiKey ?? "");
  const safeOnly = signal(Boolean(props.initialSafeOnly));

  if (props.visible === false) return null;

  return (
    <View testID="booru-site-editor-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 440 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[8px]">
              <Icon source={PUBLIC} size={20} color="primary" />
              <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
                编辑 Booru 站点
              </Text>
            </View>
            {props.onClose ? (
              <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
            ) : null}
          </View>
          <TextField value={name()} placeholder="站点名称" onChange={(e) => name.set(e.value)} />
          <TextField value={baseUrl()} placeholder="基础 URL（如 https://example.booru.org）" onChange={(e) => baseUrl.set(e.value)} />
          <TextField value={username()} placeholder="用户名（可选）" onChange={(e) => username.set(e.value)} />
          <TextField value={apiKey()} placeholder="API Key（可选）" onChange={(e) => apiKey.set(e.value)} />
          <View class="flex-row items-center justify-between py-[4px]">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
              仅安全评级内容
            </Text>
            <Switch checked={safeOnly()} onChange={() => safeOnly.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              testID="booru-site-save-btn"
              variant="filled"
              size="small"
              disabled={baseUrl().trim().length === 0}
              label="保存配置"
              onPress={() =>
                props.onSave?.({
                  name: name().trim() || "未命名站点",
                  baseUrl: baseUrl().trim(),
                  username: username().trim(),
                  apiKey: apiKey().trim(),
                  safeOnly: safeOnly(),
                })
              }
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloBooruWebVerifyDialog(props: BooruWebVerifyDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false) return null;

  return (
    <View testID="booru-web-verify-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 420 }}>
        <View class="p-[18px] gap-[12px]">
          <View class="flex-row items-center gap-[8px]">
            <Icon source={SECURITY} size={20} color="primary" />
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
              {`${props.siteName ?? "Booru 站点"} 安全验证`}
            </Text>
          </View>
          <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.statusText ?? "当前请求触发站点挑战验证，请在浏览器完成验证后重试连接。"}
          </Text>
          {props.verifyUrl ? (
            <Text class="text-[11px] truncate" style={{ color: theme().colors.primary }}>
              {props.verifyUrl}
            </Text>
          ) : null}
          <View class="flex-row items-center justify-end gap-[8px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            {props.onOpenExternal ? <Button variant="outlined" size="small" label="打开验证页" onPress={props.onOpenExternal} /> : null}
            {props.onRetry ? <Button variant="filled" size="small" label="已验证并重试" onPress={props.onRetry} /> : null}
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree__LocalPoolManagerState_build(props: LocalPoolManagerProps = {}) {
  const theme = useVenireExpressiveTheme();
  const tagInput = signal("");
  const entries = () => props.entries ?? [];

  return (
    <View testID="shared-local-pool-manager" class="w-full flex-col gap-[10px] p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between gap-[8px]">
        <Text class="text-[16px] font-bold truncate" style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}>
          {props.title ?? "共享本地标签池"}
        </Text>
        {props.onClose ? (
          <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
        ) : null}
      </View>

      <View class="flex-row items-center gap-[8px]">
        <View style={{ flex: 1, minWidth: 0 }}>
          <TextField value={tagInput()} placeholder="添加标签规则…" onChange={(e) => tagInput.set(e.value)} />
        </View>
        <Button
          variant="tonal"
          size="small"
          disabled={tagInput().trim().length === 0}
          label="添加"
          onPress={() => {
            const next = tagInput().trim();
            if (!next) return;
            props.onAddTag?.(next);
            tagInput.set("");
          }}
        />
      </View>

      <Scroll style={{ maxHeight: 300 }}>
        {entries().length === 0 ? (
          <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
            <View class="p-[16px] items-center">
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                暂无本地标签池条目
              </Text>
            </View>
          </Card>
        ) : (
          <View class="flex-col gap-[6px]">
            <Each items={entries()} key={(item, idx) => `${item.id}_${idx}`}>
              {(item) => (
                <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                  <View class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]">
                    <Chip
                      variant="filter"
                      selected={item().enabled}
                      label={item().label}
                      onPress={() => props.onToggleEntry?.(item().id, !item().enabled)}
                    />
                    <View class="flex-row items-center gap-[6px]">
                      <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                        {`${item().count} 条`}
                      </Text>
                      {props.onRemoveEntry ? (
                        <IconButton
                          size="small"
                          tooltip="移除"
                          icon={<Icon source={CLOSE} size={14} color="onSurfaceVariant" />}
                          onPress={() => props.onRemoveEntry?.(item().id)}
                        />
                      ) : null}
                    </View>
                  </View>
                </Card>
              )}
            </Each>
          </View>
        )}
      </Scroll>
    </View>
  );
}

export function Tree_showSharedLocalCollectionPoolSheet(props: LocalPoolManagerProps = {}) {
  if (props.visible === false) return null;
  return <Tree__LocalPoolManagerState_build {...props} />;
}

export function Tree__PtiloBindingRecordWidgetState_build(props: PtiloBindingRecordWidgetProps = {}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card testID="ptilo-binding-record-card" variant="outlined" radius={14} containerColor="surfaceContainerLow">
      <View class="flex-row items-center justify-between gap-[10px] px-[12px] py-[10px]">
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text class="text-[13px] font-semibold truncate" style={{ color: theme().colors.onSurface }}>
            {`${props.sourceLabel ?? "未绑定源"} → ${props.targetLabel ?? "未绑定目标"}`}
          </Text>
          <Text class="text-[11px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.statusLabel ?? `关联 ${props.boundCount ?? 0} 条记录`}
          </Text>
        </View>
        {props.onUnbind ? <Button variant="text" size="small" label="解绑" onPress={props.onUnbind} /> : null}
      </View>
    </Card>
  );
}
